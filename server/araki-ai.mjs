/**
 * Araki — Dynamic Conversational AI Engine powered by Google Gemini 4 Neon (Interactions API, @google/genai >= 3.5.0)
 *
 * Architecture (Tool Calling On-Demand — ZERO blind catalog/RAG context dumping):
 * - Default model: `gemini-4-neon` (`thinking_level: "low"` for snappy chat; `temperature: 0.6` on Gemini 3.5 models)
 * - Native Function Calling (`tools`):
 *   1. `search_catalog(query, category, max_price, beginner_friendly, sort_by)` — live filtered lookup ONLY when needed
 *   2. `search_youtube_guides(query)` — high-threshold YouTube guide lookup excluding already-shown videos
 *   3. `get_store_policy(topic)` — verified shipping/LAG, fairs 2026, pickup & complaint policies ONLY when asked
 * - Free-flowing natural Markdown output (no rigid JSON output wrapper forcing template-like text)
 * - Full multi-turn stateful conversation via `previous_interaction_id` + automatic stateless history fallback.
 */

import { GoogleGenAI } from '@google/genai';

export const ALLOWED_GEMINI_MODELS = [
  { id: 'gemini-4-neon', label: 'Gemini 4 Neon (Consigliato · Tool Calling & Personalità)' },
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Veloce & Bilanciato)' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Ultra-rapido · temp 0.6)' },
  { id: 'gemini-4-argon', label: 'Gemini 4 Argon (Ragionamento scientifico avanzato)' },
];

export const DEFAULT_GEMINI_MODEL = 'gemini-4-neon';
export const ARAKI_TARGET_TEMPERATURE = 0.6;

export function buildGenerationConfig(safeModel, maxTokens = 1200) {
  if (safeModel.startsWith('gemini-4-')) {
    // Gemini 4 models ignore custom `temperature` and emit deprecation warning headers;
    // `thinking_level: "low"` is Google's official setting for responsive, natural chat.
    return {
      thinking_level: 'low',
      max_output_tokens: maxTokens,
    };
  }
  return {
    temperature: ARAKI_TARGET_TEMPERATURE,
    max_output_tokens: Math.min(maxTokens, 1000),
  };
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

export function executeSearchCatalog(args = {}, siteSnapshot = {}) {
  const allProducts = Array.isArray(siteSnapshot.products) ? siteSnapshot.products : [];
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

  // Map common Italian terms to macro/subcategory if model passed query with category="all"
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
    .filter((p) => p.inStock !== false && p.status !== 'incoming')
    .filter((p) => (!inferredCategory ? true : p.category === inferredCategory || p.macroCategory === inferredCategory))
    .filter((p) => (maxPrice !== null ? Number(p.price) <= maxPrice : true))
    .filter((p) => {
      if (!beginnerOnly) return true;
      const diff = normalizeText(p.care?.difficulty || '');
      return diff.includes('principiante') || p.id.includes('starter-kit');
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

export function executeSearchYoutube(args = {}, siteSnapshot = {}, shownVideoIds = []) {
  const videos = Array.isArray(siteSnapshot.youtubeVideos) ? siteSnapshot.youtubeVideos : [];
  const shownSet = new Set(Array.isArray(shownVideoIds) ? shownVideoIds : []);
  const q = normalizeText(args.query || '');
  if (!q) return { matched: false, videos: [] };

  const genericWords = new Set(['geco', 'gechi', 'migale', 'migali', 'rettile', 'rettili', 'ragno', 'ragni', 'animali', 'terrario', 'video', 'guida']);

  const scored = videos
    .filter((v) => !shownSet.has(v.id))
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
    // Similarity threshold: discard low-relevance videos!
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

export function executeGetStorePolicy(args = {}, siteSnapshot = {}) {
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
      'Chiedi al cliente il numero d\'ordine (es. CE-...) con tono calmo ed empatico (ZERO ironia) e offrigli il contatto diretto al team via WhatsApp/Email/Instagram per sbloccare subito la pratica.';
  }

  return policy;
}

/* ============================ SYSTEM PROMPT ============================ */

export function buildSystemInstruction(siteSnapshot = {}) {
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
  const recent = Array.isArray(history) ? history.slice(-10) : [];
  for (const turn of recent) {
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

export function resolveSafeModel(requestedModel) {
  const clean = typeof requestedModel === 'string' ? requestedModel.trim() : '';
  const match = ALLOWED_GEMINI_MODELS.find((m) => m.id === clean);
  return match ? match.id : DEFAULT_GEMINI_MODEL;
}

export function maskApiKey(key) {
  if (!key || typeof key !== 'string' || key.trim().length < 8) return '';
  const k = key.trim();
  return `${k.slice(0, 4)}••••••${k.slice(-4)}`;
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
      nameTokens.filter((t) => !['baby', 'maschio', 'femmina', 'starter', 'completo'].includes(t)).some((t) => normReply.includes(t));
    if (hit) picked.push(p.id);
    if (picked.length >= 2) break;
  }
  return picked;
}

export async function runArakiGeminiChat({
  apiKey,
  model,
  message,
  history = [],
  previousInteractionId = '',
  shownVideoIds = [],
  siteSnapshot = {},
}) {
  if (!apiKey || !apiKey.trim()) {
    return {
      ok: false,
      reason: 'not_configured',
      error: 'GEMINI_API_KEY non configurata.',
    };
  }

  const safeModel = resolveSafeModel(model);
  const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
  const systemInstruction = buildSystemInstruction(siteSnapshot);
  const generationConfig = buildGenerationConfig(safeModel, 1200);

  const toolCandidateProducts = [];
  const toolCandidateVideoIds = [];
  let requestedHumanHandoff = false;
  let toolsUsed = [];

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

  let interaction = null;
  let statelessHistory = null;

  // Turn 1: Prefer server-side stateful chaining via previous_interaction_id
  if (previousInteractionId && typeof previousInteractionId === 'string') {
    try {
      interaction = await ai.interactions.create({
        model: safeModel,
        system_instruction: systemInstruction,
        input: message,
        previous_interaction_id: previousInteractionId,
        tools: ARAKI_TOOLS,
        generation_config: generationConfig,
      });
    } catch (chainErr) {
      console.warn('[ArakiAI] Chain fallback to stateless history:', chainErr?.message || chainErr);
      interaction = null;
    }
  }

  if (!interaction) {
    statelessHistory = buildStatelessHistorySteps(history, message);
    interaction = await ai.interactions.create({
      model: safeModel,
      system_instruction: systemInstruction,
      input: statelessHistory,
      tools: ARAKI_TOOLS,
      generation_config: generationConfig,
    });
  }

  // Tool-calling loop (max 3 rounds to keep latency crisp)
  for (let round = 0; round < 3; round++) {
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

    if (interaction.id && !statelessHistory) {
      interaction = await ai.interactions.create({
        model: safeModel,
        system_instruction: systemInstruction,
        previous_interaction_id: interaction.id,
        input: resultSteps,
        tools: ARAKI_TOOLS,
        generation_config: generationConfig,
      });
    } else {
      statelessHistory = [...(statelessHistory || []), ...steps, ...resultSteps];
      interaction = await ai.interactions.create({
        model: safeModel,
        system_instruction: systemInstruction,
        input: statelessHistory,
        tools: ARAKI_TOOLS,
        generation_config: generationConfig,
      });
    }
  }

  const replyText = (interaction.output_text || '').trim();
  if (!replyText) {
    throw new Error('Risposta vuota da Gemini');
  }

  // Only attach cards for products Gemini genuinely recommended from search_catalog!
  const recommendedProductIds = extractMentionedProductIds(replyText, toolCandidateProducts);
  const shownSet = new Set(Array.isArray(shownVideoIds) ? shownVideoIds : []);
  const recommendedVideoIds = toolCandidateVideoIds.filter((id) => !shownSet.has(id)).slice(0, 1);

  // Never show Instagram card on veterinary replies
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

export async function testGeminiConnection(apiKey, model) {
  if (!apiKey || !apiKey.trim()) {
    return { ok: false, error: 'Inserisci prima una Gemini API Key valida.' };
  }
  const safeModel = resolveSafeModel(model);
  const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
  const interaction = await ai.interactions.create({
    model: safeModel,
    system_instruction:
      "Sei Araki, ragno saltatore e mascotte ufficiale di Castro's Exotics (tono 17+, brillante, sicuro e conciso, zero azioni tra asterischi). Rispondi in una breve frase di conferma.",
    input: 'Ciao Araki, sei online su Neon 4?',
    store: false,
    generation_config: buildGenerationConfig(safeModel, 120),
  });
  return {
    ok: true,
    model: safeModel,
    sample: (interaction.output_text || 'Operativo!').trim(),
  };
}
