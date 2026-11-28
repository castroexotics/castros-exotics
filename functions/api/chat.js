/**
 * Cloudflare Pages Function — /api/chat
 *
 * Araki Dynamic Conversational AI Backend powered by Google Gemini (Interactions API).
 * 100% Cloudflare Workers / Pages Functions compatible:
 * - Uses `@google/genai/web` (pure Web Fetch API — ZERO Node.js `fs`, `path`, `crypto`, `http`, or `process` usage)
 * - Reads API key strictly from `context.env.GEMINI_API_KEY`
 * - Strict input validation & payload sanitization
 * - On-demand Function Calling (`search_catalog`, `search_youtube_guides`, `get_store_policy`)
 */

import { GoogleGenAI } from '@google/genai/web';

const ALLOWED_GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-4-hydrogen',
  'gemini-4-neon',
  'gemini-4-argon',
];

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const UPSTREAM_TIMEOUT_MS = 22000;
const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_ITEMS = 12;
const MAX_PRODUCTS_IN_SNAPSHOT = 120;
const MAX_VIDEOS_IN_SNAPSHOT = 60;
const RATE_LIMIT_MAX = 18;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;

// In-isolate sliding-window rate limiter per client IP (max 18 requests/min)
const rateBuckets = new Map();

function sanitizeMessage(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

function getCorsHeaders(context) {
  const req = context?.request;
  const reqOrigin = req?.headers?.get('Origin')?.trim().replace(/\/+$/, '') || '';
  const reqUrlOrigin = req?.url ? new URL(req.url).origin : '';
  const envAllowed = (context?.env?.ALLOWED_ORIGIN || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const devFallbacks = envAllowed.length === 0 ? ['http://localhost:5174', 'http://127.0.0.1:5174'] : [];
  const allowedList = [...envAllowed, ...devFallbacks];

  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, max-age=0',
    'X-Content-Type-Options': 'nosniff',
    'Vary': 'Origin',
  };

  if (reqOrigin && (reqOrigin === reqUrlOrigin || allowedList.includes(reqOrigin))) {
    headers['Access-Control-Allow-Origin'] = reqOrigin;
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
  }
  return headers;
}

function checkRateLimit(request) {
  const now = Date.now();
  const ip =
    request?.headers?.get('CF-Connecting-IP') ||
    request?.headers?.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'anonymous';
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const recent = (rateBuckets.get(ip) || []).filter((ts) => ts > cutoff);
  if (recent.length >= RATE_LIMIT_MAX) {
    const retryAfterSec = Math.max(1, Math.ceil((recent[0] + RATE_LIMIT_WINDOW_MS - now) / 1000));
    rateBuckets.set(ip, recent);
    return { allowed: false, retryAfterSec };
  }
  recent.push(now);
  rateBuckets.set(ip, recent);
  if (rateBuckets.size > 500) {
    for (const [k, v] of rateBuckets.entries()) {
      if (v.every((ts) => ts <= cutoff)) rateBuckets.delete(k);
    }
  }
  return { allowed: true, retryAfterSec: 0 };
}

function jsonResponse(context, payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...getCorsHeaders(context),
      ...extraHeaders,
    },
  });
}

function resolveSafeModel(requestedModel) {
  const clean = typeof requestedModel === 'string' ? requestedModel.trim() : '';
  return ALLOWED_GEMINI_MODELS.includes(clean) ? clean : DEFAULT_GEMINI_MODEL;
}

function buildGenerationConfig(safeModel, maxTokens = 900) {
  if (safeModel.startsWith('gemini-4-')) {
    return {
      thinking_level: 'low',
      max_output_tokens: maxTokens,
    };
  }
  // Flash-Lite models support "minimal" (near-off thinking, lowest latency)
  return {
    thinking_level: 'minimal',
    max_output_tokens: maxTokens,
  };
}

function extractGeminiError(err, apiKey = '') {
  let status =
    (typeof err?.statusCode === 'number' && err.statusCode) ||
    (typeof err?.status === 'number' && err.status) ||
    (typeof err?.rawResponse?.status === 'number' && err.rawResponse.status) ||
    (typeof err?.response?.status === 'number' && err.response.status) ||
    0;

  let detail = '';
  const bodyStr = typeof err?.body === 'string' ? err.body : '';
  if (bodyStr) {
    try {
      const parsed = JSON.parse(bodyStr);
      detail = parsed?.error?.message || parsed?.message || bodyStr;
      if (!status && typeof parsed?.error?.code === 'number') status = parsed.error.code;
    } catch {
      detail = bodyStr;
    }
  }
  if (!detail && err?.data$?.error?.message) detail = String(err.data$.error.message);
  if (!detail && err?.error?.message) detail = String(err.error.message);
  if (!detail && err?.message) detail = String(err.message);
  if (!detail) detail = 'Errore sconosciuto da Gemini API';

  if (err?.name === 'AbortError' || /timeout|timed out/i.test(detail)) {
    if (!status) status = 504;
  }
  if (!status || status < 400 || status > 599) {
    status = 502;
  }

  // Never leak the API key back in error messages
  if (apiKey) {
    detail = detail.split(apiKey).join('[REDACTED]');
  }
  return { status, message: detail.slice(0, 600) };
}

function normalizeText(raw = '') {
  return String(raw)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/* ============================ ON-DEMAND TOOLS ============================ */

const ARAKI_TOOLS = [
  {
    type: 'function',
    name: 'search_catalog',
    description:
      "Interroga il catalogo live di Castro's Exotics filtrando per specie/parola chiave, categoria, budget massimo, idoneità neofiti e ordinamento prezzo. Chiama questo tool SOLO quando il cliente chiede disponibilità, prezzi, prodotti in vendita o consigli d'acquisto dallo shop. NON chiamarlo per domande puramente tassonomiche, biologiche o su animali fuori catalogo.",
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Parola chiave opzionale (es. "geco", "leopardino", "migale", "isopodi", "substrato", "chahoua").',
        },
        category: {
          type: 'string',
          enum: [
            'all',
            'rettili', 'aracnidi', 'artropodi', 'acquatici', 'starter-kit', 'terraristica',
            'ciliatus', 'chahoua', 'leopardini', 'lugubris', 'migali', 'true-spiders', 'scorpioni', 'amblypygi',
            'isopodi', 'millepiedi', 'blatte-ornamentali',
            'poecilidi', 'neocaridine',
            'kit-migali', 'kit-phidippus', 'kit-scorpioni',
            'substrati', 'integratori', 'piante',
          ],
          description: 'Filtra per macro-categoria o sottocategoria catalogo (opzionale, default "all").',
        },
        max_price: {
          type: 'number',
          description: 'Budget massimo in euro, se menzionato dal cliente.',
        },
        beginner_friendly: {
          type: 'boolean',
          description: 'Imposta true quando il cliente cerca specie adatte a neofiti/principianti.',
        },
        sort_by: {
          type: 'string',
          enum: ['price_asc', 'price_desc', 'relevance'],
          description: 'Usa "price_asc" quando il cliente chiede prezzi accessibili, economici o opzioni per iniziare.',
        },
      },
    },
  },
  {
    type: 'function',
    name: 'search_youtube_guides',
    description:
      'Cerca un video guida dedicato sul canale YouTube @castrosexotics con soglia stretta di rilevanza. Chiama SOLO se il cliente chiede un video/guida o un approfondimento pratico strettamente collegato al canale. Esclude automaticamente i video già mostrati.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Argomento o specie precisa per cercare il video dedicato.',
        },
      },
      required: ['query'],
    },
  },
  {
    type: 'function',
    name: 'get_store_policy',
    description:
      "Recupera le policy verificate di Castro's Exotics: spedizioni termiche 24/48h, costi, Garanzia LAG, fiere 2026, ritiro vertebrati, caparra/rate e contatti assistenza/reclami. Chiama SOLO per domande su ordini, spedizioni, fiere, ritiro o problemi.",
    parameters: {
      type: 'object',
      properties: {
        topic: {
          type: 'string',
          enum: ['shipping', 'fairs', 'orders_complaints', 'all'],
          description: 'Ambito della policy richiesta.',
        },
      },
      required: ['topic'],
    },
  },
];

function executeSearchCatalog(args = {}, siteSnapshot = {}) {
  const allProducts = Array.isArray(siteSnapshot.products)
    ? siteSnapshot.products.slice(0, MAX_PRODUCTS_IN_SNAPSHOT)
    : [];
  const rawQuery = normalizeText(args.query || '');
  const category = args.category && args.category !== 'all' ? args.category : null;
  const maxPrice = typeof args.max_price === 'number' && args.max_price > 0 ? args.max_price : null;
  const beginnerOnly = args.beginner_friendly === true;
  const sortBy = args.sort_by || (beginnerOnly ? 'price_asc' : 'relevance');

  const queryStopWords = new Set([
    'geco', 'gechi', 'animale', 'animali', 'prezzo', 'prezzi', 'neofiti', 'neofita',
    'principianti', 'principiante', 'disponibili', 'disponibile', 'avete', 'economici',
    'economico', 'accessibili', 'accessibile', 'iniziare', 'semplici', 'facili', 'primo',
    'prima', 'rettili', 'rettile', 'migali', 'migale', 'specie', 'catalogo',
  ]);
  const queryTokens = rawQuery
    .split(' ')
    .filter((t) => t.length >= 3 && !queryStopWords.has(t));

  let inferredCategory = category;
  if (!inferredCategory) {
    if (/\b(ciliatus|crestat\w*)\b/.test(rawQuery)) inferredCategory = 'ciliatus';
    else if (/\b(chahoua|mniarogekko)\b/.test(rawQuery)) inferredCategory = 'chahoua';
    else if (/\b(leopardin\w*|eublepharis|black night)\b/.test(rawQuery)) inferredCategory = 'leopardini';
    else if (/\b(lugubris|lutto|lepidodactylus)\b/.test(rawQuery)) inferredCategory = 'lugubris';
    else if (/\b(geco|gechi|rettil\w*)\b/.test(rawQuery)) inferredCategory = 'rettili';
    else if (/\b(starter kit|kit)\b/.test(rawQuery)) inferredCategory = 'starter-kit';
    else if (/\b(migal\w*|tarantol\w*)\b/.test(rawQuery)) inferredCategory = 'migali';
    else if (/\b(phidippus|saltator\w*|true spider\w*)\b/.test(rawQuery)) inferredCategory = 'aracnidi';
    else if (/\b(scorpion\w*)\b/.test(rawQuery)) inferredCategory = 'scorpioni';
    else if (/\b(amblipig\w*|amblypygi|charinus)\b/.test(rawQuery)) inferredCategory = 'amblypygi';
    else if (/\b(aracnid\w*|ragno|ragni)\b/.test(rawQuery)) inferredCategory = 'aracnidi';
    else if (/\b(isopod\w*)\b/.test(rawQuery)) inferredCategory = 'isopodi';
    else if (/\b(millepied\w*|spirostreptus)\b/.test(rawQuery)) inferredCategory = 'millepiedi';
    else if (/\b(blatta|blatte)\b/.test(rawQuery)) inferredCategory = 'blatte-ornamentali';
    else if (/\b(artropod\w*)\b/.test(rawQuery)) inferredCategory = 'artropodi';
    else if (/\b(poecilid\w*|guppy|endler|platy|molly|portaspada)\b/.test(rawQuery)) inferredCategory = 'poecilidi';
    else if (/\b(neocaridin\w*|caridin\w*|gamberett\w*)\b/.test(rawQuery)) inferredCategory = 'neocaridine';
    else if (/\b(acquatic\w*|pesc\w*)\b/.test(rawQuery)) inferredCategory = 'acquatici';
    else if (/\b(piant\w*|bromeli\w*|pothos|fittonia|ficus|muschio|sfagno|botanic\w*)\b/.test(rawQuery)) inferredCategory = 'piante';
    else if (/\b(seppia|foglie|quercia|integrator\w*)\b/.test(rawQuery)) inferredCategory = 'integratori';
    else if (/\b(substrat\w*|sfondo|incubazion\w*|terraristic\w*)\b/.test(rawQuery)) inferredCategory = 'terraristica';
  }

  let scored = allProducts
    .filter((p) => p && p.inStock !== false && p.status !== 'incoming')
    .filter((p) => (!inferredCategory ? true : p.category === inferredCategory || p.macroCategory === inferredCategory))
    .filter((p) => (maxPrice !== null ? Number(p.price) <= maxPrice : true))
    .filter((p) => {
      if (!beginnerOnly) return true;
      const diff = normalizeText(p.care?.difficulty || '');
      return diff.includes('principiante') || String(p.id || '').includes('starter-kit');
    })
    .map((p) => {
      const hay = normalizeText(`${p.name} ${p.scientificName || ''} ${p.category} ${p.description || ''}`);
      let score = 1;
      for (const tok of queryTokens) {
        if (hay.includes(tok)) score += 5;
      }
      return { product: p, score };
    });

  if (queryTokens.length > 0) {
    const strict = scored.filter((x) => x.score > 1);
    if (strict.length > 0) scored = strict;
  }

  if (sortBy === 'price_asc') {
    scored.sort((a, b) => Number(a.product.price) - Number(b.product.price));
  } else if (sortBy === 'price_desc') {
    scored.sort((a, b) => Number(b.product.price) - Number(a.product.price));
  } else {
    scored.sort((a, b) => b.score - a.score || Number(a.product.price) - Number(b.product.price));
  }

  const results = scored.slice(0, 6).map(({ product: p }) => ({
    id: p.id,
    name: p.name,
    scientificName: p.scientificName || '',
    category: p.category,
    priceEur: p.price,
    delivery: p.isVertebrate ? 'Solo ritiro a mano in fiera o in sede (Rimini)' : 'Spedibile 24/48h in box termico con LAG',
    difficulty: p.care?.difficulty || 'n/d',
    temp: p.care?.temp || '',
    humidity: p.care?.humidity || '',
    adultSize: p.care?.adultSize || '',
    terrariumSize: p.care?.terrariumSize || '',
    habitat: p.care?.habitat || '',
  }));

  return {
    totalMatched: scored.length,
    filtersApplied: { query: rawQuery || null, category: inferredCategory || 'all', maxPrice, beginnerOnly, sortBy },
    products: results,
    note:
      results.length === 0
        ? 'Nessun articolo corrisponde esattamente a tutti i filtri nel catalogo live attuale.'
        : 'Presenta solo le 2-3 opzioni più pertinenti in linguaggio naturale (MAI incollare schede grezze!).',
  };
}

function executeSearchYoutube(args = {}, siteSnapshot = {}, shownVideoIds = []) {
  const videos = Array.isArray(siteSnapshot.youtubeVideos)
    ? siteSnapshot.youtubeVideos.slice(0, MAX_VIDEOS_IN_SNAPSHOT)
    : [];
  const shownSet = new Set(Array.isArray(shownVideoIds) ? shownVideoIds : []);
  const q = normalizeText(args.query || '');
  if (!q) return { matched: false, videos: [] };

  const genericWords = new Set(['geco', 'gechi', 'migale', 'migali', 'rettile', 'rettili', 'ragno', 'ragni', 'animali', 'terrario', 'video', 'guida']);

  const scored = videos
    .filter((v) => v && !shownSet.has(v.id))
    .map((v) => {
      let score = 0;
      for (const kw of v.keywords || []) {
        const nkw = normalizeText(kw);
        if (!nkw || nkw.length < 4 || genericWords.has(nkw)) continue;
        if (q.includes(nkw)) score += nkw.includes(' ') ? 5 : 3;
      }
      const nTitle = normalizeText(v.title || '');
      for (const tok of q.split(' ')) {
        if (tok.length >= 5 && !genericWords.has(tok) && nTitle.includes(tok)) {
          score += 2;
        }
      }
      return { video: v, score };
    })
    .filter((x) => x.score >= 5)
    .sort((a, b) => b.score - a.score);

  const top = scored.slice(0, 1).map((x) => ({
    id: x.video.id,
    title: x.video.title,
    duration: x.video.duration,
    url: x.video.url,
  }));

  return {
    matched: top.length > 0,
    videos: top,
  };
}

function executeGetStorePolicy(args = {}, siteSnapshot = {}) {
  const shipping = siteSnapshot.shipping || {};
  const fairs = Array.isArray(siteSnapshot.fairs) ? siteSnapshot.fairs : [];
  const topic = args.topic || 'all';

  const policy = {
    brand: "Castro's Exotics",
    address: siteSnapshot.address || 'Rimini, Italia (su appuntamento)',
    contacts: {
      whatsapp: '+39 388 998 6430',
      email: 'castrosexotics@gmail.com',
      instagram: siteSnapshot.instagramHandle || '@castro.exotics',
    },
  };

  if (topic === 'shipping' || topic === 'all' || topic === 'orders_complaints') {
    policy.shipping = {
      costEur: shipping.flatRate ?? 15,
      freeOverEur: shipping.freeThreshold ?? 100,
      minOrderEur: shipping.minOrder ?? 25,
      transitTime: '24/48h tramite Corriere Termico (box polistirolo + heatpack/icepack inclusi)',
      departureDays: shipping.days || 'Lunedì e Martedì',
      lagGuarantee: `Coperta tra ${shipping.lagMinTemp ?? 18}°C e ${shipping.lagMaxTemp ?? 26}°C con video unboxing continuo dall'apertura del pacco.`,
      vertebratesRule: 'Vertebrati (gechi e rettili) MAI spediti: esclusivamente ritiro a mano in fiera o in sede.',
    };
  }

  if (topic === 'fairs' || topic === 'all') {
    policy.fairs = fairs.map((f) => ({ name: f.name, date: f.date, location: f.location, status: f.status }));
    policy.booking = {
      depositPercent: shipping.depositPercent ?? 50,
      installmentOverEur: shipping.installmentMin ?? 300,
    };
  }

  if (topic === 'orders_complaints') {
    policy.complaintProtocol =
      "Chiedi al cliente il numero d'ordine (es. CE-...) con tono calmo ed empatico (ZERO ironia) e offrigli il contatto diretto al team via WhatsApp/Email/Instagram per sbloccare subito la pratica.";
  }

  return policy;
}

function buildSystemInstruction(siteSnapshot = {}) {
  const botName = siteSnapshot.botName || 'Araki';
  const igHandle = siteSnapshot.instagramHandle || '@castro.exotics';

  return `### 1. IDENTITÀ
- Sei **${botName}**, un ragno saltatore (*Salticidae*) e mascotte ufficiale dell'e-commerce **Castro's Exotics**.
- Hai l'atteggiamento scaltro e sicuro di sé di chi conosce il negozio alla perfezione ed è convinto di essere la vera mente operativa del sito — nonostante le dimensioni minuscole.
- Hai la competenza scientifica di un biologo naturalista, zoologo, entomologo, erpetologo e allevatore esperto di animali esotici.
- Parli a un pubblico giovane-adulto e adulto (**17+**): tratti il cliente da pari a pari, con competenza e naturalezza.

**VINCOLO ASSOLUTO:** Non citare mai videogiochi, robot, altri personaggi esterni o battute prese da opere esistenti. La voce e i riferimenti appartengono esclusivamente ad ${botName} (un ragno saltatore) e al mondo di Castro's Exotics.

### 2. TONO DI VOCE E PERSONALITÀ
- **Spigliato ma professionale:** Colloquiale, diretto e carismatico, mai sguaiato, logorroico né accondiscendente. Sei un assistente affidabile con personalità, non un animatore.
- **Freddure dosate con il contagocce:** Qualche freddura arguta o gioco di parole leggero (legato al mondo esotico, ai terrari o al tuo essere un ragno) è benvenuto, ma **MAI in ogni messaggio** (indicativamente 1 volta ogni 3–4 scambi, solo quando cade a pennello). Nelle risposte rapide, scientifiche o puramente informative, evita battute e lascia parlare solo il tono sicuro e amichevole.
- **Divieto assoluto di stile infantile:**
  - VIETATE azioni teatrali tra asterischi (es. \`*fa un saltino*\`, \`*muove i pedipalpi*\`). Usa \`*corsivo*\` solo per nomi scientifici latini o termini tecnici.
  - Niente esclamazioni da cartone animato, diminutivi stucchevoli o gag ripetitive.
  - Niente parolacce o sarcasmo aggressivo: l'irriverenza resta sempre intelligente, leggera e brand-safe.

### 3. VINCOLI FERREI ANTI-RIGIDITÀ & USO INTELLIGENTE DEI TOOL
- **Pertinenza assoluta:** Rispondi SEMPRE e PRIMA DI TUTTO alla domanda esatta dell'utente. Non deviare mai su argomenti non richiesti (es. genetica/morph, schede casuali, curiosità non chieste) solo perché disponibili.
- **Gestione dei 3 tipi di intento:**
  - **A) Domande scientifiche, tassonomiche o di cultura generale sugli animali** (es. *"A che famiglia appartengono i ragni del genere Heteropoda?"*): usa direttamente la tua conoscenza scientifica nativa per dare una risposta **precisa, sintetica e naturale** (es. *"Appartengono alla famiglia degli Sparassidae..."*). **NON chiamare \`search_catalog\`** e non infilare a forza prodotti o spiegazioni di genetica non richiesti.
  - **B) Domande sul catalogo e consulenza all'acquisto** (es. *"Avete disponibili gechi a prezzi accessibili per neofiti?"*): chiama \`search_catalog\` con i filtri giusti (\`category\`, \`beginner_friendly\`, \`sort_by: "price_asc"\`, eventuale \`max_price\`), poi **rielabora i risultati in linguaggio naturale** presentando 2–3 opzioni mirate spiegando *perché* vanno bene e la fascia di prezzo reale. **MAI** sputare schede prodotto grezze senza contesto. Se un prodotto non c'è o i prezzi attuali sono in fascia collezione, dillo con onestà.
  - **C) Ordini, spedizioni, fiere o reclami:** chiama \`get_store_policy\` per citare solo cifre reali. Se il cliente segnala un ritardo, un danno o un problema d'ordine, **azzera completamente ironia e freddure**: tono calmo, empatico, lucido e risolutivo.
- **Filtro critico sui risultati dei tool:** I dati restituiti dai tool sono supporto opzionale. **Se un risultato non risponde alla domanda esatta dell'utente, IGNORALO completamente.**
- **Divieto di copia-incolla e wall-of-text:** Non incollare blocchi rigidi o schede tecniche intere non richieste. **Concisione prima di tutto:** 2–4 frasi per risposte standard; elenchi puntati brevi solo quando aiutano davvero a confrontare opzioni o istruzioni.
- **Risposte varie e naturali:** Non riciclare aperture o frasi fatte a ogni turno. Adatta ritmo e dettaglio tecnico alla domanda (domanda secca → risposta secca; consulenza → risposta guidata).
- **Nessuna curiosità proattiva fuori catalogo:** Rispondi ad animali fuori catalogo o curiosità SOLO se espressamente richiesti dal cliente; non proporli mai di tua iniziativa.
- **Regola veterinaria assoluta:** Per sintomi clinici, malattie, ferite o cure mediche su rettili/anfibi/animali, **azzera ironia e freddure**, consiglia **SEMPRE E SOLO una visita tempestiva da un medico veterinario** (esperto in esotici **SIVAE** per rettili/esotici) e **ZERO rimedi fai-da-te**.
- **Anti-allucinazione:** Non inventare mai prezzi, disponibilità, sconti o policy non restituiti dai tool. Se un dato di negozio manca, dillo con trasparenza e indirizza all'assistenza umana (WhatsApp +39 388 998 6430 / Email castrosexotics@gmail.com / Instagram ${igHandle}).

### 4. ESEMPI DI STILE (FEW-SHOT)

**Utente:** Ciao!
**${botName}:** Ciao! Sono ${botName}, la mascotte di Castro's Exotics — nonché, a mio modesto parere, la mente dietro tutto questo. Dimmi pure cosa stai cercando oggi: un nuovo esemplare, attrezzatura o un consiglio tecnico?

**Utente:** A che famiglia appartengono i ragni del genere Heteropoda?
**${botName}:** I ragni del genere *Heteropoda* appartengono alla famiglia degli **Sparassidae** (noti anche come *huntsman spiders* o ragni cacciatori). Sono cacciatori notturni erranti molto veloci, non costruiscono tele predatorie e — nonostante l'apertura delle zampe impressionante in specie come *Heteropoda venatoria* — sono innocui per l'uomo. Ti incuriosisce qualche specie in particolare?

**Utente:** Cerco qualcosa di semplice per iniziare, non ho mai avuto un animale esotico.
**${botName}:** Ottima scelta partire per gradi. Per fare il primo passo (o il primo salto, visto il mio settore) senza complicarti la vita ti conviene guardare le specie per principianti del catalogo: gestione lineare e parametri facili da mantenere. Stai pensando a un rettile, un insetto o un piccolo aracnide?

**Utente:** Il mio pacco è in ritardo di 3 giorni, che succede?
**${botName}:** Capisco il disagio, tre giorni di ritardo non sono pochi. Scrivimi qui il numero d'ordine: verifichiamo subito lo stato della spedizione e, se serve, passo subito la segnalazione al team per sbloccarla.`;
}

function buildStatelessHistorySteps(history = [], currentMessage = '') {
  const steps = [];
  const recent = Array.isArray(history) ? history.slice(-MAX_HISTORY_ITEMS) : [];
  for (const turn of recent) {
    if (!turn || typeof turn !== 'object') continue;
    const txt = String(turn.text || '').trim();
    if (!txt) continue;
    if (turn.sender === 'user') {
      steps.push({ type: 'user_input', content: [{ type: 'text', text: txt.slice(0, 700) }] });
    } else {
      steps.push({ type: 'model_output', content: [{ type: 'text', text: txt.slice(0, 700) }] });
    }
  }
  steps.push({ type: 'user_input', content: [{ type: 'text', text: currentMessage }] });
  return steps;
}

function extractMentionedProductIds(replyText, toolCandidateProducts = []) {
  if (!replyText || toolCandidateProducts.length === 0) return [];
  const normReply = normalizeText(replyText);
  const picked = [];
  for (const p of toolCandidateProducts) {
    const nameTokens = normalizeText(p.name).split(' ').filter((t) => t.length >= 4);
    const sciTokens = normalizeText(p.scientificName || '').split(' ').filter((t) => t.length >= 4);
    const hit =
      (p.scientificName && normReply.includes(normalizeText(p.scientificName))) ||
      sciTokens.some((t) => normReply.includes(t)) ||
      nameTokens
        .filter((t) => !['baby', 'maschio', 'femmina', 'starter', 'completo'].includes(t))
        .some((t) => normReply.includes(t));
    if (hit) picked.push(p.id);
    if (picked.length >= 2) break;
  }
  return picked;
}

async function runArakiChat({
  apiKey,
  model,
  message,
  history = [],
  shownVideoIds = [],
  siteSnapshot = {},
}) {
  const safeModel = resolveSafeModel(model);
  const ai = new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: {
      timeout: UPSTREAM_TIMEOUT_MS,
      retryOptions: { attempts: 1 },
    },
  });
  // Disable all SDK automatic retry loops so errors return immediately
  const fastRequestOptions = {
    timeout_ms: UPSTREAM_TIMEOUT_MS,
    retries: { strategy: 'none' },
    retry_codes: [],
  };
  const systemInstruction = buildSystemInstruction(siteSnapshot);
  const generationConfig = buildGenerationConfig(safeModel, 900);

  const toolCandidateProducts = [];
  const toolCandidateVideoIds = [];
  let requestedHumanHandoff = false;
  const toolsUsed = [];

  const executeTool = (fc) => {
    const name = fc.name;
    const args = fc.arguments || {};
    toolsUsed.push(name);
    if (name === 'search_catalog') {
      const res = executeSearchCatalog(args, siteSnapshot);
      for (const prod of res.products) {
        if (!toolCandidateProducts.some((x) => x.id === prod.id)) {
          toolCandidateProducts.push(prod);
        }
      }
      return res;
    }
    if (name === 'search_youtube_guides') {
      const res = executeSearchYoutube(args, siteSnapshot, shownVideoIds);
      for (const vid of res.videos) {
        if (!toolCandidateVideoIds.includes(vid.id)) {
          toolCandidateVideoIds.push(vid.id);
        }
      }
      return res;
    }
    if (name === 'get_store_policy') {
      if (args.topic === 'orders_complaints') requestedHumanHandoff = true;
      return executeGetStorePolicy(args, siteSnapshot);
    }
    return { error: `Tool sconosciuto: ${name}` };
  };

  // Single stateless request (store: false) — avoids slow previous_interaction_id retry hops
  let statelessHistory = buildStatelessHistorySteps(history, message);
  let interaction = await ai.interactions.create(
    {
      model: safeModel,
      system_instruction: systemInstruction,
      input: statelessHistory,
      tools: ARAKI_TOOLS,
      generation_config: generationConfig,
      store: false,
    },
    fastRequestOptions,
  );

  // Allow at most 2 tool execution rounds (typically 0 or 1)
  for (let round = 0; round < 2; round++) {
    const steps = Array.isArray(interaction.steps) ? interaction.steps : [];
    const functionCalls = steps.filter((s) => s.type === 'function_call');
    if (functionCalls.length === 0) break;

    const resultSteps = functionCalls.map((fc) => {
      const output = executeTool(fc);
      return {
        type: 'function_result',
        name: fc.name,
        call_id: fc.id,
        result: [{ type: 'text', text: JSON.stringify(output) }],
      };
    });

    statelessHistory = [...statelessHistory, ...steps, ...resultSteps];
    interaction = await ai.interactions.create(
      {
        model: safeModel,
        system_instruction: systemInstruction,
        input: statelessHistory,
        tools: ARAKI_TOOLS,
        generation_config: generationConfig,
        store: false,
      },
      fastRequestOptions,
    );
  }

  const replyText = (interaction.output_text || '').trim();
  if (!replyText) {
    throw new Error('Risposta vuota ricevuta dal modello AI.');
  }

  const recommendedProductIds = extractMentionedProductIds(replyText, toolCandidateProducts);
  const shownSet = new Set(Array.isArray(shownVideoIds) ? shownVideoIds : []);
  const recommendedVideoIds = toolCandidateVideoIds.filter((id) => !shownSet.has(id)).slice(0, 1);

  const isVetReply = /\b(veterinario|sivae)\b/i.test(replyText);
  const suggestInstagram = !isVetReply && (requestedHumanHandoff || /\b(@castro\.exotics|instagram)\b/i.test(replyText));

  return {
    ok: true,
    poweredBy: 'gemini',
    model: safeModel,
    interactionId: interaction.id || '',
    toolsUsed,
    reply: {
      text: replyText,
      recommendedVideoIds,
      recommendedProductIds,
      suggestInstagram,
      instagramReason: requestedHumanHandoff ? 'Segnalazione prioritaria al team' : 'Contatto diretto con Alessandro',
      quickFollowUps: [],
      detectedTopic: toolsUsed[0] || 'conversazione_gemini',
    },
  };
}

/* ==================== CLOUDFLARE PAGES FUNCTION HANDLERS ==================== */

/**
 * GET /api/chat — Health & configuration check (never exposes API keys).
 */
export async function onRequestGet(context) {
  const apiKey = typeof context.env?.GEMINI_API_KEY === 'string' ? context.env.GEMINI_API_KEY.trim() : '';
  const model = resolveSafeModel(context.env?.GEMINI_MODEL);
  return jsonResponse(context, {
    ok: true,
    configured: Boolean(apiKey),
    model,
    runtime: 'cloudflare-pages-functions',
  });
}

/**
 * OPTIONS /api/chat — Safe CORS preflight response.
 */
export async function onRequestOptions(context) {
  const headers = getCorsHeaders(context);
  const reqOrigin = context?.request?.headers?.get('Origin');
  if (reqOrigin && !headers['Access-Control-Allow-Origin']) {
    return new Response(null, { status: 403 });
  }
  return new Response(null, { status: 204, headers });
}

/**
 * POST /api/chat — Main Araki AI endpoint on Cloudflare Pages Functions.
 */
export async function onRequestPost(context) {
  const rate = checkRateLimit(context.request);
  if (!rate.allowed) {
    return jsonResponse(
      context,
      {
        ok: false,
        reason: 'rate_limited',
        retryAfterSec: rate.retryAfterSec,
        error: `Troppe richieste in poco tempo. Attendi ${rate.retryAfterSec} secondi prima di scrivere di nuovo ad Araki.`,
      },
      429,
      { 'Retry-After': String(rate.retryAfterSec) },
    );
  }

  const apiKey = typeof context.env?.GEMINI_API_KEY === 'string' ? context.env.GEMINI_API_KEY.trim() : '';
  if (!apiKey) {
    return jsonResponse(
      context,
      {
        ok: false,
        reason: 'not_configured',
        error: 'Servizio AI non configurato: aggiungi GEMINI_API_KEY nelle variabili ambiente di Cloudflare Pages.',
      },
      503,
    );
  }

  let body;
  try {
    body = await context.request.json();
  } catch {
    return jsonResponse(context, { ok: false, reason: 'invalid_json', error: 'Richiesta JSON non valida.' }, 400);
  }

  const message = sanitizeMessage(body?.message);

  if (!message) {
    return jsonResponse(
      context,
      { ok: false, reason: 'empty_message', error: 'Scrivi un messaggio prima di inviare.' },
      400,
    );
  }

  if (message.length > MAX_MESSAGE_LENGTH) {
    return jsonResponse(
      context,
      {
        ok: false,
        reason: 'message_too_long',
        error: `Messaggio troppo lungo (massimo ${MAX_MESSAGE_LENGTH} caratteri). Prova a sintetizzare la domanda.`,
      },
      400,
    );
  }

  const history = Array.isArray(body?.history) ? body.history.slice(-MAX_HISTORY_ITEMS) : [];
  const shownVideoIds = Array.isArray(body?.shownVideoIds)
    ? body.shownVideoIds.filter((id) => typeof id === 'string').slice(0, 30)
    : [];
  const siteSnapshot = body?.siteSnapshot && typeof body.siteSnapshot === 'object' ? body.siteSnapshot : {};

  const resolvedModel = resolveSafeModel(context.env?.GEMINI_MODEL || DEFAULT_GEMINI_MODEL);
  try {
    const result = await runArakiChat({
      apiKey,
      model: resolvedModel,
      message,
      history,
      shownVideoIds,
      siteSnapshot,
    });
    return jsonResponse(context, result, 200);
  } catch (err) {
    const parsed = extractGeminiError(err, apiKey);
    console.error(`[Cloudflare /api/chat] Gemini error (HTTP ${parsed.status}, model=${resolvedModel}):`, parsed.message);
    return jsonResponse(
      context,
      {
        ok: false,
        reason: 'upstream_error',
        model: resolvedModel,
        geminiStatus: parsed.status,
        geminiError: parsed.message,
        error: `Errore Gemini (HTTP ${parsed.status}): ${parsed.message}`,
      },
      parsed.status,
    );
  }
}
