import { getProductMacroId, type MacroCategoryId, type Product, type SubcategoryId } from '../data/catalog';
import type { ChatbotYoutubeVideo, SiteContent } from '../data/siteContent';

export interface BotReply {
  text: string;
  youtubeVideos?: ChatbotYoutubeVideo[];
  matchedProducts?: Product[];
  suggestInstagram?: boolean;
  instagramReason?: string;
  quickFollowUps?: string[];
  detectedTopic?: string;
  poweredBy?: 'gemini' | 'local';
}

export interface ConversationTurn {
  sender: 'bot' | 'user';
  text: string;
  topic?: string;
}

export interface AnimalProfile {
  id: string;
  commonName: string;
  scientificName: string;
  group: 'rettili' | 'migali' | 'scorpioni' | 'isopodi' | 'anfibi' | 'insetti' | 'mammiferi' | 'uccelli' | 'marini';
  keywords: string[];
  summary: string;
  lifespan: string;
  size: string;
  diet: string;
  habitat: string;
  behavior: string;
  care?: {
    temp: string;
    humidity: string;
    terrarium: string;
    difficulty: string;
  };
  venomOrSafety?: string;
  funFact: string;
  /** Only ultra-specific dedicated video IDs — never generic fallback spam! */
  exactVideoId?: string;
}

const ANIMAL_ENCYCLOPEDIA: AnimalProfile[] = [
  /* ======================= NON-SHOP REPTILES & AMPHIBIANS ======================= */
  {
    id: 'camaleonte',
    commonName: 'Camaleonte',
    scientificName: 'Chamaeleo calyptratus / Furcifer pardalis',
    group: 'rettili',
    keywords: ['camaleonte', 'camaleonti', 'calyptratus', 'pardalis', 'chamaeleo', 'furcifer'],
    summary:
      'I camaleonti sono rettili arboricoli diurni straordinariamente specializzati, famosi per gli occhi a torretta indipendenti a 360°, le zampe zigodattili "a pinza" e la lingua balistica lunga oltre il corpo.',
    lifespan: 'In genere **5–8 anni** nei maschi (spesso **3–5 anni** nelle femmine, per lo sforzo energetico della deposizione di uova anche non fecondate).',
    size: 'Dai 30–45 cm del *Furcifer pardalis* fino ai 45–60 cm del *Chamaeleo calyptratus* (coda prensile inclusa).',
    diet: 'Insettivori puri (il *calyptratus* integra talvolta con germogli e foglie): grilli, blatte, locuste, bachi da seta e mosche, ben *gut-loaded* e spolverati con calcio.',
    habitat: 'Arboricolo diurno (foreste e macchie tropicali/subtropicali di Madagascar, Africa e Yemen).',
    behavior:
      'Strettamente solitari, territoriali e molto sensibili allo stress da maneggiamento. Contrariamente al mito popolare, **non cambiano colore solo per mimetizzarsi**: modificano i nanocristalli della pelle (iridofori) soprattutto per **comunicazione sociale, stato d’animo e termoregolazione**!',
    care: {
      temp: 'Basking spot 30–33°C · Ambiente 22–26°C · Notte 16–20°C',
      humidity: '50–70% di giorno · picchi notturni fino all’80–90% con nebbia/gocciolatoio',
      terrarium: 'Camaleontario completamente in rete (almeno 60×60×120 cm) ricco di piante vive (Pothos, Ficus, Schefflera)',
      difficulty: 'Intermedio / Esperto (richiede UVB T5 5–6%, ottima aerazione e idratazione tramite gocce sulle foglie)',
    },
    venomOrSafety: 'Completamente innocuo e privo di veleno; può soffiare, gonfiare la gola o mordicchiare se stressato.',
    funFact: 'La sua lingua accelera da 0 a 100 km/h in un centesimo di secondo grazie a un meccanismo elastico a molla di collagene!',
  },
  {
    id: 'axolotl',
    commonName: 'Axolotl',
    scientificName: 'Ambystoma mexicanum',
    group: 'anfibi',
    keywords: ['axolotl', 'ambystoma', 'salamandra messicana'],
    summary:
      'L’axolotl è un anfibio urodelo messicano celebre per la **neotenia**: raggiunge la maturità sessuale mantenendo per tutta la vita le caratteristiche larvali, come le iconiche branchie esterne piumose.',
    lifespan: '**10–15 anni** se mantenuto in acqua fresca e impeccabile.',
    size: '**20–30 cm** da adulto.',
    diet: 'Carnivoro opportunista: lombrichi (*Eisenia* / *Lumbricus*), pellet specifici per axolotl, larve di chironomus (da giovani) e piccoli pesci d’acqua dolce sicuri.',
    habitat: 'Acquatico d’acqua dolce fredda (endemico dei canali di Xochimilco, Città del Messico — in natura gravemente minacciato).',
    behavior: 'Docile, tranquillo e crepuscolare; non va mai maneggiato a mani nude per non danneggiare il muco protettivo della pelle.',
    care: {
      temp: '14°C – 19°C (MAI oltre i 21–22°C: il caldo è la prima causa di stress e infezioni, spesso serve un refrigeratore!)',
      humidity: '100% acquatico (acquario maturo filtrato a flusso dolce, pH 7.0–7.6)',
      terrarium: 'Acquario da almeno 80–100 litri (80×40 cm di base) con sabbia finissima o fondo nudo — mai ghiaia ingeribile!',
      difficulty: 'Intermedio (facile se si riesce a mantenere l’acqua fredda d’estate)',
    },
    venomOrSafety: 'Del tutto innocuo. Attenzione: non convive con pesci (che mordicchiano le sue branchie) e in natura è protetto in Appendice II CITES.',
    funFact: 'È uno dei campioni mondiali di **rigenerazione**: può ricostruire perfettamente arti interi, coda, midollo spinale e persino porzioni di cuore e cervello senza cicatrici!',
  },
  {
    id: 'tartaruga-terra',
    commonName: 'Tartaruga di Terra (Testuggine)',
    scientificName: 'Testudo hermanni / Testudo graeca / Testudo marginata',
    group: 'rettili',
    keywords: ['tartaruga di terra', 'testuggine', 'testudo', 'hermanni', 'graeca', 'marginata', 'sulcata', 'tartaruga terrestre'],
    summary:
      'Le testuggini mediterranee (*Testudo*) sono rettili terrestri erbivori diurni estremamente longevi, adattati alla macchia mediterranea e al letargo invernale controllato.',
    lifespan: 'Spesso **60–80 anni** (alcuni esemplari superano il secolo!).',
    size: '15–22 cm per *T. hermanni*, fino a 30–35 cm per *T. marginata* (mentre l’esotica *Centrochelys sulcata* supera i 70 cm e i 50 kg!).',
    diet: 'Strettamente **erbivore fibrose**: erbe selvatiche di campo (tarassaco, piantaggine, malva, trifoglio, cicoria selvatica, radicchio). Frutta quasi mai (fermenta nell’intestino!), mai pane, latte, carne o pasta.',
    habitat: 'Terrestre mediterraneo soleggiato (giardino recintato e protetto da predatori; i baby vanno protetti da corvi e topi).',
    behavior: 'Diurne, amanti del sole mattutino per termoregolarsi; nei mesi freddi le specie europee vanno in letargo naturale tra 4°C e 8°C.',
    venomOrSafety: 'Innocue; le specie *Testudo* europee sono **strettamente protette in Allegato A CITES** (è obbligatorio il certificato CITES giallo e microchip).',
    funFact: 'Il carapace non è una "casetta" staccabile: è fuso direttamente con la colonna vertebrale e le costole ed è innervato, quindi la tartaruga sente quando viene sfiorata!',
  },
  {
    id: 'tartaruga-acqua',
    commonName: 'Tartaruga d’Acqua Dolce',
    scientificName: 'Trachemys scripta / Pseudemys / Sternotherus odoratus',
    group: 'rettili',
    keywords: ['tartaruga d acqua', 'tartaruga acquatica', 'trachemys', 'sternotherus', 'pseudemys', 'tartaruga'],
    summary:
      'Le tartarughe palustri semi-acquatiche combinano nuoto attivo e lunghe soste all’asciutto sotto il sole (*basking*) per sintetizzare vitamina D3 e mantenere il carapace sano.',
    lifespan: '**25–40 anni** se tenute correttamente.',
    size: 'Le piccole *Sternotherus* restano sui 10–13 cm; *Trachemys* e *Pseudemys* raggiungono facilmente **22–30 cm**!',
    diet: 'Onnivore: pesce d’acqua dolce intero (latterini), insetti, chiocciole, piante acquatiche e radicchio/tarassaco. **Mai basare la dieta sui gamberetti secchi** (causano gravi carenze di vitamina A e calcio!).',
    habitat: 'Semi-acquatico (stagni e fiumi lenti con zona emersa asciutta riscaldata da spot + lampada UVB 5%).',
    behavior: 'Ottime nuotatrici, curiose e voraci; richiedono filtri esterni molto potenti perché sporcano molto l’acqua.',
    venomOrSafety: 'Attenzione: *Trachemys scripta* è oggi specie esotica invasiva regolamentata in UE (vietata la vendita e il rilascio in natura, gravissimo danno ecologico!).',
    funFact: 'Alcune tartarughe d’acqua dolce, durante l’ibernazione sott’acqua, riescono ad assorbire ossigeno disciolto attraverso i vasi sanguigni della cloaca (respirazione cloacale)!',
  },
  {
    id: 'dendrobates',
    commonName: 'Rana Freccia (Dendrobates)',
    scientificName: 'Dendrobates tinctorius / D. leucomelas / Epipedobates anthonyi',
    group: 'anfibi',
    keywords: ['dendrobates', 'rana freccia', 'rane freccia', 'tinctorius', 'leucomelas', 'poison dart'],
    summary:
      'Le *Dendrobates* sono minuscole rane diurne tropicali sudamericane dai colori aposematici spettacolari, protagoniste dei terrari paludari bioattivi super piantumati.',
    lifespan: '**8–15 anni** in cattività.',
    size: 'Piccolissime: **2,5–5 cm** secondo la specie.',
    diet: 'Micro-insetti vivi ogni giorno/a giorni alterni: *Drosophila melanogaster/hydei*, collemboli, afidi e micro-isopodi spolverati con integratori specifici per anfibi.',
    habitat: 'Foresta pluviale neotropicale (lettiera di foglie, muschi e bromelie).',
    behavior: 'Diurne, attive e curiose; molte specie offrono cure parentali incredibili trasportando i girini sul dorso fino alle ascelle d’acqua delle bromelie!',
    care: {
      temp: '21°C – 25°C (sensibili al caldo sopra i 27°C!)',
      humidity: '80% – 100% con nebulizzazione fine e ottima micro-ventilazione',
      terrarium: 'Terrario bioattivo 45×45×45 cm o superiore con doppio fondo drenante, bromelie e microfauna',
      difficulty: 'Intermedio',
    },
    venomOrSafety: 'Gli esemplari **nati in cattività NON sono velenosi!** In natura accumulano alcaloidi tossici (batracotossine) esclusivamente da specifici acari e formiche tropicali della loro dieta selvatica.',
    funFact: 'Le mamme di *Oophaga pumilio* nutrono i loro girini depositati nelle bromelie deponendo regolarmente uova non fecondate apposta per sfamarli!',
  },
  {
    id: 'pacman',
    commonName: 'Rana Pacman (Rana Cornuta)',
    scientificName: 'Ceratophrys cranwelli / Ceratophrys ornata',
    group: 'anfibi',
    keywords: ['pacman', 'ceratophrys', 'rana cornuta', 'rana pacman'],
    summary:
      'La rana Pacman è un anfibio fossorio sudamericano dalla bocca enorme e dalla forma rotonda buffissima: un predatore d’agguato che resta semi-sepolto nel substrato umido ad attendere la preda.',
    lifespan: '**7–12 anni**.',
    size: '**10–15 cm** (le femmine diventano molto più grandi e rotonde dei maschi).',
    diet: 'Carnivora vorace: lombrichi, blatte, grilli, pesciolini d’acqua dolce senza tiaminasi (es. latterini) e solo molto di rado piccoli roditori decongelati (per evitare lipidosi epatica).',
    habitat: 'Fossorio / Sottobosco umido sudamericano.',
    behavior: 'Sedentaria e solitaria (strettamente cannibale!). Non va maneggiata a mani nude per la pelle permeabile.',
    care: {
      temp: '24°C – 27°C diurni · 20°C – 22°C notturni',
      humidity: '70% – 85% con substrato umido soffice (fibra di cocco/torba) e ciotola d’acqua declorata bassa',
      terrarium: '45×30×30 cm orizzontale con 8–10 cm di substrato scavabile',
      difficulty: 'Principiante / Intermedio',
    },
    venomOrSafety: 'Non è velenosa, ma ha placche ossee affilate (odontoidi) nella mascella e un morso sorprendente se scambia un dito per una preda: usa sempre pinze lunghe!',
    funFact: 'Quando il terreno si secca in natura, si avvolge in un bozzolo di pelle mutata per trattenere l’umidità ed entra in estivazione per mesi!',
  },
  {
    id: 'boa-constrictor',
    commonName: 'Boa Constrictor',
    scientificName: 'Boa imperator / Boa constrictor',
    group: 'rettili',
    keywords: ['boa', 'boa constrictor', 'boa imperator'],
    summary:
      'Il boa costrittore è un grande serpente neotropicale non velenoso, muscoloso e longevo, molto apprezzato dai terraristi esperti per la sua maestosità.',
    lifespan: '**20–30 anni** (talvolta oltre 35 anni).',
    size: '**180–280 cm** nei comuni *Boa imperator* (esistono località nane insulari sui 130–160 cm e grandi femmine oltre i 3 metri).',
    diet: 'Roditori decongelati proporzionati (ratti, cavie o conigli nei grandi adulti) con pasti ben distanziati (ogni 14–28 giorni da adulto per evitare obesità).',
    habitat: 'Semi-arboreo da giovane, terricolo da adulto (foreste e savane centro/sudamericane).',
    behavior: 'Generalmente calmo se abituato, ma possiede una forte risposta predatoria al cibo e grande forza fisica.',
    venomOrSafety: 'Non velenoso, ma è un serpente di grossa taglia da gestire con responsabilità; *Boa constrictor* è in CITES Allegato B (alcune sottospecie come *B. c. occidentalis* in Allegato A).',
    funFact: 'A differenza di pitoni e colubridi, i boa sono **ovovivipari**: non depongono uova ma partoriscono piccoli già formati e indipendenti!',
  },
  {
    id: 'iguana',
    commonName: 'Iguana Verde',
    scientificName: 'Iguana iguana',
    group: 'rettili',
    keywords: ['iguana', 'iguana verde'],
    summary:
      'L’iguana verde è un grande sauro arboricolo erbivoro del Centro-Sud America: bellissima ma molto impegnativa da adulta per via della taglia enorme e del carattere territoriale.',
    lifespan: '**15–20 anni**.',
    size: '**150–200 cm** (di cui due terzi sono la coda usata come frusta difensiva!).',
    diet: '100% **erbivora** (verdure a foglia scura ricche di calcio: tarassaco, cicoria, cime di rapa, fiori di ibisco; poca frutta). Le proteine animali danneggiano gravemente i suoi reni!',
    habitat: 'Arboreo diurno di foresta tropicale (richiede una vera e propria stanza/voliera riscaldata da almeno 200×120×200 cm con potente UVB).',
    behavior: 'I maschi in stagione riproduttiva diventano molto territoriali e aggressivi.',
    venomOrSafety: 'Non velenosa ma dotata di artigli affilati, denti seghettati e frustate di coda molto dolorose; sconsigliata ai principianti.',
    funFact: 'Sulla sommità della testa possiede un **"terzo occhio" parietale** sensibile a luce e ombre, che la avvisa dell’arrivo di rapaci dall’alto!',
  },
  {
    id: 'coccodrillo',
    commonName: 'Coccodrillo / Alligatore',
    scientificName: 'Crocodylia (Crocodylus / Alligator)',
    group: 'rettili',
    keywords: ['coccodrillo', 'coccodrilli', 'alligatore', 'alligatori', 'caimano'],
    summary:
      'I coccodrilli sono gli arcosauri viventi più vicini geneticamente agli uccelli e agli antichi dinosauri — rimasti quasi invariati nel piano corporeo da oltre 80 milioni di anni.',
    lifespan: '**50–70+ anni** nelle specie più grandi (come il coccodrillo del Nilo o marino).',
    size: 'Dai 1,5 m del caimano nano fino ai **5–6+ metri** del coccodrillo marino (*Crocodylus porosus*).',
    diet: 'Carnivori predatori d’agguato: pesci, uccelli, anfibi e mammiferi.',
    habitat: 'Acque dolci, paludi ed estuari tropicali e subtropicali.',
    behavior: 'Sorprendentemente premurosi come genitori: le femmine sorvegliano il nido e trasportano delicatamente i neonati in acqua dentro la propria bocca!',
    venomOrSafety: 'Predatori apicali estremamente pericolosi (in Italia la detenzione privata è rigorosamente vietata dalla normativa sugli animali pericolosi!).',
    funFact: 'Hanno un **cuore a 4 camere** unico tra i rettili (simile a quello di uccelli e mammiferi) e valvole speciali per deviare il sangue durante le lunghe immersioni!',
  },
  {
    id: 'tokay',
    commonName: 'Geco Tokay',
    scientificName: 'Gekko gecko',
    group: 'rettili',
    keywords: ['tokay', 'gekko gecko'],
    summary:
      'Il geco Tokay è un imponente geco arboricolo asiatico dalla livrea azzurro-grigia punteggiata di arancio, celebre per il richiamo vocale *"to-kay!"* e il temperamento focoso.',
    lifespan: '**15–20 anni**.',
    size: '**28–35 cm**.',
    diet: 'Insettivoro robusto: grosse blatte, locuste, grilli e saltuariamente piccoli vertebrati.',
    habitat: 'Arboreo tropicale del Sud-Est Asiatico.',
    behavior: 'Molto difensivo e vocale: spalanca la bocca ed emette versi di avvertimento se disturbato. Specie affascinante da osservazione!',
    care: {
      temp: '26°C – 31°C diurni · 22°C – 24°C notturni',
      humidity: '65% – 85%',
      terrarium: 'Almeno 60×45×90 cm verticale con grosse cortecce e bamboo',
      difficulty: 'Intermedio',
    },
    venomOrSafety: 'Non è velenoso ma ha mascelle potentissime e tende a non mollare la presa se morde: va gestito come animale da osservazione!',
    funFact: 'Le sue lamelle subdigitali sfruttano le **forze di Van der Waals** a livello nanometrico, permettendogli di sostenere l’intero peso del corpo sul vetro con una sola zampa!',
  },
  {
    id: 'ciliatus',
    commonName: 'Geco Crestato',
    scientificName: 'Correlophus ciliatus',
    group: 'rettili',
    keywords: ['ciliatus', 'correlophus', 'crestato', 'geco crestato', 'crested gecko'],
    summary:
      'Il geco crestato della Nuova Caledonia è uno dei rettili arboricoli più amati al mondo: docile, espressivo (con le sue "ciglia" morbide) e facilissimo da gestire vicino a temperatura ambiente.',
    lifespan: '**15–20 anni**.',
    size: '**18–22 cm** (coda inclusa).',
    diet: 'Frugivoro/insettivoro: **pappa completa CGD** 2–3 volte/sett. + insetti vivi spolverati con calcio 1–2 volte/sett.',
    habitat: 'Arboreo foresta pluviale neocaledoniana.',
    behavior: 'Crepuscolare/notturno e agile saltatore. A differenza del leopardino, se perde la coda per autotomia non la rigenera (ma vive benissimo senza!).',
    care: {
      temp: '21°C – 25°C (mai picchi oltre 27–28°C!)',
      humidity: '60% – 80% la sera con asciugatura diurna al 50%',
      terrarium: '45×45×60 cm verticale ben piantumato',
      difficulty: 'Principiante',
    },
    venomOrSafety: 'Totalmente innocuo e docile.',
    funFact: 'Fino al 1994 era considerato estinto in natura, prima di essere riscoperto in Nuova Caledonia dopo una tempesta tropicale!',
  },
  {
    id: 'leachianus',
    commonName: 'Geco Gigante della Nuova Caledonia',
    scientificName: 'Rhacodactylus leachianus',
    group: 'rettili',
    keywords: ['leachianus', 'leachie', 'geco gigante'],
    summary:
      'Il *Rhacodactylus leachianus* è il geco vivente più grande e pesante al mondo, con pelle vellutata mimetica come muschio e corteccia.',
    lifespan: '**20–30+ anni**.',
    size: '**25–38 cm** (a seconda della località: Island vs Grande Terre).',
    diet: 'Pappa completa per gechi frugivori (CGD) integrata con insetti e polpa di frutta matura occasionale.',
    habitat: 'Arboreo / Corticale forestale (Nuova Caledonia).',
    behavior: 'Molto territoriale all’interno della propria teca (*cage defensive*), emette buffi grugniti e fischi se disturbato nel suo tubo di sughero!',
    care: {
      temp: '22°C – 26°C',
      humidity: '65% – 80%',
      terrarium: '60×45×90 cm per adulti (box più raccolti per i baby)',
      difficulty: 'Intermedio',
    },
    venomOrSafety: 'Non velenoso, ma il morso di un adulto territoriale è deciso.',
    funFact: 'Le popolazioni locali Kanak lo chiamavano "il diavolo tra gli alberi" per i suoi vocalizzi notturni che riecheggiano nella foresta!',
  },
  {
    id: 'pogona',
    commonName: 'Drago Barbuto',
    scientificName: 'Pogona vitticeps',
    group: 'rettili',
    keywords: ['pogona', 'vitticeps', 'drago barbuto', 'bearded dragon'],
    summary:
      'La *Pogona vitticeps* è un sauro diurno australiano carismatico e interattivo, noto per la "barba" golare spinosa che scurisce e gonfia per comunicare.',
    lifespan: '**10–15 anni**.',
    size: '**45–55 cm**.',
    diet: 'Da giovane 70% insetti + 30% verdure; da adulto **70–80% verdure fibrose** (cicoria, tarassaco, rucola, radicchio) + 20–30% insetti.',
    habitat: 'Terricolo / Semi-arboreo arido australiano (diurno eliotermico).',
    behavior: 'Diurno, osservatore e molto espressivo: i giovani fanno un caratteristico "saluto lento" con la zampa anteriore (*arm waving*) in segno di sottomissione.',
    care: {
      temp: 'Basking spot 38–42°C · Zona fredda 25–28°C',
      humidity: '30% – 40%',
      terrarium: 'Almeno 120×60×60 cm con tubo UVB T5 10–12% ad alta resa',
      difficulty: 'Principiante / Intermedio',
    },
    venomOrSafety: 'Totalmente docile e innocuo per l’uomo.',
    funFact: 'Nelle uova di *Pogona*, temperature di incubazione molto alte possono causare inversione sessuale, trasformando embrioni geneticamente maschi (ZZ) in femmine fertili!',
  },
  {
    id: 'pitone-reale',
    commonName: 'Pitone Reale',
    scientificName: 'Python regius',
    group: 'rettili',
    keywords: ['pitone reale', 'python regius', 'ball python', 'pitone'],
    summary:
      'Il pitone reale è un boide africano compatto, tranquillo e crepuscolare, chiamato *Ball Python* perché se intimorito si appallottola nascondendo la testa al centro delle spire.',
    lifespan: '**25–35+ anni** (il record documentato supera i 60 anni!).',
    size: '**110–150 cm** (le femmine sono più robuste dei maschi).',
    diet: 'Roditori decongelati proporzionati (preferibilmente ratti negli adulti) ogni 7–14 giorni secondo età e taglia.',
    habitat: 'Terricolo / Crepuscolare (savane, praterie e tane di termiti dell’Africa occidentale).',
    behavior: 'Timido, schivo e non aggressivo; può fare fisiologici periodi di digiuno invernale se maturo.',
    care: {
      temp: 'Punto caldo 31–32°C · Zona fredda 25–26°C (sempre termostatato)',
      humidity: '60% – 75% (80% in premuta)',
      terrarium: 'Almeno 120×60×60 cm con due tane strette identiche (lato caldo e freddo)',
      difficulty: 'Principiante',
    },
    venomOrSafety: 'Totalmente privo di veleno e docile; è in Allegato B CITES (richiede sempre documento di nascita in cattività).',
    funFact: 'Sulle squame labiali superiori possiede delle **fossette termorecettoriali** capaci di "vedere" la traccia infrarossa del calore corporeo delle prede al buio totale!',
  },
  {
    id: 'pantherophis',
    commonName: 'Serpente del Grano',
    scientificName: 'Pantherophis guttatus',
    group: 'rettili',
    keywords: ['serpente del grano', 'pantherophis', 'guttatus', 'corn snake', 'elaphe', 'serpente'],
    summary:
      'Il serpente del grano è uno dei colubridi più robusti, attivi e docili in assoluto, perfetto per chi si avvicina ai serpenti non velenosi.',
    lifespan: '**15–22 anni**.',
    size: '**110–150 cm** (corpo slanciato).',
    diet: 'Topi decongelati proporzionati ogni 5–7 giorni da baby, ogni 10–14 giorni da adulto.',
    habitat: 'Terricolo / Semi-arboreo temperato del Nord America.',
    behavior: 'Curioso, facile da nutrire e celebre "mago della fuga": i baby riescono a passare da fessure di pochi millimetri!',
    care: {
      temp: 'Punto caldo 28–30°C · Zona fredda 22–24°C',
      humidity: '45% – 60%',
      terrarium: '120×50×50 cm con chiusura anti-fuga sicura',
      difficulty: 'Principiante',
    },
    venomOrSafety: 'Del tutto non velenoso e non soggetto a CITES.',
    funFact: 'Quando si sente minacciato in natura fa vibrare rapidamente la punta della coda tra le foglie secche per imitare il suono di un serpente a sonagli!',
  },
  {
    id: 'litoria',
    commonName: 'Raganella di White',
    scientificName: 'Litoria caerulea',
    group: 'anfibi',
    keywords: ['litoria', 'caerulea', 'raganella', 'raganelle', 'rana di white'],
    summary:
      'La *Litoria caerulea* (raganella australiana di White) è un anfibio arboricolo paffuto e dall’espressione sorridente, molto robusto rispetto ad altre rane tropicali.',
    lifespan: '**12–16+ anni**.',
    size: '**9–11 cm**.',
    diet: 'Insetti vivi (grilli, blatte, locuste) spolverati con calcio e vitamine; tende facilmente all’obesità, quindi porzioni misurate!',
    habitat: 'Arboricolo australiano e della Nuova Guinea.',
    behavior: 'Notturna, calma e vocale (i maschi gracchiano al crepuscolo); mai toccare a mani nude senza guanti in nitrile inumiditi con acqua declorata.',
    care: {
      temp: '24°C – 28°C diurni · 20°C – 22°C notturni',
      humidity: '50% – 70% (non fradicio!)',
      terrarium: '45×45×60 cm verticale ben aerato con ciotola ampia di acqua declorata',
      difficulty: 'Principiante',
    },
    venomOrSafety: 'Innocua; secerne sulla pelle peptidi antimicrobici naturali (caerine) studiati persino in farmacologia!',
    funFact: 'Può cambiare sfumatura dal verde brillante al verde-oliva o bluastro a seconda di temperatura, umidità e luce!',
    exactVideoId: 'yt-litoria',
  },

  /* ======================= MAMMALS ======================= */
  {
    id: 'cane',
    commonName: 'Cane',
    scientificName: 'Canis lupus familiaris',
    group: 'mammiferi',
    keywords: ['cane', 'cani', 'cucciolo', 'canis', 'dog'],
    summary:
      'Il cane è un mammifero carnivoro-onnivoro addomesticato dal lupo oltre 15.000 anni fa: uno degli animali più sociali ed empatici del pianeta, coevoluto per leggere le nostre emozioni e il nostro sguardo.',
    lifespan: 'In media **10–15 anni** (le taglie piccole arrivano spesso a 15–17 anni, le giganti intorno agli 8–10 anni).',
    size: 'Variabilità morfologica unica tra i mammiferi: da meno di 2 kg (Chihuahua) fino a oltre 80–90 kg (Alano, San Bernardo).',
    diet: 'Onnivoro a prevalenza carnivora: dieta completa bilanciata (crocchette di qualità, umido o casalinga/BARF formulata da veterinario nutrizionista). **Alimenti tossici da evitare sempre:** cioccolato (teobromina), uva/uvetta, cipolla, aglio, xilitolo e avocado.',
    habitat: 'Animale domestico sociale; ha bisogno di passeggiate quotidiane, stimolazione olfattiva e interazione col proprio gruppo familiare.',
    behavior: 'Comunica moltissimo attraverso postura, coda, orecchie, vocalizzi e marcature olfattive; possiede fino a **300 milioni di recettori olfattivi** (contro i nostri ~6 milioni!).',
    venomOrSafety: 'Per qualsiasi dubbio su salute, vaccini, alimentazione clinica o sintomi, rivolgiti sempre al tuo medico veterinario.',
    funFact: 'I cani hanno sviluppato un piccolo muscolo facciale specifico (*LAOM*) assente nei lupi, che permette loro di alzare l’interno delle sopracciglia creando il classico "sguardo da cucciolo" irresistibile per gli umani!',
  },
  {
    id: 'gatto',
    commonName: 'Gatto',
    scientificName: 'Felis catus',
    group: 'mammiferi',
    keywords: ['gatto', 'gatti', 'gattino', 'micio', 'felis catus', 'felino'],
    summary:
      'Il gatto domestico è un piccolo felino crepuscolare **carnivoro stretto**, discendente dal gatto selvatico nordafricano (*Felis lybica*): agile, territoriale, pulitissimo e dotato di sensi finissimi.',
    lifespan: '**12–18 anni** nei gatti domestici indoor (talvolta oltre i 20 anni!).',
    size: 'In media **3,5–5,5 kg** (fino a 8–10 kg in razze grandi come il Maine Coon).',
    diet: '**Carnivoro obbligato:** ha bisogno assoluto di proteine animali e nutrienti essenziali come la **taurina** (che non riesce a sintetizzare da solo!). Fondamentale l’idratazione (cibo umido + fontanelle, perché beve poco per natura). Tossici: gigli (*Lilium*, letali per i reni!), cioccolato, cipolla, aglio, paracetamolo.',
    habitat: 'Domestico territoriale: ama gli spazi verticali (mensole, tiragraffi alti) da cui osservare l’ambiente in sicurezza.',
    behavior: 'Le **fusa** vibrano tra 25 e 150 Hz: non servono solo a esprimere benessere, ma anche ad auto-calmarsi e favorire la rigenerazione ossea e tissutale! Miagola quasi esclusivamente per comunicare con gli umani, raramente con altri gatti adulti.',
    venomOrSafety: 'Per sintomi, cambi di appetito o cure, contatta sempre il medico veterinario. Nota da aracnofilo: gli antiparassitari spot-on per gatti/cani sono letali per migali e artropodi se usati nella stessa stanza!',
    funFact: 'I gatti non riescono a percepire il sapore dolce perché hanno perso i geni funzionali per il recettore del glucosio nel corso dell’evoluzione!',
  },
  {
    id: 'coniglio',
    commonName: 'Coniglio Domestico',
    scientificName: 'Oryctolagus cuniculus',
    group: 'mammiferi',
    keywords: ['coniglio', 'conigli', 'coniglietto', 'lagomorfo'],
    summary:
      'Il coniglio non è un roditore, ma un **lagomorfo** (ha due paia di incisivi superiori a crescita continua!): è un animale sociale, silenzioso, intelligente e crepuscolare.',
    lifespan: '**8–12 anni** se gestito libero in casa, sterilizzato e nutrito correttamente.',
    size: 'Da 1–1,5 kg (nani) fino a 5–7+ kg (razze giganti).',
    diet: '**Erbivoro stretto:** almeno **80% fieno di ottima qualità sempre a disposizione** (fondamentale per limare i denti e mantenere attivo l’intestino!), verdure fresche fibrose (finocchio, sedano, cicoria) e pochissima frutta. **Mai semi, pane, cereali o mangimi colorati!**',
    habitat: 'Vive bene libero in casa (con cavi elettrici protetti) — mai chiuso in gabbiette minuscole!',
    behavior: 'Animale preda: non ama essere sollevato da terra (si sente vulnerabile), preferisce coccole a livello del pavimento e si lega profondamente ai compagni umani o a un altro coniglio.',
    venomOrSafety: 'Per salute, vaccini obbligatori (MEV1, MEV2, mixomatosi) o blocco intestinale (emergenza!), rivolgiti sempre a un **veterinario esperto in animali esotici (SIVAE)**.',
    funFact: 'Pratica la **ciecotrofia**: produce morbide palline ricche di vitamine del gruppo B che ri-ingerisce direttamente per completare la digestione delle fibre vegetali!',
  },
  {
    id: 'criceto',
    commonName: 'Criceto',
    scientificName: 'Mesocricetus auratus / Phodopus sungorus',
    group: 'mammiferi',
    keywords: ['criceto', 'criceti', 'dorato', 'roborovskij', 'russo', 'winter white'],
    summary:
      'I criceti sono piccoli roditori crepuscolari/notturni e **strettamente solitari** (da adulti difendono ferocemente il territorio anche contro altri criceti!).',
    lifespan: '**2–3 anni** in media.',
    size: '7–10 cm nei nani (*Phodopus*), 15–18 cm nel criceto dorato (*Mesocricetus auratus*).',
    diet: 'Onnivoro granivoro: mix naturale di piccoli semi variati, verdure fresche quotidiane e piccole fonti proteiche (camole essiccate/insetti).',
    habitat: 'Fossorio: richiede un habitat ampio (almeno 80×50 cm per nani, 100×50 cm per dorati) con **15–25 cm di lettiera scavabile** (canapa/carta) e una ruota grande a superficie piena (mai a sbarre!).',
    behavior: 'Scava tunnel complessi e raccoglie provviste nelle tasche guanciali estensibili fino alle spalle.',
    venomOrSafety: 'Innocuo; per cure mediche serve un veterinario esperto in esotici.',
    funFact: 'Le loro tasche guanciali possono dilatarsi fino a contenere cibo pari a circa il **20% del loro peso corporeo**!',
  },
  {
    id: 'furetto',
    commonName: 'Furetto',
    scientificName: 'Mustela putorius furo',
    group: 'mammiferi',
    keywords: ['furetto', 'furetti', 'mustelide'],
    summary:
      'Il furetto è un mustelide domestico carnivoro stretto, buffissimo, giocherellone e instancabilmente curioso, capace di dormire fino a 16–18 ore al giorno per poi scatenarsi in corse acrobatiche!',
    lifespan: '**6–10 anni**.',
    size: '35–50 cm (peso 0,7–2 kg, i maschi sono quasi il doppio delle femmine).',
    diet: '**Carnivoro obbligato** dal metabolismo rapidissimo: dieta carnivora pura ad alto contenuto proteico/lipidico (prede intere, carne cruda bilanciata o crocchette grain-free specifiche per furetti). Mai zuccheri, frutta o carboidrati!',
    habitat: 'Domestico in ambienti "a prova di furetto" (si infila ovunque e ruba oggetti in gomma/spugna!).',
    behavior: 'Famoso per la *"weasel war dance"*: saltella lateralmente con la schiena arcuata e la coda gonfia facendo versi buffi (*dooking*) quando è super felice!',
    venomOrSafety: 'Necessita di un veterinario esperto in esotici (vaccini cimurro e prevenzione iperestrogenismo nelle femmine).',
    funFact: 'Il nome *furetto* deriva dal latino *furittus*, che significa letteralmente **"piccolo ladro"**, per la sua irresistibile abitudine di nascondere oggetti in posti segreti!',
  },
  {
    id: 'riccio-africano',
    commonName: 'Riccio Africano',
    scientificName: 'Atelerix albiventris',
    group: 'mammiferi',
    keywords: ['riccio', 'riccio africano', 'atelerix'],
    summary:
      'Il riccio africano pigmeo è un piccolo mammifero insettivoro notturno (da non confondere col riccio europeo *Erinaceus europaeus*, fauna selvatica protetta la cui detenzione è vietata!).',
    lifespan: '**4–6 anni**.',
    size: '15–20 cm (300–550 g).',
    diet: 'Insettivoro: blatte, grilli, tarme con moderazione e crocchette di alta qualità a basso tenore di grassi.',
    habitat: 'Caldo e asciutto (23°C – 26°C costanti: sotto i 21°C rischia un tentativo di ibernazione letale!).',
    behavior: 'Solitario e notturno; percorre chilometri sulla ruota ogni notte.',
    venomOrSafety: 'Gli aculei non sono velenosi né lanciabili; per la salute serve sempre un veterinario esotico.',
    funFact: 'Quando sente un odore nuovo e interessante fa l’**"anointing"**: produce schiuma salivare e se la spalma sugli aculei con contorsioni acrobatiche!',
  },
  {
    id: 'lupo',
    commonName: 'Lupo',
    scientificName: 'Canis lupus',
    group: 'mammiferi',
    keywords: ['lupo', 'lupi', 'canis lupus'],
    summary:
      'Il lupo è il più grande canide selvatico e un predatore chiave (*keystone species*) fondamentale per l’equilibrio ecologico di foreste e montagne, presente stabilmente anche sull’Appennino e sulle Alpi italiane.',
    lifespan: '6–8 anni in natura (fino a 14–16 in cattività controllata).',
    size: '100–150 cm di lunghezza corpo + coda; 25–45 kg nel lupo appenninico (*C. l. italicus*), fino a 65+ kg nei grandi lupi artici.',
    diet: 'Carnivoro opportunista: principalmente ungulati selvatici (caprioli, cinghiali, cervi), integrati con piccoli mammiferi e bacche.',
    habitat: 'Foreste, montagne, tundra e steppe dell’emisfero boreale.',
    behavior: 'Vive in **branchi familiari cooperativi** guidati dalla coppia riproduttrice (i genitori, non un "capobranco tiranno" — il vecchio mito del lupo alfa aggressivo è stato smentito dagli stessi etologi che lo avevano coniato!).',
    funFact: 'L’ululato di un lupo può essere udito fino a **10 km di distanza** in spazi aperti e serve sia a riunire il branco sia a segnalare pacificamente il territorio ad altri branchi!',
  },
  {
    id: 'pipistrello',
    commonName: 'Pipistrello',
    scientificName: 'Chiroptera',
    group: 'mammiferi',
    keywords: ['pipistrello', 'pipistrelli', 'chirottero', 'chirotteri'],
    summary:
      'I pipistrelli sono gli **unici mammiferi capaci di volo attivo vero e proprio** (grazie alla membrana alare tesa tra le dita lunghissime della mano) e sono preziosissimi alleati contro le zanzare!',
    lifespan: 'Sorprendentemente longevi per la taglia: **10–30+ anni**!',
    size: 'Dai 3 cm del pipistrello calabrone (*Craseonycteris*) fino a 1,7 m di apertura alare nelle grandi volpi volanti frugivore.',
    diet: 'La maggior parte (e tutte le specie europee!) sono **insettivori voracissimi** (un singolo pipistrello può mangiare 1.000+ insetti a notte!); ai tropici esistono specie frugivore, nettarivore e solo 3 specie ematofaghe su oltre 1.400!',
    habitat: 'Grotte, alberi cavi, sottotetti e foreste di quasi tutto il mondo.',
    behavior: 'Si orientano nel buio assoluto tramite **ecolocalizzazione ultrasonica** ad altissima precisione; dormono appesi a testa in giù grazie a tendini autobloccanti che non richiedono sforzo muscolare.',
    funFact: 'Non sono affatto ciechi — anzi, molti pipistrelli frugivori hanno una vista notturna eccellente — e non si impigliano mai nei capelli!',
  },
  {
    id: 'capibara',
    commonName: 'Capibara',
    scientificName: 'Hydrochoerus hydrochaeris',
    group: 'mammiferi',
    keywords: ['capibara', 'capybara', 'hydrochoerus'],
    summary:
      'Il capibara è il **roditore vivente più grande del mondo**, originario delle zone umide del Sud America e famoso per la sua incredibile calma sociale.',
    lifespan: '8–10 anni in natura (fino a 12 in strutture zoologiche).',
    size: '105–135 cm di lunghezza e **35–65 kg** di peso!',
    diet: 'Erbivoro pascolatore: erbe acquatiche, giunchi, cortecce e frutti.',
    habitat: 'Semi-acquatico: savane allagate, fiumi e paludi sudamericane (ha zampe parzialmente palmate!).',
    behavior: 'Altamente sociale (vive in gruppi di 10–20 individui) e così tranquillo che spesso uccelli, tartarughe e scimmie si siedono letteralmente sulla sua schiena!',
    funFact: 'Può restare completamente immerso sott’acqua fino a **5 minuti** per sfuggire ai predatori, lasciando emergere solo narici, occhi e orecchie che sono allineati in cima al capo!',
  },

  /* ======================= BIRDS ======================= */
  {
    id: 'pappagallo',
    commonName: 'Pappagallo (Calopsite, Cocorita, Cenerino, Ara)',
    scientificName: 'Psittaciformes',
    group: 'uccelli',
    keywords: ['pappagallo', 'pappagalli', 'calopsite', 'cocorita', 'cenerino', 'inseparabile', 'ara', 'uccello', 'uccelli'],
    summary:
      'I pappagalli sono tra gli uccelli più intelligenti, sociali ed emotivamente complessi del regno animale, dotati di zampe zigodattili e becco adunco sensibilissimo.',
    lifespan: '8–15 anni (cocorite/inseparabili), 15–25 anni (calopsiti), fino a **50–80 anni** nei grandi pappagalli (Cenerino, Ara, Cacatua)!',
    size: 'Dai 18 cm di una cocorita fino a oltre 90 cm di un’Ara giacinto.',
    diet: 'Estrusi completi di qualità, verdure fresche variate ogni giorno, semi germogliati e frutta con moderazione. **Mai basare la dieta solo su semi di girasole** (causano fegato grasso!). **Letali:** avocado, cioccolato, teflon surriscaldato (padelle antiaderenti!), fumo e candele profumate.',
    habitat: 'Richiedono voliere spaziose, volo libero quotidiano in casa in sicurezza, giochi da distruggere (*foraging*) e tanta compagnia.',
    behavior: 'Altamente sociali e vocali: se lasciati soli e annoiati soffrono profondamente (fino all’autodeplumazione).',
    venomOrSafety: 'Per visite e patologie aviare serve sempre un veterinario esperto in animali esotici/aviare (SIVAE).',
    funFact: 'Il pappagallo Cenerino (*Psittacus erithacus*) dimostra capacità cognitive paragonabili a quelle di un bambino di 4–5 anni nel riconoscere colori, forme, materiali e quantità!',
  },
  {
    id: 'gufo',
    commonName: 'Gufo / Civetta (Rapaci Notturni)',
    scientificName: 'Strigiformes',
    group: 'uccelli',
    keywords: ['gufo', 'gufi', 'civetta', 'barbagianni', 'allocco', 'rapace', 'rapaci', 'falco', 'aquila'],
    summary:
      'Gli Strigiformi (gufi, civette, barbagianni, allocchi) sono predatori notturni dall’ingegneria naturale pazzesca: volo completamente silenzioso, vista telescopica e udito tridimensionale.',
    lifespan: '10–25+ anni (fino a 40+ nei grandi gufi reali).',
    size: 'Dai 15 cm dell’assiolo fino ai 70+ cm (1,8 m di apertura alare) del gufo reale (*Bubo bubo*).',
    diet: 'Carnivori rigorosi: piccoli mammiferi, uccelli, grandi insetti; rigurgitano regolarmente le parti indigeribili (ossa, peli) sotto forma di pallottole dette **borre**.',
    habitat: 'Boschi, campagne, montagne e parchi di tutto il mondo.',
    behavior: 'Volo silenziosissimo grazie ai bordi "a pettine" delle penne remiganti che spezzano la turbolenza dell’aria.',
    funFact: 'I gufi non possono ruotare gli occhi nelle orbite (sono tubolari!), ma compensano ruotando il collo fino a **270°** grazie a 14 vertebre cervicali e a speciali vasi sanguigni "di riserva" che evitano l’interruzione del flusso al cervello!',
  },
  {
    id: 'pinguino',
    commonName: 'Pinguino',
    scientificName: 'Spheniscidae',
    group: 'uccelli',
    keywords: ['pinguino', 'pinguini'],
    summary:
      'I pinguini sono uccelli marini dell’emisfero australe che hanno trasformato le ali in pinne idrodinamiche perfette per "volare" sott’acqua a oltre 30 km/h!',
    lifespan: '15–20 anni in media.',
    size: 'Dai 33 cm del pinguino minore blu fino a **120 cm** del pinguino imperatore (*Aptenodytes forsteri*).',
    diet: 'Pesci, krill e calamari catturati in immersione.',
    habitat: 'Non vivono solo sul ghiaccio! Esistono pinguini anche sulle coste temperate di Sudafrica, Sud America, Nuova Zelanda e persino all’Equatore (Galápagos)!',
    behavior: 'Estremamente sociali: i pinguini imperatore si alternano in enormi "testuggini" compatte per resistere a tempeste di -60°C.',
    funFact: 'Il pinguino imperatore può immergersi fino a oltre **500 metri di profondità** e trattenere il respiro per più di 20 minuti!',
  },

  /* ======================= MARINE LIFE & FISH ======================= */
  {
    id: 'polpo',
    commonName: 'Polpo',
    scientificName: 'Octopus vulgaris (Cephalopoda)',
    group: 'marini',
    keywords: ['polpo', 'polpi', 'piovra', 'octopus', 'cefalopode', 'seppia', 'calamaro'],
    summary:
      'Il polpo è uno degli invertebrati più intelligenti e alieni della Terra: maestro del mimetismo istantaneo, problem-solver straordinario e dotato di un sistema nervoso distribuito incredibile.',
    lifespan: 'Sorprendentemente breve nonostante l’intelligenza: **1–2 anni** (fino a 3–5 nel polpo gigante del Pacifico).',
    size: 'Il polpo comune del Mediterraneo misura ~60–100 cm di apertura tentacolare; il polpo gigante del Pacifico supera i 4 metri!',
    diet: 'Carnivoro predatore: granchi, molluschi bivalvi, gamberi e pesci (ha un becco chitinoso simile a quello di un pappagallo!).',
    habitat: 'Fondali rocciosi e praterie marine di tutti gli oceani.',
    behavior: 'Solitario, curioso, capace di aprire barattoli a vite, usare gusci di cocco come rifugio portatile e cambiare colore + texture della pelle in meno di 200 millisecondi!',
    venomOrSafety: 'Quasi tutti i polpi hanno una saliva leggermente velenosa per paralizzare i crostacei (innocua per noi), con la celebre eccezione del piccolo **polpo dagli anelli blu** (*Hapalochlaena*, tetrodotossina letale!).',
    funFact: 'Il polpo ha **3 cuori**, **sangue blu** (a base di emocianina col rame invece del ferro) e **9 cervelli** (uno centrale più un mini-ganglio semi-autonomo in ciascuna delle 8 braccia)!',
  },
  {
    id: 'squalo',
    commonName: 'Squalo',
    scientificName: 'Selachimorpha',
    group: 'marini',
    keywords: ['squalo', 'squali', 'pescecane', 'orca', 'balena', 'delfino', 'cetaceo'],
    summary:
      'Gli squali sono pesci cartilaginei antichissimi (esistono da oltre 400 milioni di anni — molto prima degli alberi e dei dinosauri!), essenziali per mantenere sani gli ecosistemi marini.',
    lifespan: '20–70 anni nella maggior parte delle specie — lo **squalo della Groenlandia** può superare i **350–400 anni** (il vertebrato più longevo noto!).',
    size: 'Dai 20 cm dello squalo lanterna nano fino ai **12–18 metri** dello squalo balena (gigante mansueto filtratore di plancton!).',
    diet: 'Molto varia: pesci, cefalopodi, crostacei, mammiferi marini oppure puro plancton (squalo balena e squalo elefante).',
    habitat: 'Tutti i mari e gli oceani del mondo (incluso il Mediterraneo!).',
    behavior: 'Dotati delle **ampolle di Lorenzini** sul muso: elettrorecettori capaci di percepire il minuscolo campo elettrico del battito cardiaco di una preda nascosta sotto la sabbia!',
    funFact: 'Gli squali non hanno una singola ossa calcificata nello scheletro (è tutta cartilagine flessibile) e sostituiscono i denti continuamente a nastro trasportatore per tutta la vita!',
  },
  {
    id: 'pesce-betta',
    commonName: 'Pesce Combattente (Betta) & Pesci d’Acquario',
    scientificName: 'Betta splendens / Carassius auratus',
    group: 'marini',
    keywords: ['betta', 'pesce combattente', 'pesce rosso', 'pesci', 'pesce', 'acquario', 'corallo', 'coralli'],
    summary:
      'Il *Betta splendens* (pesce combattente siamese) e il pesce rosso (*Carassius auratus*) sono tra i pesci d’acqua dolce più diffusi, ma spesso vittime del mito della "boccia piccola": entrambi richiedono veri acquari filtrati!',
    lifespan: '**3–5 anni** per il *Betta*; ben **15–25+ anni** per un pesce rosso allevato in vasca grande o laghetto!',
    size: '6–7 cm il *Betta*; fino a **20–30 cm** un pesce rosso comune se ha spazio!',
    diet: 'Il *Betta* è carnivoro/insettivoro (granuli proteici, larve di zanzara, dafnie); il pesce rosso è onnivoro (mangime di qualità + verdure sbollentate).',
    habitat: 'Il *Betta* ama acqua calda (**25–27°C** con riscaldatore), filtro dolce e piante vere in almeno 20–30 litri (1 solo maschio per vasca!). Il pesce rosso è d’acqua fredda (**16–22°C**) e ha bisogno di grandi litraggi (almeno 80–100+ litri per una coppia).',
    behavior: 'Il *Betta* costruisce nidi di bolle in superficie grazie all’organo del labirinto che gli consente di respirare anche aria atmosferica!',
    funFact: 'Il mito che il pesce rosso abbia "3 secondi di memoria" è del tutto falso: test scientifici dimostrano che ricorda percorsi, suoni e volti per mesi!',
  },

  /* ======================= INSECTS, ARACHNIDS & EXOTIC INVERTS ======================= */
  {
    id: 'mantide',
    commonName: 'Mantide Religiosa / Esotica',
    scientificName: 'Hierodula membranacea / Phyllocrania paradoxa / Hymenopus coronatus',
    group: 'insetti',
    keywords: ['mantide', 'mantidi', 'hierodula', 'phyllocrania', 'hymenopus', 'mantide orchidea'],
    summary:
      'Le mantidi sono predatori visivi elegantissimi dotati di zampe anteriori raptatorie velocissime e di un collo mobile che permette loro di ruotare la testa di 180° per osservarti!',
    lifespan: 'Circa **8–14 mesi** (le femmine vivono più a lungo dei maschi).',
    size: '**5–10 cm** secondo la specie.',
    diet: 'Insetti volanti (drosofile, mosche *Lucilia*, falene) e blatte morbide; per specie delicate come la mantide orchidea (*Hymenopus coronatus*) meglio insetti volanti rispetto ai grilli.',
    habitat: 'Arboricolo / fogliare (fiori, rami e foglie secche).',
    behavior: 'Cacciatrici d’agguato puramente visive e strettamente solitarie (salvo poche eccezioni come gruppi ben nutriti di *Phyllocrania paradoxa*).',
    care: {
      temp: '22°C – 28°C secondo la specie',
      humidity: '50% – 80% con ottima ventilazione incrociata',
      terrarium: 'Altezza almeno 3× la lunghezza del corpo con **soffitto in rete morbida/tulle** (mai rete metallica che danneggia i tarsi!)',
      difficulty: 'Principiante (*Hierodula*, *Phyllocrania*) / Intermedio (*Hymenopus*)',
    },
    venomOrSafety: 'Completamente innocue e prive di veleno.',
    funFact: 'Le mantidi sono gli **unici insetti conosciuti con una vera visione stereoscopica 3D** (dimostrata persino mettendogli minuscoli occhialini 3D in laboratorio!) e possiedono un singolo orecchio sul torace per sentire gli ultrasuoni dei pipistrelli!',
  },
  {
    id: 'insetto-stecco',
    commonName: 'Insetto Stecco / Foglia (Fasmidi)',
    scientificName: 'Phasmatodea (Carausius morosus / Extatosoma tiaratum / Phyllium)',
    group: 'insetti',
    keywords: ['insetto stecco', 'insetti stecco', 'insetto foglia', 'fasmide', 'fasmidi', 'extatosoma', 'phyllium'],
    summary:
      'I fasmidi sono maestri assoluti del mimetismo criptico: imitano rametti, licheni e foglie fin nelle venature e oscillano persino come un ramo mosso dal vento quando camminano!',
    lifespan: '**10–18 mesi**.',
    size: 'Da 8 cm (*Carausius*) fino a oltre 20–30 cm nei grandi fasmidi tropicali.',
    diet: '100% **fitofagi (erbivori)**: foglie fresche e non trattate di **rovo (mora)**, rosa, quercia, eucalipto o edera secondo la specie.',
    habitat: 'Fogliare arboricolo; richiedono un terrario alto almeno 3× la lunghezza del corpo per effettuare la muta appesi senza deformazioni.',
    behavior: 'Pacifici, lenti, notturni e quasi sempre allevabili in piccoli gruppi; molte specie si riproducono anche per **partenogenesi** (senza maschi!).',
    venomOrSafety: 'Del tutto innocui (solo poche specie come *Peruphasma* spruzzano un liquido difensivo irritante se stressate).',
    funFact: 'Le uova di molti insetti stecco assomigliano a veri semi vegetali e hanno una parte nutriente (*capitulum*) che convince le formiche a portarle al sicuro sottoterra nel formicaio!',
  },
  {
    id: 'api-formiche',
    commonName: 'Api e Formiche (Insetti Eusociali)',
    scientificName: 'Apis mellifera / Formicidae',
    group: 'insetti',
    keywords: ['ape', 'api', 'formica', 'formiche', 'formicaio', 'vespa', 'calabrone', 'bombo', 'scarabeo', 'coleottero'],
    summary:
      'Api, formiche e vespe appartengono agli Imenotteri e rappresentano il vertice dell’**eusocialità**: colonie che funzionano come un unico superorganismo coordinato da feromoni, danze e divisione del lavoro.',
    lifespan: 'Un’ape operaia vive 4–6 settimane d’estate, mentre una regina vive **3–5 anni**; le regine di alcune formiche (*Lasius niger*) superano i **20–28 anni**!',
    size: 'Pochi millimetri fino a 3–4 cm nei grandi calabroni o formiche proiettile.',
    diet: 'Api: nettare e polline; Formiche: estremamente varie (melata di afidi, semi, insetti, o persino coltivazione di funghi sotterranei nelle formiche tagliafoglie *Atta*!).',
    habitat: 'Quasi ogni ecosistema terrestre del pianeta (tranne l’Antartide).',
    behavior: 'Le api comunicano distanza e direzione esatta dei fiori rispetto al sole tramite la **"danza dell’addome" (waggle dance)**; le formiche usano piste chimiche di feromoni e l’allevamento di afidi.',
    funFact: 'La biomassa complessiva di tutte le formiche sulla Terra (~20 quadrilioni di individui!) rivaleggia con quella di tutti gli uccelli e mammiferi selvatici messi insieme!',
  },
  {
    id: 'brachypelma',
    commonName: 'Migali Messicane (Brachypelma / Tliltocatl)',
    scientificName: 'Brachypelma hamorii / boehmei / Tliltocatl albopilosus',
    group: 'migali',
    keywords: ['brachypelma', 'hamorii', 'smithi', 'boehmei', 'tliltocatl', 'albopilosus', 'curly hair'],
    summary:
      'Le *Brachypelma* e *Tliltocatl* sono le iconiche migali terricole messicane del Nuovo Mondo: calme, longeve e splendidamente colorate.',
    lifespan: 'Le femmine vivono **15–25+ anni** (i maschi maturano in 3–5 anni e vivono circa 1 anno dopo l’ultima muta).',
    size: '**13–16 cm** di legspan.',
    diet: 'Blatte, grilli o tarme 1×/sett. nei giovani, ogni 10–14 giorni negli adulti.',
    habitat: 'Terricolo / Opportunista semi-arido (Messico).',
    behavior: 'Docili e visibili, ma *B. boehmei* calcia molto facilmente setole urticanti se disturbata.',
    care: {
      temp: '22°C – 26°C',
      humidity: '50% – 65% (substrato asciutto + ciotola d’acqua sempre piena)',
      terrarium: '30×30×30 cm con 10–12 cm di substrato compattabile',
      difficulty: 'Principiante',
    },
    venomOrSafety: 'Veleno molto blando (Nuovo Mondo), difesa basata su setole urticanti. Tutte le *Brachypelma/Tliltocatl* sono in **CITES Allegato B** (conservare sempre il documento di cessione!).',
    funFact: 'La *Tliltocatl albopilosus* è soprannominata *"Curly Hair"* per i suoi lunghi peli dorati arricciati che la fanno sembrare un morbido peluche!',
  },
  {
    id: 'gbb',
    commonName: 'Green Bottle Blue (GBB)',
    scientificName: 'Chromatopelma cyaneopubescens',
    group: 'migali',
    keywords: ['chromatopelma', 'cyaneopubescens', 'gbb', 'green bottle blue'],
    summary:
      'La *Chromatopelma cyaneopubescens* è una delle migali più spettacolari e tessitrici del Nuovo Mondo: zampe blu elettrico, carapace verde-blu e opistosoma arancio acceso.',
    lifespan: '**12–15 anni** per le femmine.',
    size: '**13–15 cm** di legspan.',
    diet: 'Molto vorace: insetti vivi proporzionati 1×/sett. da giovane, ogni 10 giorni da adulta.',
    habitat: 'Terricolo / Semi-arboreo arido (Penisola di Paraguaná, Venezuela).',
    behavior: 'Attiva, sempre visibile e costruttrice di enormi labirinti di seta bianca tra i rami.',
    care: {
      temp: '23°C – 27°C',
      humidity: '45% – 55% (substrato asciutto + ciotola d’acqua)',
      terrarium: '30×30×30 cm ricco di rami e punti di ancoraggio per la tela',
      difficulty: 'Principiante',
    },
    venomOrSafety: 'Nuovo Mondo (veleno blando, può calciare setole urticanti se stressata).',
    funFact: 'Cambia completamente look crescendo: da sling sfoggia un pattern "tigrato" nero, oro e arancio prima di sviluppare il blu metallico da adulta!',
  },
  {
    id: 'geniculata',
    commonName: 'Brazilian Giant Whiteknee',
    scientificName: 'Acanthoscurria geniculata',
    group: 'migali',
    keywords: ['geniculata', 'acanthoscurria', 'whiteknee'],
    summary:
      'Una delle migali terricole più imponenti e appariscenti del Sud America: livrea nero velluto con bande bianco neve sulle articolazioni e appetito leggendario.',
    lifespan: '**15–20 anni** nelle femmine.',
    size: '**18–21 cm** di legspan.',
    diet: 'Estremamente vorace (attacca persino il getto d’acqua!): usare sempre pinze lunghe.',
    habitat: 'Terricolo foresta amazzonica brasiliana.',
    behavior: 'Quasi sempre fuori dalla tana, crescita veloce e riflesso predatorio fulmineo.',
    care: {
      temp: '23°C – 27°C',
      humidity: '65% – 75%',
      terrarium: '40×30×30 cm con 10–12 cm di substrato',
      difficulty: 'Principiante',
    },
    venomOrSafety: 'Nuovo Mondo (veleno blando, setole urticanti piuttosto irritanti).',
    funFact: 'Il suo nome *geniculata* deriva dal latino *genu* ("ginocchio"), proprio in onore delle sue strisce bianche brillanti sulle articolazioni delle zampe!',
  },
  {
    id: 'versicolor',
    commonName: 'Antilles Pinktoe (Migali Arboricole)',
    scientificName: 'Caribena versicolor / Avicularia avicularia',
    group: 'migali',
    keywords: ['versicolor', 'caribena', 'avicularia', 'pinktoe'],
    summary:
      'Le *Caribena* e *Avicularia* sono splendide migali arboricole del Nuovo Mondo dai colori blu-fucsia-verde smeraldo e dai cuscinetti tarsali rosati.',
    lifespan: '**8–12 anni** nelle femmine.',
    size: '**12–15 cm** di legspan.',
    diet: 'Insetti arrampicatori o volanti (mosche, blatte *Phoetalia*, grilli) offerti vicino alla tela tubolare.',
    habitat: 'Arboricolo tropicale caraibico/sudamericano.',
    behavior: 'Calmissime; non calciano peli urticanti nell’aria (hanno setole di tipo II a contatto) e talvolta spruzzano feci difensive se spaventate!',
    care: {
      temp: '23°C – 26°C',
      humidity: '65% – 75% con **ventilazione incrociata obbligatoria** (mai aria stagnante!)',
      terrarium: 'Verticale 20×20×30 cm o 30×30×45 cm con cortecce verticali e ciotola alta',
      difficulty: 'Intermedio (sling sensibili all’aria stagnante)',
    },
    venomOrSafety: 'Nuovo Mondo, veleno blando e indole mite.',
    funFact: 'Gli sling di *Caribena versicolor* nascono di un blu cobalto elettrico irreale, per poi virare al rosso rubino, verde smeraldo e viola da adulti!',
  },
  {
    id: 'ceratogyrus',
    commonName: 'Rear-Horned Baboon',
    scientificName: 'Ceratogyrus darlingi',
    group: 'migali',
    keywords: ['ceratogyrus', 'darlingi', 'baboon'],
    summary:
      'Migale fossoria africana del Vecchio Mondo celebre per il caratteristico "corno" conico sul carapace (fovea).',
    lifespan: '**12–15 anni** nelle femmine.',
    size: '**12–14 cm** di legspan.',
    diet: 'Blatte e grilli ogni 7–14 giorni con pinze lunghe.',
    habitat: 'Fossorio / Savana africana (Vecchio Mondo).',
    behavior: 'Scava tane foderate di seta, rapidissima e difensiva se provocata.',
    care: {
      temp: '24°C – 28°C',
      humidity: '50% – 60%',
      terrarium: '25×25×25 cm con almeno 15 cm di substrato scavabile',
      difficulty: 'Esperto',
    },
    venomOrSafety: 'Specie del **Vecchio Mondo**: priva di setole urticanti ma con veleno clinicamente significativo e scatto fulmineo (solo allevatori esperti).',
    funFact: 'Il suo famoso "corno" sul dorso funge da punto d’inserzione interno extra per i potenti muscoli dello stomaco succhiatore!',
    exactVideoId: 'yt-ceratogyrus',
  },
  {
    id: 'old-world',
    commonName: 'Migali del Vecchio Mondo (OBT, Poecilotheria, Monocentropus)',
    scientificName: 'Pterinochilus murinus / Poecilotheria sp. / Monocentropus balfouri',
    group: 'migali',
    keywords: ['obt', 'pterinochilus', 'murinus', 'poecilotheria', 'balfouri', 'monocentropus', 'chilobrachys'],
    summary:
      'Le migali africane e asiatiche del Vecchio Mondo (*OBT*, *Poecilotheria*, *Monocentropus balfouri*) sono meraviglie evolutive velocissime e dal pattern spettacolare, riservate ad allevatori esperti.',
    lifespan: '**12–16 anni** nelle femmine.',
    size: '**13–20 cm** secondo il genere.',
    diet: 'Prede vive offerte rigorosamente con pinze lunghe (25–30 cm).',
    habitat: 'Fossorio, semiarido (*OBT*, *M. balfouri*) o arboricolo forestale (*Poecilotheria*).',
    behavior: 'Prive di setole urticanti, affidano la difesa a velocità fulminea, postura minacciosa e stridulazione. Eccezione straordinaria: *Monocentropus balfouri* può vivere in vere **colonie comunali** se cresciuta insieme dallo stesso cocoon!',
    venomOrSafety: 'Veleno potente e clinicamente rilevante (crampi muscolari intensi e prolungati): mai consigliate per iniziare.',
    funFact: 'Le madri di *Monocentropus balfouri* nutrono i propri piccoli per settimane rigurgitando cibo predigerito, una cura parentale rarissima tra le migali!',
    exactVideoId: 'yt-nw-ow',
  },
  {
    id: 'vedova-nera',
    commonName: 'Vedova Nera & Ragni Pericolosi (Legge 213/2003)',
    scientificName: 'Latrodectus tredecimguttatus / Loxosceles rufescens',
    group: 'migali',
    keywords: ['vedova nera', 'latrodectus', 'malmignatta', 'ragno violino', 'loxosceles', 'phoneutria', 'atrax'],
    summary:
      'In Italia esistono solo due gruppi di ragni di reale interesse medico: la **malmignatta** (*Latrodectus tredecimguttatus*, la vedova nera mediterranea) e il **ragno violino** (*Loxosceles rufescens*), entrambi schivi e mai aggressivi verso l’uomo se non schiacciati.',
    lifespan: '1–3 anni.',
    size: 'Piccoli: corpo di 7–15 mm (molto più piccoli delle comuni migali!).',
    diet: 'Insetti intrappolati nelle loro tele irregolari o cacciati di notte.',
    habitat: 'Muretti a secco e campagne (malmignatta); fessure riparate e scatoloni (ragno violino).',
    behavior: 'Timidi e notturni: il morso avviene quasi esclusivamente per difesa involontaria (es. indossando vestiti o guanti dove il ragno si era rifugiato).',
    venomOrSafety: 'In Italia la **Legge 213/2003** vieta la detenzione ai privati degli aracnidi gravemente pericolosi (*Latrodectus*, *Loxosceles*, *Phoneutria*, *Atrax*, *Sicarius*). In caso di sospetto morso con sintomi rivolgersi subito al Pronto Soccorso / Centro Antiveleni.',
    funFact: 'La tela della vedova nera ha una resistenza alla trazione paragonabile a quella dell’acciaio a parità di peso!',
  },
  {
    id: 'tardigrado',
    commonName: 'Tardigrado (Orso d’Acqua)',
    scientificName: 'Tardigrada',
    group: 'insetti',
    keywords: ['tardigrado', 'tardigradi', 'orso d acqua', 'orsetto d acqua'],
    summary:
      'I tardigradi sono microscopici invertebrati acquatici a 8 zampe celebri per la loro incredibile resistenza agli ambienti più estremi dell’universo.',
    lifespan: 'Pochi mesi in forma attiva — ma possono sopravvivere **decenni** in stato di criptobiosi!',
    size: 'Microscopici: **0,1 – 1,2 mm**.',
    diet: 'Succhiano fluidi cellulari da muschi, alghe e licheni (alcune specie predano rotiferi o altri tardigradi!).',
    habitat: 'Ovunque ci sia un velo d’acqua: muschi urbani, vette himalayane, fosse oceaniche e Antartide.',
    behavior: 'In condizioni avverse espellono quasi tutta l’acqua corporea trasformandosi in una minuscola botte secca (*tun*) entrando in **criptobiosi**.',
    funFact: 'In criptobiosi hanno resistito persino al vuoto e alle radiazioni cosmiche dello spazio aperto, a temperature vicine allo zero assoluto (-272°C) e a +150°C!',
  },
];

function normalize(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasAny(q: string, words: string[]): boolean {
  return words.some((rawWord) => {
    const isPrefix = rawWord.endsWith('*');
    const nw = normalize(isPrefix ? rawWord.slice(0, -1) : rawWord);
    if (!nw) return false;
    const escaped = nw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (nw.includes(' ')) {
      return new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`, 'i').test(q);
    }
    if (isPrefix) {
      return new RegExp(`(?:^|\\s)${escaped}`, 'i').test(q);
    }
    // Short tokens (<= 4 chars like "het", "lag", "mom", "uvb") require STRICT whole-word boundaries
    // so "het" NEVER collides with "heteropoda" or "heterometrus" and "lag" NEVER collides with "lago".
    if (nw.length <= 4) {
      return new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`, 'i').test(q);
    }
    // Longer tokens allow standard Italian plural/inflection endings ONLY at word boundary
    return new RegExp(`(?:^|\\s)${escaped}(?:a|e|i|o|s)?(?:$|\\s)`, 'i').test(q);
  });
}

/* ==================== INTENT A: PURE SCIENTIFIC TAXONOMY ==================== */

interface TaxonomyEntry {
  id: string;
  genera: string[];
  answer: string;
  followUps: string[];
}

const TAXONOMY_ENTRIES: TaxonomyEntry[] = [
  {
    id: 'heteropoda',
    genera: ['heteropoda', 'sparassidae', 'huntsman', 'ragno cacciatore', 'ragni cacciatori'],
    answer:
      'I ragni del genere *Heteropoda* appartengono alla famiglia degli **Sparassidae** (noti anche come *huntsman spiders* o ragni cacciatori). Sono cacciatori notturni erranti molto veloci, non costruiscono tele predatorie e — nonostante l’apertura delle zampe impressionante in specie come *Heteropoda venatoria* o *Heteropoda davidbowie* — sono innocui per l’uomo. Ti incuriosisce qualche specie in particolare?',
    followUps: ['Come si alleva una Heteropoda?', 'Quali ragni avete in catalogo?'],
  },
  {
    id: 'salticidae',
    genera: ['phidippus', 'salticus', 'hyllus', 'menemerus', 'maratus', 'salticidae'],
    answer:
      'Appartengono alla famiglia dei **Salticidae** (ragni saltatori — la mia stessa famiglia, tra l’altro). È la famiglia più numerosa dell’ordine *Araneae* (oltre 6.000 specie), caratterizzata da visione binoculare frontale eccezionale, caccia diurna attiva e zero tele predatorie.',
    followUps: ['Come si tiene un Phidippus regius?', 'Avete ragni saltatori disponibili?'],
  },
  {
    id: 'theraphosidae',
    genera: [
      'grammostola', 'brachypelma', 'tliltocatl', 'lasiodora', 'caribena', 'avicularia',
      'poecilotheria', 'pterinochilus', 'monocentropus', 'ceratogyrus', 'chromatopelma',
      'acanthoscurria', 'theraphosa', 'harpactira', 'cyriopagopus', 'pamphobeteus', 'theraphosidae',
    ],
    answer:
      'Appartengono alla famiglia dei **Theraphosidae** (le vere migali o tarantole, sottordine *Mygalomorphae*). A differenza dei ragni araneomorfi hanno cheliceri paralleli che colpiscono dall’alto verso il basso, due paia di polmoni a libro e una longevità molto elevata (spesso 15–25+ anni nelle femmine di generi come *Grammostola* e *Brachypelma*).',
    followUps: ['Differenza migali Nuovo vs Vecchio Mondo', 'Quali migali avete per iniziare?'],
  },
  {
    id: 'latrodectus',
    genera: ['latrodectus', 'theridiidae', 'steatoda'],
    answer:
      'Il genere *Latrodectus* (vedove nere e malmignatta mediterranea) appartiene alla famiglia dei **Theridiidae** (ordine *Araneae*, sottordine *Araneomorphae*). In Italia la detenzione ai privati di *Latrodectus* è vietata dalla **Legge 213/2003** per la rilevanza clinica del veleno neurotossico.',
    followUps: ['Cosa prevede la Legge 213/2003?'],
  },
  {
    id: 'loxosceles',
    genera: ['loxosceles', 'sicarius', 'sicariidae'],
    answer:
      'I generi *Loxosceles* (tra cui il ragno violino *Loxosceles rufescens*) e *Sicarius* appartengono alla famiglia dei **Sicariidae** (sottordine *Araneomorphae*). Sono ragni aplogini a sei occhi, schivi e notturni, vietati alla detenzione privata in Italia ai sensi della **Legge 213/2003**.',
    followUps: ['Cosa prevede la Legge 213/2003?'],
  },
  {
    id: 'phoneutria',
    genera: ['phoneutria', 'ctenidae'],
    answer:
      'Il genere *Phoneutria* (ragni erranti sudamericani) appartiene alla famiglia degli **Ctenidae**. È noto per il veleno neurotossico clinicamente rilevante ed è strettamente vietato ai privati in Italia dalla **Legge 213/2003**.',
    followUps: ['Cosa prevede la Legge 213/2003?'],
  },
  {
    id: 'lycosidae',
    genera: ['lycosa', 'hogna', 'pardosa', 'lycosidae', 'ragno lupo', 'tarantola pugliese'],
    answer:
      'Generi come *Lycosa* (inclusa la vera tarantola pugliese *Lycosa tarantula*) e *Hogna* appartengono alla famiglia dei **Lycosidae** (ragni lupo). Sono cacciatori erranti araneomorfi dotati di ottima vista notturna; le femmine trasportano l’ovisacco attaccato alle filiere e poi i piccoli sul dorso.',
    followUps: ['Differenza tra ragno lupo e migale?'],
  },
  {
    id: 'araneidae',
    genera: ['araneus', 'argiope', 'nephila', 'trichonephila', 'araneidae'],
    answer:
      'Appartengono alla famiglia degli **Araneidae**, i classici ragni tessitori di tele orbicolari geometriche (*orb-weavers*). Sono completamente innocui per l’uomo e svolgono un ruolo ecologico fondamentale nel controllo degli insetti volanti.',
    followUps: ['Quali ragni avete in catalogo?'],
  },
  {
    id: 'scorpionidae',
    genera: ['heterometrus', 'pandinus', 'scorpionidae'],
    answer:
      'I generi *Heterometrus* (scorpioni forestali asiatici) e *Pandinus* (scorpione imperatore africano) appartengono alla famiglia degli **Scorpionidae** (ordine *Scorpiones*). Si riconoscono per i pedipalpi (chele) massicci e il metasoma sottile, associati a un veleno blando per l’uomo.',
    followUps: ['Come si alleva un Heterometrus?', 'Perché gli scorpioni brillano sotto UV?'],
  },
  {
    id: 'buthidae',
    genera: ['androctonus', 'leiurus', 'buthus', 'hottentotta', 'tityus', 'centruroides', 'buthidae'],
    answer:
      'Appartengono alla famiglia dei **Buthidae**, che include la quasi totalità degli scorpioni con veleno di interesse medico (chele sottili e coda/telson robusti). Le specie pericolose di questa famiglia sono vietate ai privati in Italia dalla **Legge 213/2003**.',
    followUps: ['Come si alleva uno scorpione forestale?'],
  },
  {
    id: 'amblypygi',
    genera: ['charinus', 'damon', 'phrynus', 'phrynichidae', 'charinidae'],
    answer:
      'Fanno parte dell’ordine degli **Amblypygi** (aracnidi privi di veleno e ghiandole della seta): in particolare *Charinus* appartiene alla famiglia dei **Charinidae**, mentre *Damon* appartiene ai **Phrynichidae**. Usano il primo paio di zampe lunghissimo e antenniforme come organo sensoriale.',
    followUps: ['Come si allevano gli amblipigi?'],
  },
  {
    id: 'eublepharidae',
    genera: ['eublepharis', 'hemitheconyx', 'coleonyx', 'eublepharidae'],
    answer:
      'Il genere *Eublepharis* (geco leopardino) appartiene alla famiglia degli **Eublepharidae** (infraordine *Gekkota*). A differenza di altri gechi, gli eublefaridi possiedono palpebre mobili vere e proprie e mancano delle lamelle adesive subdigitali per arrampicarsi sul vetro liscio.',
    followUps: ['Avete gechi leopardini in catalogo?', 'Come si tiene il geco leopardino?'],
  },
  {
    id: 'diplodactylidae',
    genera: ['rhacodactylus', 'correlophus', 'mniarogekko', 'eurydactylodes', 'diplodactylidae'],
    answer:
      'I gechi neocaledoniani come *Rhacodactylus* (gargoyle), *Correlophus* (crestato) e *Mniarogekko* (chahoua) appartengono alla famiglia dei **Diplodactylidae** (infraordine *Gekkota*), originaria dell’Oceania e della Nuova Caledonia.',
    followUps: ['Avete gechi neocaledoniani disponibili?'],
  },
  {
    id: 'gekkonidae',
    genera: ['lepidodactylus', 'phelsuma', 'gekko', 'hemidactylus', 'uroplatus', 'gekkonidae'],
    answer:
      'Generi come *Lepidodactylus* (geco lutto), *Gekko* (tokay), *Phelsuma* (gechi diurni) e *Uroplatus* appartengono alla famiglia dei **Gekkonidae**, la più ampia dell’infraordine *Gekkota*, provvista di lamelle adesive sulle dita e squama oculare trasparente fissa.',
    followUps: ['Avete Lepidodactylus lugubris disponibili?'],
  },
  {
    id: 'agamidae',
    genera: ['pogona', 'chlamydosaurus', 'uromastyx', 'agamidae'],
    answer:
      'Il genere *Pogona* (drago barbuto) appartiene alla famiglia degli **Agamidae** (ordine *Squamata*). Sono sauri diurni, terrestri o semi-arboricoli del Vecchio Mondo e dell’Australia, con dentatura acrodonte e marcati comportamenti comunicativi visivi.',
    followUps: ['Come si tiene una Pogona vitticeps?'],
  },
  {
    id: 'chamaeleonidae',
    genera: ['chamaeleo', 'furcifer', 'trioceros', 'brookesia', 'chamaeleonidae'],
    answer:
      'Generi come *Chamaeleo* e *Furcifer* appartengono alla famiglia dei **Chamaeleonidae** (ordine *Squamata*, sottordine *Iguania*), caratterizzati da zampe zigodattili, coda prensile, occhi a torretta indipendenti e lingua balistica.',
    followUps: ['Come si gestisce un camaleonte?'],
  },
  {
    id: 'pythonidae',
    genera: ['python', 'morelia', 'antaresia', 'malayopython', 'pythonidae'],
    answer:
      'Appartengono alla famiglia dei **Pythonidae** (serpenti costrittori ovipari del Vecchio Mondo e dell’Australia). A differenza dei *Boidae* (che sono ovovivipari), i pitoni depongono uova e spesso le incubano attivamente avvolgendosi attorno alla covata.',
    followUps: ['Come si tiene un pitone reale?'],
  },
  {
    id: 'boidae',
    genera: ['boa', 'corallus', 'epicrates', 'eunectes', 'boidae'],
    answer:
      'Appartengono alla famiglia dei **Boidae** (serpenti costrittori prevalentemente americani e malgasci). Sono ovovivipari — danno alla luce piccoli già formati — e non depongono uova come i pitoni (*Pythonidae*).',
    followUps: ['Differenza tra pitoni e boa?'],
  },
  {
    id: 'colubridae',
    genera: ['pantherophis', 'lampropeltis', 'heterodon', 'elaphe', 'colubridae'],
    answer:
      'Generi come *Pantherophis* (serpente del grano), *Lampropeltis* e *Heterodon* appartengono alla famiglia dei **Colubridae**, la più vasta famiglia di serpenti al mondo.',
    followUps: ['Come si tiene un serpente del grano?'],
  },
  {
    id: 'ambystomatidae',
    genera: ['ambystoma', 'ambystomatidae'],
    answer:
      'Il genere *Ambystoma* (che include l’axolotl *Ambystoma mexicanum* e la salamandra tigre) appartiene alla famiglia degli **Ambystomatidae** (ordine *Urodela* / *Caudata*, anfibi nordamericani).',
    followUps: ['Come si tiene un axolotl?'],
  },
  {
    id: 'dendrobatidae',
    genera: ['dendrobates', 'phyllobates', 'ranitomeya', 'epipedobates', 'dendrobatidae'],
    answer:
      'Le rane freccia appartengono alla famiglia dei **Dendrobatidae** (ordine *Anura*, Centro e Sud America). In cattività sono del tutto prive di tossine cutanee perché non assumono gli alcaloidi dagli artropodi selvatici della loro dieta naturale.',
    followUps: ['Come si allevano le Dendrobates?'],
  },
  {
    id: 'spirostreptidae',
    genera: ['spirostreptus', 'archispirostreptus', 'telodeinopus', 'spirostreptidae'],
    answer:
      'I grandi millepiedi africani come *Spirostreptus* e *Archispirostreptus* appartengono alla famiglia degli **Spirostreptidae** (ordine *Spirostreptida*, classe *Diplopoda*). Sono detritivori pacifici che si nutrono di legno degradato, humus e foglie secche.',
    followUps: ['Avete millepiedi disponibili?'],
  },
  {
    id: 'oniscidea',
    genera: ['cubaris', 'armadillidium', 'porcellio', 'porcellionides', 'oniscidea'],
    answer:
      'Gli isopodi terrestri appartengono al sottordine **Oniscidea** (crostacei terrestri!): nello specifico *Armadillidium* è negli **Armadillidiidae**, *Porcellio* nei **Porcellionidae** e *Cubaris* negli **Armadillidae**.',
    followUps: ['Quali isopodi avete in catalogo?'],
  },
  {
    id: 'poeciliidae',
    genera: ['poecilia', 'poecilid*', 'poeciliidae', 'guppy', 'endler', 'xiphophorus', 'platy', 'molly', 'portaspada'],
    answer:
      'Guppy (*Poecilia reticulata*), Endler (*Poecilia wingei*), Molly e Platy (*Xiphophorus*) appartengono alla famiglia dei **Poeciliidae** (ordine *Cyprinodontiformes*). Sono pesci d’acqua dolce ovovivipari — partoriscono avannotti già formati e autonomi — molto apprezzati in acquariofilia per le linee di selezione cromatica.',
    followUps: ['Avete Poecilidi disponibili in catalogo?'],
  },
];

function resolveTaxonomyQuery(q: string): BotReply | null {
  const isTaxQuestion = hasAny(q, [
    'famiglia', 'ordine', 'tassonom*', 'classificazion*', 'appartengono', 'appartiene',
    'sottordine', 'infraordine', 'che famiglia', 'che ordine', 'a quale famiglia', 'del genere',
  ]);
  // Pure scientific genus lookup even if phrased as "cosa sono i ragni Heteropoda?"
  const isPureHeteropoda = hasAny(q, ['heteropoda', 'sparassidae']);
  if (!isTaxQuestion && !isPureHeteropoda) return null;

  for (const entry of TAXONOMY_ENTRIES) {
    if (hasAny(q, entry.genera)) {
      return {
        text: entry.answer,
        detectedTopic: `tax:${entry.id}`,
        quickFollowUps: entry.followUps,
        poweredBy: 'local',
      };
    }
  }
  return null;
}

/* ==================== INTENT B: DYNAMIC CATALOG CONSULTATION ==================== */

interface DynamicCatalogQuery {
  targetCategory: MacroCategoryId | SubcategoryId | null;
  beginnerFriendly: boolean;
  affordable: boolean;
  maxPrice: number | null;
}

function parseCatalogConsultationIntent(q: string): DynamicCatalogQuery | null {
  const hasShopIntent = hasAny(q, [
    'avete', 'disponibili', 'disponibile', 'in catalogo', 'in vendita', 'vendete', 'catalogo',
    'prezzi', 'prezzo', 'accessibil*', 'economic*', 'budget', 'quanto costa', 'quanto costano',
    'fascia di prezzo', 'entry level', 'meno costoso', 'meno costosi', 'spesa bassa', 'che consigli',
    'consigliami', 'vorrei comprare', 'vorrei prendere', 'vorrei iniziare', 'cerco', 'neofit*',
    'principiant*', 'iniziare', 'primo geco', 'prima migale', 'primo rettile', 'prima specie',
    'semplice per iniziare', 'mai avuto', 'starter kit',
  ]);
  if (!hasShopIntent) return null;

  // Never intercept shipping, fairs, or general ordering questions
  if (hasAny(q, ['spedizion*', 'corriere', 'fiera', 'fiere', 'ritiro', 'caparra', 'rateizz*', 'come funziona il sito', 'come ordinare'])) {
    return null;
  }

  let targetCategory: MacroCategoryId | SubcategoryId | null = null;
  if (hasAny(q, ['ciliatus', 'crestato', 'geco crestato'])) {
    targetCategory = 'ciliatus';
  } else if (hasAny(q, ['chahoua', 'mniarogekko'])) {
    targetCategory = 'chahoua';
  } else if (hasAny(q, ['leopardino', 'leopardini', 'eublepharis', 'black night'])) {
    targetCategory = 'leopardini';
  } else if (hasAny(q, ['lugubris', 'geco lutto', 'lepidodactylus'])) {
    targetCategory = 'lugubris';
  } else if (hasAny(q, ['geco', 'gechi', 'rettile', 'rettili', 'auriculatus', 'gargoyle'])) {
    targetCategory = 'rettili';
  } else if (hasAny(q, ['starter kit', 'kit migale', 'kit tarantola', 'kit phidippus', 'kit scorpione'])) {
    targetCategory = 'starter-kit';
  } else if (hasAny(q, ['migale', 'migali', 'tarantola', 'tarantole'])) {
    targetCategory = 'migali';
  } else if (hasAny(q, ['true spider', 'true spiders', 'phidippus', 'saltatore', 'saltatori'])) {
    targetCategory = 'true-spiders';
  } else if (hasAny(q, ['scorpione', 'scorpioni', 'heterometrus'])) {
    targetCategory = 'scorpioni';
  } else if (hasAny(q, ['amblipigio', 'amblipigi', 'amblypygi', 'charinus'])) {
    targetCategory = 'amblypygi';
  } else if (hasAny(q, ['ragno', 'ragni', 'aracnid*'])) {
    targetCategory = 'aracnidi';
  } else if (hasAny(q, ['isopode', 'isopodi', 'cubaris', 'armadillidium', 'porcellio'])) {
    targetCategory = 'isopodi';
  } else if (hasAny(q, ['millepiedi', 'spirostreptus'])) {
    targetCategory = 'millepiedi';
  } else if (hasAny(q, ['blatta', 'blatte', 'phoetalia', 'gyna', 'dubia'])) {
    targetCategory = 'blatte-ornamentali';
  } else if (hasAny(q, ['artropod*'])) {
    targetCategory = 'artropodi';
  } else if (hasAny(q, ['poecilid*', 'guppy', 'endler', 'platy', 'molly', 'portaspada'])) {
    targetCategory = 'poecilidi';
  } else if (hasAny(q, ['neocaridin*', 'caridin*', 'gamberett*'])) {
    targetCategory = 'neocaridine';
  } else if (hasAny(q, ['acquatic*', 'pesce', 'pesci'])) {
    targetCategory = 'acquatici';
  } else if (hasAny(q, ['pianta', 'piante', 'bromelia', 'bromelie', 'pothos', 'fittonia', 'ficus', 'muschio', 'sfagno'])) {
    targetCategory = 'piante';
  } else if (hasAny(q, ['seppia', 'foglie', 'quercia', 'integrator*'])) {
    targetCategory = 'integratori';
  } else if (hasAny(q, ['substrato', 'substrati', 'sfondo', 'incubazione', 'attrezzatura', 'terraristic*'])) {
    targetCategory = 'terraristica';
  }

  const beginnerFriendly = hasAny(q, [
    'neofit*', 'principiant*', 'iniziare', 'primo geco', 'prima migale', 'primo rettile',
    'prima specie', 'semplice per iniziare', 'facile', 'facili', 'mai avuto', 'prime armi',
  ]);
  const affordable = hasAny(q, [
    'accessibil*', 'economic*', 'budget', 'meno costoso', 'meno costosi', 'prezzo basso',
    'prezzi bassi', 'entry level', 'spendere poco', 'poco costoso', 'conviene',
  ]);

  let maxPrice: number | null = null;
  const maxMatch =
    q.match(/(?:sotto\s+i?|entro\s+i?|meno\s+di|massimo|max|budget(?:\s+di)?)\s*(?:eur|euro)?\s*(\d+)/i) ||
    q.match(/(\d+)\s*(?:euro|eur)\b/i);
  if (maxMatch) {
    const parsed = Number(maxMatch[1]);
    if (Number.isFinite(parsed) && parsed > 0) maxPrice = parsed;
  }

  if (!targetCategory && !beginnerFriendly && !affordable && maxPrice === null) return null;

  return { targetCategory, beginnerFriendly, affordable, maxPrice };
}

function formatEur(price: number): string {
  return `€${Number.isInteger(price) ? price : price.toFixed(2).replace('.', ',')}`;
}

function matchesProductScope(p: Product, scope: MacroCategoryId | SubcategoryId | null): boolean {
  if (!scope) return true;
  return p.category === scope || getProductMacroId(p) === scope;
}

function buildCatalogConsultationReply(
  intent: DynamicCatalogQuery,
  content: SiteContent,
): BotReply | null {
  const available = content.products.filter((p) => p.status !== 'incoming');

  let pool = available.filter((p) => matchesProductScope(p, intent.targetCategory));
  if (intent.beginnerFriendly) {
    const beginners = pool.filter((p) => p.care?.difficulty === 'Principiante' || getProductMacroId(p) === 'starter-kit');
    if (beginners.length > 0) pool = beginners;
  }

  const sortedByPrice = [...pool].sort((a, b) => a.price - b.price);

  if (intent.maxPrice !== null) {
    const withinBudget = sortedByPrice.filter((p) => p.price <= intent.maxPrice!);
    if (withinBudget.length === 0) {
      const cheapest = sortedByPrice[0];
      if (!cheapest) {
        return {
          text: `Al momento non ho articoli disponibili in quella categoria sotto ${formatEur(intent.maxPrice)}. Dimmi pure se vuoi valutare una categoria diversa o una fascia di prezzo leggermente più ampia.`,
          quickFollowUps: ['Cerco qualcosa di semplice per iniziare', 'Quali specie avete disponibili?'],
          poweredBy: 'local',
        };
      }
      return {
        text: `Sotto **${formatEur(intent.maxPrice)}** al momento non abbiamo disponibilità in questa categoria: l’opzione più accessibile ora in catalogo è **${cheapest.name}** (*${cheapest.scientificName}*) a **${formatEur(cheapest.price)}**. Vuoi dettagli sui parametri o preferisci dare un’occhiata a un’altra categoria?`,
        matchedProducts: [cheapest],
        detectedTopic: `prods:${cheapest.id}`,
        quickFollowUps: [`Come si tiene ${cheapest.name.split('—')[0].trim()}?`, 'Come funziona spedizione o ritiro?'],
        poweredBy: 'local',
      };
    }
    pool = withinBudget;
  } else {
    pool = sortedByPrice;
  }

  if (pool.length === 0) {
    if (intent.targetCategory) {
      const subLabel = content.categories.find((c) => c.id === intent.targetCategory)?.label;
      const macroLabel = content.macroCategories.find((m) => m.id === intent.targetCategory)?.label;
      const catLabel = subLabel || macroLabel || intent.targetCategory;
      return {
        text: `La categoria **${catLabel}** è attiva sul sito, ma al momento non ci sono ancora articoli caricati disponibili. Tieni d’occhio il catalogo per i prossimi arrivi oppure scrivi su WhatsApp (+39 388 998 6430) per sapere cosa è in preparazione.`,
        quickFollowUps: ['Quali specie avete disponibili adesso?', 'Come funzionano le spedizioni?'],
        poweredBy: 'local',
      };
    }
    return null;
  }

  if (
    intent.targetCategory === 'rettili' ||
    intent.targetCategory === 'ciliatus' ||
    intent.targetCategory === 'chahoua' ||
    intent.targetCategory === 'leopardini' ||
    intent.targetCategory === 'lugubris'
  ) {
    const picks = pool.slice(0, 2);
    const first = picks[0];
    const second = picks[1];
    const firstIsEntry = first.price <= 100;
    const secondIsCollector = Boolean(second && second.price >= 250);

    const lines: string[] = [];
    if (intent.beginnerFriendly && (intent.affordable || intent.maxPrice !== null)) {
      lines.push(
        firstIsEntry
          ? `Sì: se cerchi un geco adatto a chi inizia senza spendere cifre da collezione, l’opzione più accessibile disponibile ora è:`
          : `Per iniziare con i gechi in catalogo al momento abbiamo esemplari di linea selezionata (fascia collezione):`,
      );
    } else if (intent.beginnerFriendly) {
      lines.push(`Per partire bene con i gechi, ecco le opzioni per principianti attualmente disponibili ordinate dal prezzo più accessibile:`);
    } else {
      lines.push(`Ecco i gechi attualmente disponibili in catalogo nella fascia richiesta:`);
    }

    lines.push(
      `• **${first.name}** (*${first.scientificName}*) — **${formatEur(first.price)}**: livello *${first.care?.difficulty || 'Principiante'}*, ${first.care?.habitat || 'terrario piantumato'}, ${first.care?.temp || '22–26°C'}${first.care?.adultSize ? `, taglia ${first.care.adultSize}` : ''}. ${first.id.includes('lugubris') ? 'Geco lutto partenogenetico, compatto e robusto: perfetto per un piccolo terrario bioattivo senza spese eccessive.' : 'Gestione lineare e parametri facili da stabilizzare.'}`,
    );

    if (second) {
      const tierNote = secondIsCollector
        ? ` — facile da gestire come specie, ma già in **fascia morph da collezione**`
        : '';
      lines.push(
        `• **${second.name}** (*${second.scientificName}*) — **${formatEur(second.price)}**: livello *${second.care?.difficulty || 'Principiante'}*${tierNote} (${second.care?.temp || 'parametri standard'}, ${second.care?.habitat || 'terrario dedicato'}).`,
      );
    }

    lines.push(
      `Nota pratica: i gechi sono vertebrati, quindi **solo ritiro a mano** in fiera o in sede a Rimini (mai spediti). Ti interessa approfondire come si tiene il primo?`,
    );

    return {
      text: lines.join('\n\n'),
      matchedProducts: picks,
      detectedTopic: `prods:${picks.map((p) => p.id).join(',')}`,
      quickFollowUps: [
        'E come si tiene il primo che mi hai consigliato?',
        'Quali fiere fate nel 2026?',
      ],
      poweredBy: 'local',
    };
  }

  // Case 2: Generic beginner without category (Signature subtle jumping-spider pun!)
  if (!intent.targetCategory && intent.beginnerFriendly) {
    const cheapestSpider = available
      .filter((p) => (p.category === 'migali' || getProductMacroId(p) === 'starter-kit') && (p.care?.difficulty === 'Principiante' || getProductMacroId(p) === 'starter-kit'))
      .sort((a, b) => a.price - b.price)[0];
    const cheapestGecko = available
      .filter((p) => getProductMacroId(p) === 'rettili' && p.care?.difficulty === 'Principiante')
      .sort((a, b) => a.price - b.price)[0];
    const picks = [cheapestSpider, cheapestGecko].filter((x): x is Product => Boolean(x));

    const bullets = picks
      .map(
        (p) =>
          `• **${p.name}** (*${p.scientificName}*) — **${formatEur(p.price)}**: ${p.care?.habitat || p.categoryLabel}, ${p.care?.temp || 'temperatura ambiente'} (${p.isVertebrate ? 'ritiro a mano' : 'spedibile 24/48h'}).`,
      )
      .join('\n');

    return {
      text: `Ottima scelta partire per gradi. Per fare il primo passo (o il primo salto, visto il mio settore) senza complicarti la vita, ecco le opzioni più accessibili per iniziare:\n\n${bullets}\n\nStai puntando più a un rettile, un aracnide o un set bioattivo con isopodi?`,
      matchedProducts: picks.length > 0 ? picks : undefined,
      detectedTopic: picks.length > 0 ? `prods:${picks.map((p) => p.id).join(',')}` : 'neofiti_generale',
      quickFollowUps: [
        'E come si tiene il primo che mi hai consigliato?',
        'Avete gechi a prezzi accessibili per neofiti?',
        'Quanto costa la spedizione?',
      ],
      poweredBy: 'local',
    };
  }

  // Case 3: Aracnidi / Artropodi / Starter Kit / Terraristica dynamic filtered picks
  const picks = pool.slice(0, 3);
  const bullets = picks
    .map(
      (p) =>
        `• **${p.name}**${p.scientificName ? ` (*${p.scientificName}*)` : ''} — **${formatEur(p.price)}**${
          p.care ? `: ${p.care.difficulty}, ${p.care.temp}, ${p.care.habitat}` : ''
        }`,
    )
    .join('\n');

  const intro =
    (intent.targetCategory === 'migali' || intent.targetCategory === 'aracnidi') && intent.beginnerFriendly
      ? `Per iniziare con gli aracnidi senza sorprese, ecco le opzioni più accessibili e lineari attualmente disponibili:`
      : `Ecco le opzioni più pertinenti attualmente disponibili in catalogo (ordinate dal prezzo più accessibile):`;

  return {
    text: `${intro}\n\n${bullets}\n\nTutti gli artropodi e i substrati sono **spedibili in 24/48h** con box termico (Lunedì/Martedì). Vuoi dettagli su come tenere il primo?`,
    matchedProducts: picks.slice(0, 2),
    detectedTopic: `prods:${picks.map((p) => p.id).join(',')}`,
    quickFollowUps: [
      'E come si tiene il primo che mi hai consigliato?',
      'Quanto costa la spedizione?',
    ],
    poweredBy: 'local',
  };
}

/**
 * STRICT YouTube matcher:
 * - Never repeats a video already shown in `shownVideoIds`
 * - Only returns a video when there is a STRONG specific topical match (or user explicitly asks for a video/guide)
 * - Max 1 video so Araki feels conversational, never spammy!
 */
function findStrictMatchingVideo(
  q: string,
  videos: ChatbotYoutubeVideo[],
  shownVideoIds: Set<string>,
  explicitVideoRequest: boolean,
): ChatbotYoutubeVideo[] {
  const minScore = explicitVideoRequest ? 2 : 5;
  const scored = videos
    .filter((v) => !shownVideoIds.has(v.id))
    .map((v) => {
      let score = 0;
      for (const kw of v.keywords) {
        const nkw = normalize(kw);
        if (!nkw || nkw.length < 4) continue;
        // Avoid overly generic single words triggering video spam
        if (['geco', 'gechi', 'migale', 'migali', 'rettile', 'rettili', 'terrario', 'animali', 'ragno'].includes(nkw)) {
          if (explicitVideoRequest && q.includes(nkw)) score += 1;
          continue;
        }
        if (q.includes(nkw)) {
          score += nkw.includes(' ') ? 5 : 3;
        }
      }
      const nTitle = normalize(v.title);
      for (const token of q.split(' ')) {
        if (token.length >= 6 && nTitle.includes(token)) {
          score += 2;
        }
      }
      return { video: v, score };
    })
    .filter((item) => item.score >= minScore)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 1).map((s) => s.video);
}

function pickUnshownVideo(ids: string[], allVideos: ChatbotYoutubeVideo[], shownVideoIds: Set<string>): ChatbotYoutubeVideo[] | undefined {
  for (const id of ids) {
    if (shownVideoIds.has(id)) continue;
    const found = allVideos.find((v) => v.id === id);
    if (found) return [found];
  }
  return undefined;
}

function findMatchingCatalogProducts(q: string, products: Product[]): Product[] {
  const tokens = q.split(' ').filter((t) => t.length >= 4);
  if (tokens.length === 0) return [];

  const stopWords = new Set([
    'maschio', 'femmina', 'baby', 'esemplari', 'substrato', 'professionale', 'naturale', 'naturali',
    'completo', 'starter', 'come', 'quale', 'quali', 'quanto', 'quando', 'dove', 'cosa', 'posso',
    'devo', 'serve', 'mangia', 'tiene', 'alleva', 'vive', 'grande', 'perche', 'sono', 'degli',
  ]);

  const scored = products
    .map((p) => {
      const nameN = normalize(p.name);
      const sciN = normalize(p.scientificName);
      let score = 0;

      for (const sp of sciN.split(' ').filter((x) => x.length >= 4)) {
        if (q.includes(sp)) score += 6;
      }
      for (const np of nameN.split(' ').filter((x) => x.length >= 4 && !stopWords.has(x))) {
        if (q.includes(np)) score += 5;
      }
      if (q.includes('leopardin') && sciN.includes('eublepharis')) score += 6;
      if (q.includes('lutto') && sciN.includes('lugubris')) score += 6;
      if (q.includes('gargoyle') && sciN.includes('auriculatus')) score += 6;
      if (q.includes('chaco') && sciN.includes('pulchripes')) score += 6;
      if (q.includes('salmon pink') && sciN.includes('parahybana')) score += 6;
      if (q.includes('zebra') && sciN.includes('maculatum')) score += 6;
      if (q.includes('millepied') && sciN.includes('spirostreptus')) score += 6;
      if (q.includes('sfondo') && p.id.includes('sfondo')) score += 6;
      if (q.includes('incubazion') && p.id.includes('incubazione')) score += 6;
      if (q.includes('seppia') && p.id.includes('seppia')) score += 6;
      if (q.includes('quercia') && p.id.includes('quercia')) score += 6;

      return { product: p, score };
    })
    .filter((x) => x.score >= 5)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 2).map((x) => x.product);
}

function findMatchingAnimals(q: string): AnimalProfile[] {
  const hits: AnimalProfile[] = [];
  for (const sp of ANIMAL_ENCYCLOPEDIA) {
    if (hasAny(q, sp.keywords)) {
      hits.push(sp);
    }
  }
  return hits;
}

function isAnimalOrSiteRelated(q: string): boolean {
  return hasAny(q, [
    'animale', 'animali', 'specie', 'fauna', 'zoolog*', 'biolog*', 'tassonom*', 'famiglia', 'genere',
    'natural*', 'evoluzion*', 'ecosistem*', 'predator*', 'preda', 'mammifer*', 'uccell*', 'pesce', 'pesci',
    'poecilid*', 'poeciliidae', 'guppy', 'endler', 'platy', 'molly', 'portaspada',
    'rettil*', 'anfib*', 'insett*', 'aracnid*', 'artropod*', 'invertebrat*', 'vertebrat*', 'mollusch*',
    'crostace*', 'cetace*', 'felin*', 'canid*', 'roditor*',
    'migal*', 'tarantol*', 'ragno', 'ragni', 'heteropoda', 'sparassidae', 'salticidae', 'theraphosidae',
    'geco', 'gechi', 'serpent*', 'piton*', 'boa', 'pogona', 'drago',
    'camaleont*', 'tartarug*', 'testuggin*', 'axolotl', 'rana', 'rane', 'raganell*', 'rospo', 'salamandr*',
    'iguana', 'varano', 'coccodrill*', 'alligator*', 'lucertol*', 'scorpione', 'scorpioni', 'amblipig*',
    'isopod*', 'millepied*', 'centopied*', 'blatta', 'blatte', 'grillo', 'grilli', 'mantide', 'fasmide',
    'formic*', 'ape', 'api', 'vespa', 'farfall*', 'scarabe*', 'coleotter*', 'tardigrad*',
    'cane', 'cani', 'gatto', 'gatti', 'coniglio', 'criceto', 'furetto', 'riccio', 'lupo', 'volpe',
    'orso', 'leone', 'tigre', 'elefante', 'giraffa', 'scimmia', 'pipistrello', 'capibara', 'cavallo',
    'pappagallo', 'gufo', 'civetta', 'falco', 'aquila', 'pinguino', 'corvo', 'polpo', 'squalo', 'delfino',
    'orca', 'balena', 'betta', 'corallo', 'medusa', 'stella marina',
    'terrario', 'terrari', 'teca', 'acquario', 'bioattiv*', 'substrat*', 'sfondo', 'sughero', 'foglie',
    'quercia', 'muschio', 'piant*', 'collembol*', 'muffa', 'acari', 'stabulazion*', 'allevament*',
    'temperatura', 'umidita', 'uvb', 'termostato', 'muta', 'premuta', 'esuvia', 'sessaggio', 'digiuno',
    'calcio', 'cgd', 'cricket cream', 'veleno', 'velenoso', 'mimetismo', 'ectoterm*', 'sangue freddo',
    'letargo', 'bruma', 'metamorfosi', 'partenogenesi', 'ecolocalizz*', 'cites', 'legge 213', 'quarantena',
    'rehouse', 'convivenza', 'spedizion*', 'corriere', 'lag', 'fiera', 'fiere', 'verona', 'ritiro',
    'rimini', 'caparra', 'rate', 'rateizz*', 'ordine', 'carrello', 'checkout', 'account', 'preferiti', 'catalogo',
    'castro', 'alessandro', 'youtube', 'instagram', 'whatsapp', 'veterinario', 'malato', 'ferito',
  ]);
}

function isExplicitlyOffTopic(q: string): boolean {
  return hasAny(q, [
    'calcio serie a', 'juventus', 'inter', 'milan', 'napoli', 'champions', 'partita di calcio',
    'politica', 'elezioni', 'governo', 'parlamento', 'borsa', 'bitcoin', 'crypto', 'criptovalut*',
    'trading', 'azioni', 'ricetta', 'carbonara', 'pizza', 'tiramisu', 'cucinare',
    'equazione', 'integrale', 'derivata', 'compiti di matematica', 'riassunto libro',
    'codice python', 'javascript', 'html', 'programmare', 'fortnite', 'minecraft', 'playstation',
    'serie tv', 'netflix', 'sanremo', 'oroscopo', 'astrologia', 'mutuo', 'bolletta', 'tasse', 'patente',
  ]);
}

function isOrderIssueQuery(q: string): boolean {
  return hasAny(q, [
    'pacco in ritardo', 'in ritardo', 'ritardo', 'non e arrivato', 'non arrivato', 'pacco danneggiato',
    'danneggiato', 'rotto', 'rotta', 'animale morto', 'arrivato morto', 'reclamo', 'rimborso',
    'problema con ordine', 'problema ordine', 'pacco perso', 'smarrito', 'manca un articolo', 'ordine sbagliato',
  ]);
}

function isMedicalQuery(q: string, lastTopic?: string): boolean {
  const medicalSignals = [
    'malato', 'malata', 'sta male', 'ferito', 'ferita', 'prolasso', 'ritenzione', 'uova bloccate', 'dystocia',
    'mom', 'mbd', 'malattia ossea', 'stomatite', 'infezione', 'infezione respiratoria', 'raffreddore',
    'muco', 'bolle dal naso', 'respira a bocca aperta', 'diarrea', 'feci liquide', 'feci strane', 'sangue',
    'vomito', 'vomita', 'rigurgito', 'rigurgita', 'occhi chiusi', 'occhio gonfio', 'ascesso', 'gonfiore',
    'necrosi', 'coda nera', 'parassiti', 'criptosporidio', 'coccidiosi', 'vermi', 'acari sul geco',
    'acari sul rettile', 'ustione', 'scottato', 'bruciato', 'curare', 'cura medica', 'farmaco', 'antibiotico',
    'pomata', 'crema', 'betadine', 'disinfettare', 'disinfettante', 'veterinario', 'letargico', 'deperito',
    'coda sottile', 'stick tail', 'zampe molli', 'mandibola molle', 'tremori', 'convulsioni', 'disidratato',
    'muta bloccata sugli occhi', 'occhiali ritenuti', 'dita gonfie', 'blocco intestinale', 'non urina',
  ];
  if (!hasAny(q, medicalSignals)) return false;

  const clearlyArthropodOnly =
    hasAny(q, ['migale', 'migali', 'tarantola', 'tarantole', 'ragno', 'scorpione', 'isopode', 'millepiedi', 'amblipigio', 'mantide']) &&
    !hasAny(q, ['geco', 'gechi', 'rettile', 'rettili', 'serpente', 'pitone', 'pogona', 'drago', 'rana', 'litoria', 'chahoua', 'auriculatus', 'ciliatus', 'leopardino', 'eublepharis', 'lugubris', 'tartaruga', 'camaleonte', 'axolotl', 'cane', 'gatto', 'coniglio', 'criceto', 'pappagallo', 'furetto']);

  if (clearlyArthropodOnly) return false;

  return (
    hasAny(q, ['geco', 'gechi', 'rettile', 'rettili', 'serpente', 'pitone', 'pogona', 'drago', 'chahoua', 'auriculatus', 'ciliatus', 'leopardino', 'eublepharis', 'lugubris', 'rana', 'litoria', 'tartaruga', 'camaleonte', 'axolotl', 'cane', 'gatto', 'coniglio', 'criceto', 'pappagallo', 'furetto', 'animale']) ||
    Boolean(lastTopic && (lastTopic.startsWith('rettil') || lastTopic.startsWith('animal:'))) ||
    hasAny(q, ['veterinario', 'curare', 'farmaco', 'antibiotico', 'pomata', 'prolasso', 'ritenzione', 'mbd', 'mom', 'stomatite', 'criptosporidio', 'diarrea', 'infezione', 'ascesso', 'ferita', 'sta male'])
  );
}

/** Detect what specific aspect the user is asking about so answers are crisp & varied instead of repeating the same card! */
type QuestionAspect =
  | 'lifespan'
  | 'diet'
  | 'size'
  | 'habitat'
  | 'behavior'
  | 'venom_safety'
  | 'care'
  | 'price'
  | 'fun_fact'
  | 'overview';

function detectAspect(q: string): QuestionAspect {
  if (hasAny(q, ['quanto vive', 'quanti anni vive', 'longevita', 'aspettativa di vita', 'vita media', 'anni vive'])) return 'lifespan';
  if (hasAny(q, ['cosa mangia', 'che mangia', 'dieta', 'alimentazione', 'nutrire', 'cibo', 'ogni quanto mangia', 'mangiano'])) return 'diet';
  if (hasAny(q, ['quanto cresce', 'quanto diventa grande', 'dimensioni', 'taglia', 'quanto e grande', 'lunghezza', 'peso', 'cm'])) return 'size';
  if (hasAny(q, ['quanto costa', 'prezzo', 'costa'])) return 'price';
  if (hasAny(q, ['veleno', 'velenoso', 'velenosa', 'pericoloso', 'pericolosa', 'morde', 'tossico', 'legale', 'cites', 'innocuo'])) return 'venom_safety';
  if (hasAny(q, ['comportamento', 'carattere', 'cambia colore', 'perche', 'come comunica', 'fusa', 'intelligente', 'sociale', 'toccare', 'maneggiare', 'docile'])) return 'behavior';
  if (hasAny(q, ['curiosita', 'fatto curioso', 'dimmi qualcosa di strano', 'cosa sai dirmi di curioso', 'interessante'])) return 'fun_fact';
  if (hasAny(q, ['dove vive', 'in natura', 'habitat', 'origine', 'proviene', 'paese'])) return 'habitat';
  if (hasAny(q, ['come si tiene', 'come si alleva', 'come si gestisce', 'come va tenuto', 'come va tenuta', 'stabulazione', 'terrario', 'acquario', 'temperatura', 'umidita', 'in casa', 'tenere in casa', 'difficile', 'parametri'])) return 'care';
  return 'overview';
}

function buildAnimalAspectReply(
  animal: AnimalProfile,
  aspect: QuestionAspect,
  videos: ChatbotYoutubeVideo[],
  shownVideoIds: Set<string>,
  explicitVideoRequest: boolean,
): BotReply {
  const title = `**${animal.commonName}** (*${animal.scientificName}*)`;
  const video =
    animal.exactVideoId && (explicitVideoRequest || aspect === 'overview' || aspect === 'care')
      ? pickUnshownVideo([animal.exactVideoId], videos, shownVideoIds)
      : undefined;

  if (aspect === 'lifespan') {
    const cleanLifespan = animal.lifespan.charAt(0).toLowerCase() + animal.lifespan.slice(1);
    return {
      text: `Quanto alla longevità di ${title}: ${cleanLifespan}`,
      detectedTopic: `animal:${animal.id}`,
      quickFollowUps: [`Cosa mangia il ${animal.commonName.split(' ')[0]}?`, `Quanto diventa grande?`, 'Quali specie avete per iniziare?'],
    };
  }

  if (aspect === 'diet') {
    return {
      text: `Ecco come si alimenta ${title}:\n\n• **Dieta:** ${animal.diet}${animal.behavior ? `\n• **Habitat:** ${animal.habitat}` : ''}`,
      detectedTopic: `animal:${animal.id}`,
      quickFollowUps: [`Quanto vive?`, `Quanto diventa grande?`, `È pericoloso o delicato?`],
    };
  }

  if (aspect === 'size') {
    return {
      text: `Da adulto, ${title} raggiunge queste dimensioni:\n\n• **Taglia:** ${animal.size}\n• **Habitat naturale:** ${animal.habitat}`,
      detectedTopic: `animal:${animal.id}`,
      quickFollowUps: [`Quanto vive?`, `Cosa mangia?`, 'Quali specie avete in catalogo?'],
    };
  }

  if (aspect === 'venom_safety') {
    return {
      text: `Sulla sicurezza e le difese di ${title}:\n\n• ${animal.venomOrSafety || 'È una specie priva di veleno pericoloso per l’uomo, da rispettare sempre secondo la sua natura.'}\n• **Carattere:** ${animal.behavior}`,
      detectedTopic: `animal:${animal.id}`,
      quickFollowUps: [`Dove vive in natura?`, `Cosa mangia?`, `Quanto vive?`],
    };
  }

  if (aspect === 'behavior') {
    return {
      text: `Dal punto di vista etologico, ecco come si comporta ${title}:\n\n• **Comportamento:** ${animal.behavior}`,
      detectedTopic: `animal:${animal.id}`,
      quickFollowUps: [`Cosa mangia?`, `Quanto vive?`, `Dove vive in natura?`],
    };
  }

  if (aspect === 'habitat') {
    return {
      text: `In natura, ${title} vive in questo ambiente:\n\n• **Habitat:** ${animal.habitat}\n• **Stile di vita:** ${animal.behavior}`,
      detectedTopic: `animal:${animal.id}`,
      quickFollowUps: [`Cosa mangia?`, `Quanto diventa grande?`, 'Quali specie avete in catalogo?'],
    };
  }

  if (aspect === 'fun_fact') {
    return {
      text: `Su ${title}: ${animal.funFact}`,
      detectedTopic: `animal:${animal.id}`,
      quickFollowUps: [`Quanto vive?`, `Cosa mangia?`, 'Quali specie avete per iniziare?'],
    };
  }

  if (aspect === 'care' && animal.care) {
    return {
      text: `Per gestire correttamente ${title} ecco i parametri essenziali:\n\n• **Temperatura:** ${animal.care.temp}\n• **Umidità / Ambiente:** ${animal.care.humidity}\n• **Alloggio minimo:** ${animal.care.terrarium}\n• **Livello:** ${animal.care.difficulty}\n• **Dieta:** ${animal.diet}${animal.venomOrSafety ? `\n\n⚠️ **Nota importante:** ${animal.venomOrSafety}` : ''}`,
      youtubeVideos: video,
      detectedTopic: `animal:${animal.id}`,
      quickFollowUps: [`Quanto vive?`, `Comportamento e carattere`, 'Quali specie avete per iniziare?'],
    };
  }

  // Concise overview (no unprompted curiosities!)
  const careLine = animal.care
    ? `\n• **Parametri:** ${animal.care.temp} · ${animal.care.humidity} · ${animal.care.terrarium}`
    : '';
  return {
    text: `${animal.summary}\n\n• **Taglia & Vita:** ${animal.size} · ${animal.lifespan}\n• **Dieta:** ${animal.diet}${careLine}`,
    youtubeVideos: video,
    detectedTopic: `animal:${animal.id}`,
    quickFollowUps: [
      `Comportamento del ${animal.commonName.split(' ')[0]}`,
      animal.care ? `Come si gestisce in casa?` : `Dove vive in natura?`,
      `È pericoloso o velenoso?`,
    ],
  };
}

/**
 * Local Conversational Zoology & Castro's Exotics Knowledge Engine (Fallback when Gemini API Key is not yet configured).
 * - Broad animal kingdom coverage (mammals, birds, marine life, reptiles, amphibians, arachnids, insects)
 * - Aspect-aware replies & multi-turn memory so Araki doesn't repeat identical canned cards
 * - Zero video spam: strictly caps to max 1 relevant video and NEVER repeats already-shown videos
 * - Strict Vet-only medical rule & polite off-topic boundary
 */
export function generateChatbotReply(
  rawInput: string,
  content: SiteContent,
  history: ConversationTurn[] = [],
  shownVideoIdsList: string[] = [],
): BotReply {
  const q = normalize(rawInput);
  const botName = content.chatbot?.name || 'Araki';
  const videos = content.chatbot?.youtubeVideos ?? [];
  const igHandle = content.chatbot?.instagramHandle || '@castro.exotics';
  const shownVideoIds = new Set(shownVideoIdsList);
  const { shipping, fairs, address } = {
    shipping: content.brand.shipping,
    fairs: content.fairs,
    address: content.brand.address,
  };

  const explicitVideoRequest = hasAny(q, ['video', 'youtube', 'canale', 'guida video', 'guardare', 'link video']);
  const lastBotTopic = [...history].reverse().find((t) => t.sender === 'bot' && t.topic)?.topic;
  const aspect = detectAspect(q);

  // 0. Greetings & Gratitude (Araki 17+ confident, concise voice)
  if (
    q.length <= 32 &&
    hasAny(q, ['ciao', 'salve', 'buongiorno', 'buonasera', 'hey', 'hello', 'ehi', 'chi sei', 'come ti chiami', 'grazie', 'perfetto', 'ok grazie'])
  ) {
    if (hasAny(q, ['grazie', 'perfetto'])) {
      return {
        text: `Di nulla, figurati. Se ti serve altro su specie, stabulazione o ordini sul sito, sono qui.`,
        quickFollowUps: ['Prima migale per iniziare?', 'Come preparo un terrario bioattivo?', 'Quanto costa la spedizione?'],
        detectedTopic: lastBotTopic,
        poweredBy: 'local',
      };
    }
    return {
      text: `Ciao! Sono **${botName}**, la mascotte di Castro's Exotics — nonché, a mio modesto parere, la mente dietro tutto questo. Dimmi pure cosa stai cercando oggi: un nuovo esemplare, attrezzatura o un consiglio tecnico?`,
      quickFollowUps: ['Cerco qualcosa di semplice per iniziare', 'Stabulazione geco leopardino', 'Come preparo un terrario bioattivo?', 'Quanto costa la spedizione?'],
      poweredBy: 'local',
    };
  }

  // 0B. Order Delays, Damaged Packages & Complaints -> ZERO IRONY, calm & solution-oriented!
  if (isOrderIssueQuery(q)) {
    const mentionsDelay = hasAny(q, ['ritardo', 'non arrivato', 'non e arrivato', 'smarrito', 'perso']);
    const mentionsDamage = hasAny(q, ['danneggiato', 'rotto', 'rotta', 'morto', 'manca', 'sbagliato']);
    const opening = mentionsDelay
      ? 'Capisco il disagio, un ritardo sulla spedizione non è mai piacevole.'
      : mentionsDamage
      ? 'Mi dispiace molto per quanto successo, prendiamo subito in carico la segnalazione.'
      : 'Capisco il problema e voglio aiutarti a risolverlo nel minor tempo possibile.';
    return {
      text: `${opening} Scrivimi qui il **numero d'ordine** (es. \`CE-...\`) oppure invialo direttamente al team tramite WhatsApp (+39 388 998 6430), Email (\`castrosexotics@gmail.com\`) o Instagram (${igHandle})${
        mentionsDamage ? ' allegando foto o video unboxing continuo' : ''
      }: verifichiamo subito lo stato e sblocchiamo la situazione.`,
      suggestInstagram: true,
      instagramReason: 'Segnalazione prioritaria al team',
      detectedTopic: 'reclamo_ordine',
      quickFollowUps: ['Come funziona la Garanzia LAG?', 'Quali sono i tempi di spedizione?'],
      poweredBy: 'local',
    };
  }

  // 1. STRICT MEDICAL / VETERINARY GUARDRAIL -> ZERO IRONY, ALWAYS & ONLY VETERINARIAN!
  if (isMedicalQuery(q, lastBotTopic)) {
    const isExotic = !hasAny(q, ['cane', 'cani', 'gatto', 'gatti']) || hasAny(q, ['rettil', 'geco', 'serpent', 'tartarug', 'camaleont', 'axolotl', 'rana', 'coniglio', 'criceto', 'pappagallo', 'furetto']);
    return {
      text: `Con sintomi clinici, ferite o malessere la scelta più sicura è **prenotare subito una visita da un medico veterinario${
        isExotic ? ' esperto in animali esotici (elenco SIVAE)' : ''
      }**.\n\n• **Zero fai-da-te:** evita farmaci, pomate o disinfettanti senza prescrizione — molti principi attivi comuni risultano tossici.\n• **Nell’attesa:** mantieni i parametri termici corretti della specie in un contenitore pulito e tranquillo e, se puoi, porta un campione di feci fresche per l’esame.`,
      suggestInstagram: false,
      detectedTopic: 'medicina_vet',
      quickFollowUps: ['Come allestire una teca di quarantena?', 'Parametri corretti temperatura e UVB'],
      poweredBy: 'local',
    };
  }

  // 2. POLITE OFF-TOPIC REFUSAL (17+ adult, concise, brand-safe)
  if (isExplicitlyOffTopic(q) && !isAnimalOrSiteRelated(q)) {
    return {
      text: `Qui esco decisamente dal mio territorio: sono **${botName}**, e mi occupo di **animali, biologia, terraristica e del sito Castro's Exotics**. Su qualsiasi specie o dettaglio del catalogo invece ti rispondo al volo.`,
      suggestInstagram: false,
      quickFollowUps: ['Cerco qualcosa di semplice per iniziare', 'Stabulazione geco leopardino', 'Quanto costa la spedizione?'],
      poweredBy: 'local',
    };
  }

  // 3. Explicit Direct Contact for Alessandro (ONLY reason to show Instagram!)
  if (
    hasAny(q, [
      'parlare con alessandro', 'scrivere ad alessandro', 'contattare alessandro',
      'vostro instagram', 'profilo instagram', 'sconto personalizzato', 'trattativa',
      'foto aggiuntive', 'altre foto dell esemplare', 'video dell esemplare', 'collaborazione',
    ])
  ) {
    return {
      text: `Per richieste strettamente personali — come **foto o video extra di un singolo esemplare, accordi privati per fiere o collaborazioni** — puoi scrivere direttamente ad Alessandro in DM su **Instagram (${igHandle})**!\n\nPer qualsiasi altra domanda su animali, biologia o funzionamento del sito puoi continuare a parlarne qui con me.`,
      suggestInstagram: true,
      instagramReason: 'Contatto diretto con Alessandro',
      quickFollowUps: ['Quali fiere fate nel 2026?', 'Come funzionano le spedizioni?'],
      poweredBy: 'local',
    };
  }

  // 3B. INTENT A — Pure Scientific Taxonomy (BEFORE genetics/catalog so "Heteropoda" NEVER triggers morphs or random cards!)
  const taxonomyReply = resolveTaxonomyQuery(q);
  if (taxonomyReply) {
    return taxonomyReply;
  }

  // 4. Side-by-side comparison between TWO animals! (e.g. "differenza tra axolotl e camaleonte" or "meglio geco leopardino o crestato")
  const matchedAnimals = findMatchingAnimals(q);
  const matchedProducts = findMatchingCatalogProducts(q, content.products);
  if (matchedAnimals.length >= 2 && hasAny(q, ['differenza', 'confronto', 'meglio', 'oppure', 'rispetto', 'vs', 'tra'])) {
    const [a, b] = matchedAnimals;
    return {
      text: `Ottimo confronto! Ecco le differenze principali tra **${a.commonName}** e **${b.commonName}**:\n\n• **${a.commonName}** (*${a.scientificName}*): ${a.size}, vive ${a.lifespan}. Dieta: ${a.diet}\n• **${b.commonName}** (*${b.scientificName}*): ${b.size}, vive ${b.lifespan}. Dieta: ${b.diet}\n\n• **Carattere a confronto:** ${a.commonName} → ${a.behavior.split('.')[0]}. ${b.commonName} → ${b.behavior.split('.')[0]}.`,
      detectedTopic: `animal:${a.id}`,
      quickFollowUps: [`Dimmi di più su ${a.commonName}`, `Dimmi di più su ${b.commonName}`],
      poweredBy: 'local',
    };
  }

  // 5. Natural Zoology & Biology Concepts (works like a mini naturalist encyclopedia!)
  if (hasAny(q, ['ectoterm*', 'sangue freddo', 'endoterm*', 'sangue caldo', 'termoregolazion*'])) {
    return {
      text: `I rettili, gli anfibi, i pesci e gli artropodi non hanno davvero "sangue freddo": sono **ectotermi**!\n\nSignifica che invece di bruciare enormi quantità di calorie per produrre calore interno (come fanno mammiferi e uccelli *endotermi*), regolano la propria temperatura spostandosi tra zone soleggiate e zone d’ombra. Il vantaggio evolutivo? Possono sopravvivere con **un decimo del cibo** di un mammifero di pari peso — ecco perché molti rettili e migali digiunano serenamente per settimane!`,
      detectedTopic: 'zoologia_ectotermia',
      quickFollowUps: ['Differenza tra veleno e tossina?', 'Come funziona la brumazione?'],
      poweredBy: 'local',
    };
  }

  if (hasAny(q, ['differenza tra veleno', 'velenoso o tossico', 'veleno e tossina', 'velenoso vs tossico'])) {
    return {
      text: `Questa è una delle distinzioni più amate dai biologi:\n\n• **Velenoso (*venomous*):** inietta la tossina attivamente tramite un morso, un pungiglione o un aculeo (es. vipere, scorpioni, migali, api). *Se ti morde lui e stai male → è velenoso!*\n• **Tossico (*poisonous*):** rilascia la tossina passivamente per contatto o ingestione (es. rane freccia selvatiche, rospi, pesce palla). *Se lo mordi tu e stai male → è tossico!*`,
      detectedTopic: 'zoologia_veleno',
      quickFollowUps: ['Le rane freccia in cattività sono tossiche?', 'Differenza migali Nuovo vs Vecchio Mondo'],
      poweredBy: 'local',
    };
  }

  if (hasAny(q, ['partenogenesi', 'senza maschio', 'riproducono da sole'])) {
    return {
      text: `La **partenogenesi** è una strategia riproduttiva straordinaria in cui le femmine generano prole vitale **senza fecondazione da parte di un maschio**!\n\nÈ diffusissima negli **insetti stecco**, negli **afidi**, in alcuni **scorpioni** e persino in vertebrati come il **geco lutto (*Lepidodactylus lugubris*)** e, occasionalmente, nei draghi di Komodo e in alcuni squali! Il lato positivo è colonizzare rapidamente nuovi ambienti; il limite è una minore variabilità genetica rispetto alla riproduzione sessuata.`,
      detectedTopic: 'zoologia_partenogenesi',
      quickFollowUps: ['Come si tiene il geco lutto?', 'Quali gechi avete in catalogo?'],
      poweredBy: 'local',
    };
  }

  if (hasAny(q, ['bioluminescen*', 'lucciole', 'animali che brillano', 'luce al buio'])) {
    return {
      text: `La **bioluminescenza** è la capacità di produrre luce fredda tramite una reazione chimica tra **luciferina** e l’enzima **luciferasi**!\n\nOltre alle **lucciole** (che la usano per il corteggiamento), è la norma negli abissi oceanici (meduse, calamari, pesci abissali). Gli **scorpioni** invece sono **fluorescenti** sotto luce UV grazie a composti presenti nella loro cuticola.`,
      detectedTopic: 'zoologia_bioluminescenza',
      quickFollowUps: ['Come si alleva uno scorpione forestale?', 'Quali specie avete in catalogo?'],
      poweredBy: 'local',
    };
  }

  if (hasAny(q, ['scorpioni brillano', 'fluorescen*', 'luce uv scorpione'])) {
    return {
      text: `Sì, quasi tutti gli **scorpioni diventano verde-azzurro fluorescente** sotto una torcia UV (luce di Wood)!\n\nLa responsabilità è di composti chimici (come la *beta-carbolina*) presenti nello strato ialino del loro esoscheletro — che si attivano solo dopo che la cuticola si è indurita (uno scorpione appena mutato non brilla!). L’ipotesi scientifica più accreditata è che l’intero corpo funzioni come un enorme **sensore di luce UV**, aiutando lo scorpione a capire al buio se è davvero al riparo dalla luce lunare!`,
      detectedTopic: 'scorpioni_fluorescenza',
      quickFollowUps: ['Come si alleva uno scorpione forestale?', 'Come funzionano le spedizioni?'],
      poweredBy: 'local',
    };
  }

  // 6. Multi-Turn Follow-up Memory on Previous Animal or Shop Recommendation
  // Handles "E come si tiene il primo che mi hai consigliato?", "e il secondo?", "cosa mangia?", "quanto costa?"
  const hasAnaphora = hasAny(q, [
    'il primo', 'la prima', 'il secondo', 'la seconda', 'che mi hai consigliato',
    'che hai consigliato', 'quello che hai detto', 'questo', 'questa', 'quello', 'quella',
  ]);
  const isFollowUpQuestion =
    matchedAnimals.length === 0 &&
    matchedProducts.length === 0 &&
    Boolean(lastBotTopic) &&
    (hasAnaphora || q.split(' ').length <= 14);

  if (isFollowUpQuestion && lastBotTopic?.startsWith('animal:')) {
    const prevId = lastBotTopic.replace('animal:', '');
    const prevAnimal = ANIMAL_ENCYCLOPEDIA.find((a) => a.id === prevId);
    if (prevAnimal && aspect !== 'overview') {
      return {
        ...buildAnimalAspectReply(prevAnimal, aspect, videos, shownVideoIds, explicitVideoRequest),
        poweredBy: 'local',
      };
    }
  }
  if (isFollowUpQuestion && (lastBotTopic?.startsWith('prods:') || lastBotTopic?.startsWith('prod:'))) {
    const rawIds = lastBotTopic.startsWith('prods:')
      ? lastBotTopic.replace('prods:', '').split(',').filter(Boolean)
      : [lastBotTopic.replace('prod:', '')];
    const wantsSecond = hasAny(q, ['secondo', 'seconda']) && rawIds.length > 1;
    const chosenId = wantsSecond ? rawIds[1] : rawIds[0];
    const prevProd = content.products.find((p) => p.id === chosenId);

    if (prevProd) {
      if (aspect === 'price') {
        const delivery = prevProd.isVertebrate
          ? 'solo ritiro a mano in fiera o in sede a Rimini'
          : 'spedibile in 24/48h in box termico con Garanzia LAG';
        return {
          text: `**${prevProd.name}** (*${prevProd.scientificName}*) costa **${formatEur(prevProd.price)}** (${delivery}).`,
          detectedTopic: `prod:${prevProd.id}`,
          quickFollowUps: ['Come si tiene?', 'Cosa mangia?'],
          poweredBy: 'local',
        };
      }
      if (prevProd.care && aspect === 'diet') {
        const prevMacro = getProductMacroId(prevProd);
        const dietDesc =
          prevMacro === 'rettili'
            ? prevProd.scientificName.includes('Eublepharis')
              ? 'insetti vivi variati e *gut-loaded* (blatte *Phoetalia*/*Dubia*, grilli, tarme con moderazione) spolverati con calcio puro e calcio+D3 a rotazione. Da giovane ogni 1–2 giorni; da adulto 2–3 volte/sett.'
              : 'dieta mista: **pappa completa CGD / Cricket Cream** 2–3 volte/sett. + micro-insetti vivi spolverati con calcio 1–2 volte/sett.'
            : prevMacro === 'aracnidi' || prevMacro === 'starter-kit'
            ? 'prede vive di taglia inferiore al carapace (piccole *Phoetalia*, grilli, drosofile per sling). Sling 1–2×/sett., adulti ogni 10–14 giorni.'
            : 'foglie secche di quercia/faggio, legno bianco degradato, verdure biologiche ben lavate, piccole proteine occasionali e osso di seppia per il calcio.';
        return {
          text: `Per **${prevProd.name}** (*${prevProd.scientificName}*), l’alimentazione ideale è: ${dietDesc}`,
          detectedTopic: `prod:${prevProd.id}`,
          quickFollowUps: ['Che terrario e clima servono?', 'Come funziona spedizione o ritiro?'],
          poweredBy: 'local',
        };
      }
      if (prevProd.care && (aspect === 'care' || aspect === 'size' || hasAnaphora)) {
        const prevMacro = getProductMacroId(prevProd);
        const dietShort =
          prevMacro === 'rettili'
            ? prevProd.scientificName.includes('Eublepharis')
              ? 'insetti vivi *gut-loaded* (blatte, grilli) con calcio + D3'
              : 'pappa completa CGD (2–3×/sett.) + micro-insetti vivi (drosofile/micro-grilli) spolverati con calcio'
            : prevMacro === 'aracnidi' || prevMacro === 'starter-kit'
            ? 'prede vive proporzionate al carapace (1–2×/sett. da sling, ogni 10–14 giorni da adulto)'
            : 'foglie di quercia, legno degradato, verdure e calcio (osso di seppia)';
        const extraNote = prevProd.id.includes('lugubris')
          ? '\n• **Nota chiave:** specie **partenogenetica** e sociale (convive in piccoli gruppi di femmine); cura bene le fessure del terrario perché i baby sono minuscoli.'
          : '';
        return {
          text: `Ecco come gestire **${prevProd.name}** (*${prevProd.scientificName}*):\n\n• **Temperatura & Umidità:** ${prevProd.care.temp} · **${prevProd.care.humidity}** (${prevProd.care.habitat})\n• **Teca consigliata:** ${prevProd.care.terrariumSize || 'proporzionata alla taglia'} (taglia adulto: ${prevProd.care.adultSize || 'vedi scheda'})\n• **Dieta:** ${dietShort}${extraNote}`,
          detectedTopic: `prod:${prevProd.id}`,
          quickFollowUps: ['Come si ritira in fiera o in sede?', 'Che substrato bioattivo serve?'],
          poweredBy: 'local',
        };
      }
    }
  }

  // 6B. INTENT B — Dynamic Filtered Catalog Consultation (BEFORE single-product dump or generic beginner canned text!)
  // Ensures queries like "Avete disponibili gechi a prezzi accessibili per neofiti?" filter & sort by price_asc!
  const consultationIntent = parseCatalogConsultationIntent(q);
  if (consultationIntent && matchedProducts.length === 0) {
    const dynamicReply = buildCatalogConsultationReply(consultationIntent, content);
    if (dynamicReply) return dynamicReply;
  }

  // 7. Specific Non-Shop / General Animal Matched! (Answers ONLY the specific aspect asked — ZERO video spam!)
  if (matchedAnimals.length > 0 && matchedProducts.length === 0) {
    return {
      ...buildAnimalAspectReply(matchedAnimals[0], aspect, videos, shownVideoIds, explicitVideoRequest),
      poweredBy: 'local',
    };
  }

  // 8. Arthropod-specific physical care (lost leg, hemolymph, mites, fungus gnats)
  if (
    hasAny(q, ['zampa rotta', 'perso una zampa', 'perde emolinfa', 'emolinfa', 'dks', 'acari', 'moscerini', 'sciaridi']) &&
    !hasAny(q, ['geco', 'rettile', 'serpente', 'pogona'])
  ) {
    if (hasAny(q, ['acari', 'moscerini', 'sciaridi'])) {
      return {
        text: `Ecco come gestire **acari e moscerini dei funghi** nei terrari di artropodi:\n\n• **Moscerini (*Sciaridae*) e piccoli acari bianchi del substrato:** sono detritivori innocui che segnalano **troppa umidità e poca aerazione**. Rimuovi subito eventuali avanzi di prede, lascia asciugare lo strato superficiale, aumenta la ventilazione incrociata e aggiungi **collemboli** come competitori.\n• **Acari concentrati su bocca o articolazioni dell’animale:** isola subito l’esemplare in quarantena su carta assorbente pulita leggermente umida e sostituisci tutto il vecchio substrato.`,
        detectedTopic: 'artropodi_igiene',
        quickFollowUps: ['Come fare un rehouse sicuro?', 'Come prevenire le muffe?'],
        poweredBy: 'local',
      };
    }
    return {
      text: `Negli **artropodi**, i piccoli traumi seguono meccanismi biologici affascinanti:\n\n• **Perdita di una zampa (autotomia):** gli aracnidi possono staccare volontariamente una zampa alla coxa per sigillare la ferita; se l’animale non è ancora all’ultima muta, **la zampa ricrescerà** nelle 1–3 mute successive.\n• **Emolinfa:** non usare mai disinfettanti chimici; lascia l’animale al buio in ambiente pulito senza prede vive (in caso di micro-perdita su un arto alcuni allevatori applicano una punta minima di amido di mais con un pennellino morbido).\n• **Tremori / DKS:** spesso causati da insetticidi ambientali, diffusori o antiparassitari per cani/gatti nella stessa stanza. Isola subito in una stanza aerata priva di chimici.`,
      detectedTopic: 'artropodi_gestione',
      quickFollowUps: ['Come funziona la muta nelle migali?', 'Come fare un rehouse sicuro?'],
      poweredBy: 'local',
    };
  }

  // 9. Deep Exotic Husbandry & Biology Topics (NO forced video spam!)
  if (hasAny(q, ['sessaggio', 'sessare', 'sessa', 'sesso', 'maschio o femmina', 'distinguere maschio', 'esuvia', 'spermateca', 'speroni', 'tibiali', 'maschio maturo', 'sperm web'])) {
    return {
      text: `Ecco come si effettua il **sessaggio scientifico** in aracnologia ed erpetologia:\n\n• **Migali (metodo affidabile al 100%):** si osserva l’interno dell’**esuvia (muta fresca)** tra il primo paio di polmoni a libro: la **femmina** mostra una piccola tasca sclerotizzata (**spermateca**), mentre il maschio ha il solco epigastrico liscio.\n• **Maschi maturi nelle migali:** all’ultima muta sviluppano **bulbi palpali** (pedipalpi arrotondati a "guantone") e spesso **speroni tibiali** sul primo paio di zampe; tessono la *sperm web* e vivono ancora 6–18 mesi (le femmine di *Grammostola/Brachypelma* vivono invece 15–25+ anni!).\n• **Gechi:** nei maschi compaiono **pori preanali/femorali a V** ben visibili e rigonfiamenti emispeniali alla base della coda; nelle femmine la base resta liscia e piatta.`,
      detectedTopic: 'biologia_sessaggio',
      quickFollowUps: ['Come funziona la muta?', 'Come funziona la genetica dei morph?'],
      poweredBy: 'local',
    };
  }

  if (hasAny(q, ['uvb', 'uva', 'lampada', 'fotoperiodo', 'termostato', 'tappetino', 'dhp', 'deep heat', 'pietra riscaldante', 'riscaldare', 'riscaldamento'])) {
    return {
      text: `Ecco le basi tecniche corrette per **UVB e riscaldamento**:\n\n• **Termostato sempre obbligatorio:** ogni fonte di calore (tappetino, cavetto, spot alogena, DHP) va collegata a un termostato con sonda nel punto caldo. Evita sempre le **pietre riscaldanti** (rischio ustioni ventrali).\n• **Migali & Artropodi:** non usano UVB; se serve scaldare, applica il tappetino **su una parete laterale esterna**, mai sotto il fondo (in natura scavano verso il basso per cercare fresco!).\n• **Gechi crepuscolari (Ferguson Zone 1):** ottima una barra **UVB T5 2.4%–5% ShadeDweller** con fotoperiodo 12h/12h (da cambiare ogni 6–12 mesi perché gli UV decadono anche se la lampada resta accesa).\n• **Rettili diurni deserticoli (*Pogona*, Zone 3–4):** tubo **T5 UVB 10%–12%** + spot alogena per *basking* a 38–42°C.`,
      detectedTopic: 'tecnica_uvb_calore',
      quickFollowUps: ['Come integrare Calcio e D3?', 'Differenza tra tappetino e lampada DHP'],
      poweredBy: 'local',
    };
  }

  if (hasAny(q, ['genetica', 'morph', 'het', 'recessiv*', 'dominante', 'poligenic*', 'accoppiament*', 'riproduzion*', 'incubazion*', 'incubatrice', 'uova', 'bruma', 'brumazion*', 'tsd', 'pedigree'])) {
    const incProduct = hasAny(q, ['incubazion*', 'incubatrice', 'substrato']) ? content.products.filter((p) => p.id.includes('incubazione')) : [];
    return {
      text: `Ecco i principi fondamentali di **genetica dei morph, incubazione e bruma**:\n\n• **Morph:** **Recessivi** (servono 2 copie; 1 copia = *het*), **Incompleto dominanti / Codominanti** (visibili già con 1 copia; 2 copie = *Super*) e **Poligenici / Line-bred** (es. *Black Night* e *High Red*, dove la selezione e il **Pedigree** fanno la differenza!).\n• **Incubazione & TSD:** nei gechi leopardini la temperatura influenza il sesso (**26–27°C** prevalenza femmine, **28–29°C** mix, **31–32°C** prevalenza maschi); nei gechi neocaledoniani si incuba tra **22°C e 25°C**.\n• **Brumazione:** riposo fresco invernale solo su adulti sani e in peso, sempre dopo 2 settimane di digiuno a temperatura normale per svuotare l’intestino.`,
      matchedProducts: incProduct.length > 0 ? incProduct : undefined,
      detectedTopic: 'genetica_riproduzione',
      quickFollowUps: ['Come funziona il sessaggio?', 'Cos’è l’ectotermia?'],
      poweredBy: 'local',
    };
  }

  if (hasAny(q, ['quarantena', 'pianta', 'piante', 'pothos', 'bromelia', 'sterilizzare', 'bollire', 'forno', 'legno', 'rocce', 'convivenza', 'insieme', 'stesso terrario', 'due gechi', 'due migali'])) {
    if (hasAny(q, ['convivenza', 'insieme', 'stesso terrario', 'due gechi', 'due migali', 'comunale'])) {
      return {
        text: `Regola d’oro etologica sulla **convivenza**:\n\n• **Migali e Scorpioni:** predatori solitari e cannibali → **sempre 1 esemplare per teca** (unica rara eccezione parziale: colonie di *Monocentropus balfouri* cresciute dallo stesso cocoon).\n• **Gechi (*Eublepharis*, *Auriculatus*, *Chahoua*, *Ciliatus*):** **sempre da soli**! Evita lotte tra maschi, stress riproduttivo continuo sulle femmine e dominanza competitiva.\n• **Eccezioni sociali sicure:** il piccolo *Lepidodactylus lugubris* (geco lutto partenogenetico) e naturalmente colonie di **isopodi, millepiedi e blatte**.`,
        detectedTopic: 'etologia_convivenza',
        quickFollowUps: ['Come fare la quarantena?', 'Come funziona la partenogenesi?'],
        poweredBy: 'local',
      };
    }
    if (hasAny(q, ['quarantena'])) {
      return {
        text: `La **quarantena** protegge tutto l’allevamento:\n\n• **Durata:** 30–90 giorni in stanza separata, lavando mani e pinze tra una teca e l’altra.\n• **Allestimento:** box semplice su **carta assorbente bianca** (per notare subito acari o feci anomale), tane lavabili e acqua fresca.\n• Nei rettili, prima di passare al terrario bioattivo definitivo è ideale un esame fecale negativo dal veterinario esotico.`,
        detectedTopic: 'gestione_quarantena',
        quickFollowUps: ['Quali piante sono sicure nel terrario?', 'Come sterilizzare legni e rocce?'],
        poweredBy: 'local',
      };
    }
    return {
      text: `Ecco le regole sicure per **piante e arredi naturali** nel terrario:\n\n• **Piante sicure e resistenti:** *Pothos*, *Ficus pumila*, *Bromelie*, *Fittonia*, *Peperomia*, *Tradescantia*, *Chlorophytum* e *Sansevieria* (per setup semi-aridi). Lava sempre via tutta la terra da vivaio da radici e foglie per eliminare fertilizzanti/pesticidi.\n• **Legni naturali:** solo latifoglie non resinose (**quercia, faggio, sughero, vite** — mai pino, abete o cedro!). Sterilizza in forno a **100–120°C per 45–60 min** a vista.\n• **Rocce:** lava con acqua bollente e bicarbonato — **mai bollirle o metterle in forno** (l’acqua nei pori interni può farle esplodere!).`,
      detectedTopic: 'bioattivo_arredi',
      quickFollowUps: ['Come preparare un terrario bioattivo?', 'Quali isopodi usare come spazzini?'],
      poweredBy: 'local',
    };
  }

  // 10. Website Operations (Shipping — concise, informative, ZERO puns!)
  if (hasAny(q, ['spedizione', 'spedizioni', 'spedite', 'corriere', 'quanto costa spedire', 'garanzia lag', 'lag', 'arrivo vivo', 'heatpack', 'icepack', 'unboxing', 'quando spedite', 'ordine minimo'])) {
    return {
      text: `La spedizione costa **€${shipping.flatRate}** (gratuita da **€${shipping.freeThreshold}**, ordine minimo **€${shipping.minOrder}**) e avviene in **24/48h** tramite **Corriere Termico** con partenze esclusivamente **${shipping.days}**.\n\n• **Cosa spediamo:** tutti gli artropodi vivi (con box termico, heatpack/icepack e **Garanzia LAG** tra **${shipping.lagMinTemp}°C e ${shipping.lagMaxTemp}°C** + video unboxing continuo) e tutti i substrati/accessori.\n• **Vertebrati (gechi e rettili):** mai spediti per tutela dell’animale — solo ritiro a mano in fiera o in sede.\n\nHai già qualcosa nel carrello?`,
      detectedTopic: 'sito_spedizioni',
      quickFollowUps: ['Quali fiere fate nel 2026?', 'Come si ordina dal carrello?'],
      poweredBy: 'local',
    };
  }

  if (hasAny(q, ['fiera', 'fiere', 'verona', 'squamata', 'brixia', 'hamm', 'ritiro', 'sede', 'rimini', 'caparra', 'rate', 'rateizz*', 'prenotare'])) {
    const fairsList = fairs.map((f) => `• **${f.name}** — ${f.date} (${f.location})`).join('\n');
    return {
      text: `Puoi ritirare a mano vertebrati (gechi/rettili) e qualsiasi altro articolo in:\n\n${fairsList}\n• **In sede (su appuntamento):** ${address}\n\n• **Caparra prenotazione:** **${shipping.depositPercent}%** per bloccare l’esemplare, saldo al ritiro.\n• **Rateizzazione:** disponibile per vertebrati oltre **€${shipping.installmentMin}** (basta indicarlo nelle note al checkout!).`,
      youtubeVideos: explicitVideoRequest ? pickUnshownVideo(['yt-fiera-sano'], videos, shownVideoIds) : undefined,
      detectedTopic: 'sito_fiere',
      quickFollowUps: ['Come si fa un ordine sul sito?', 'Come funzionano le spedizioni?'],
      poweredBy: 'local',
    };
  }

  if (hasAny(q, ['come funziona il sito', 'come ordinare', 'come si ordina', 'come compro', 'carrello', 'checkout', 'account', 'preferiti', 'whatsapp'])) {
    return {
      text: `Orientarsi su **Castro's Exotics** è facilissimo:\n\n• **Catalogo:** usa i filtri (*Per Neofiti*, *Spedibile 24/48h*, *Solo Ritiro / Fiera*); ogni scheda mostra subito **Temp., Umidità e Taglia adulto in cm** (e sui rettili anche l’**Albero Genealogico**).\n• **Preferiti (♥) & Account:** in alto a destra salvi i preferiti e memorizzi dati di spedizione e storico ordini.\n• **Checkout in 1 clic:** scegli *Corriere 24/48h* o *Ritiro Fiera/Sede* e invii il riepilogo ordinato via **Bot WhatsApp** e/o **Email**.`,
      detectedTopic: 'sito_guida',
      quickFollowUps: ['Come funzionano le spedizioni?', 'Quali fiere fate nel 2026?'],
      poweredBy: 'local',
    };
  }

  // 11. Molting, NW vs OW, Rehouse, Jumping Spiders
  if (hasAny(q, ['muta', 'premuta', 'non mangia', 'digiuno', 'digiuna', 'schiena a terra', 'pancia in su'])) {
    return {
      text: `La **muta** è un momento delicato ma del tutto naturale:\n\n• **Migali & Artropodi:** in premuta smettono di mangiare (anche per settimane negli adulti) e l’addome diventa scuro e lucido. Durante la muta si sdraiano **a pancia in su**: **non sono morte e non vanno mai toccate o girate!** Dopo la muta attendi 7–14 giorni prima di offrire cibo finché i cheliceri non tornano nero lucido.\n• **Gechi & Rettili:** diventano opachi prima di mutare; la tana umida aiuta a sfilare tutta la pelle (che spesso mangiano per recuperare nutrienti). Controlla sempre che dita e punta della coda restino pulite.`,
      detectedTopic: 'biologia_muta',
      quickFollowUps: ['Come sessare una migale dalla muta?', 'Ogni quanto nutrirla?'],
      poweredBy: 'local',
    };
  }

  if (hasAny(q, ['new world', 'old world', 'nuovo mondo', 'vecchio mondo', 'peli urticanti', 'urticanti', 'legge 213'])) {
    return {
      text: `Ecco la differenza chiave tra **Migali del Nuovo Mondo e del Vecchio Mondo**:\n\n• **Nuovo Mondo (Americhe — ideali per iniziare):** veleno molto blando; si difendono calciando **setole urticanti** dall’addome (possono irritare pelle e occhi, lava sempre le mani dopo!).\n• **Vecchio Mondo (Africa / Asia / Oceania — solo esperti):** prive di setole urticanti, velocissime, difensive e con **veleno clinicamente rilevante** (spasmi dolorosi prolungati).\n• **Legge 213/2003 (Italia):** vieta ai privati solo gli aracnidi gravemente pericolosi (*Latrodectus*, *Loxosceles*, *Phoneutria*, *Atrax*, scorpioni *Buthidae* pericolosi); le comuni migali nate in cattività sono legalmente allevabili.`,
      youtubeVideos: pickUnshownVideo(['yt-nw-ow'], videos, shownVideoIds),
      detectedTopic: 'migali_nw_ow',
      quickFollowUps: ['Quale prima migale scegliere?', 'Come fare un rehouse sicuro?'],
      poweredBy: 'local',
    };
  }

  if (hasAny(q, ['rehouse', 'travaso', 'spostare', 'cambio teca', 'maneggiare', 'prendere in mano'])) {
    return {
      text: `Ecco come gestire **rehouse e maneggiamento** in sicurezza:\n\n• **Artropodi (animali da osservazione):** non vanno maneggiati (una caduta da 25 cm può essere fatale per una migale). Per il rehouse lavora su un tavolo sgombro con un **catch-cup trasparente** e un **pennello morbido** per guidare l’esemplare dalle zampe posteriori.\n• **Gechi:** lascia ambientare il nuovo arrivato 10–14 giorni, poi prediligi il *choice-based handling* (mano aperta e calma, vicino a una superficie morbida, senza mai afferrare la coda).`,
      youtubeVideos: explicitVideoRequest ? pickUnshownVideo(['yt-unboxing-rehouse'], videos, shownVideoIds) : undefined,
      detectedTopic: 'gestione_rehouse',
      quickFollowUps: ['Come fare la quarantena?', 'Quali specie sono più docili?'],
      poweredBy: 'local',
    };
  }

  if (hasAny(q, ['phidippus', 'regius', 'ragno saltatore', 'ragni saltatori', 'jumping spider', 'saltatore'])) {
    const jumpProducts = content.products.filter((p) => p.id.includes('phidippus'));
    return {
      text: `I **ragni saltatori (*Phidippus regius*)** — proprio come me! — sono aracnidi diurni, curiosi, dotati di vista eccezionale e del tutto innocui:\n\n• **Teca:** verticale **15×15×20 cm** con ventilazione incrociata e **apertura frontale o dal basso** (costruiscono l’amaca sul soffitto!).\n• **Parametri:** **22–26°C**, umidità **55–70%** (fine nebulizzazione su una parete ogni 1–2 giorni), buona luce LED diurna.\n• **Dieta:** *Drosophila* da sling, poi mosche (*Lucilia*) e micro-blatte; vivono circa 1–2 anni.`,
      youtubeVideos: pickUnshownVideo(['yt-ragni-saltatori'], videos, shownVideoIds),
      matchedProducts: jumpProducts.length > 0 ? jumpProducts : undefined,
      detectedTopic: 'migali_phidippus',
      quickFollowUps: ['Come capire se è in premuta?', 'Avete uno Starter Kit Phidippus?'],
      poweredBy: 'local',
    };
  }

  // 12. Specific Live Catalog Species Matched (Aspect-aware, no forced generic video!)
  if (matchedProducts.length > 0 && !consultationIntent) {
    const primary = matchedProducts[0];
    if (primary.care) {
      if (aspect === 'diet') {
        const primaryMacro = getProductMacroId(primary);
        const dietHint =
          primaryMacro === 'rettili'
            ? primary.scientificName.includes('Eublepharis')
              ? 'insetti vivi *gut-loaded* (blatte, grilli, tarme con moderazione) spolverati con calcio e D3.'
              : 'pappa completa per gechi frugivori (CGD) 2–3×/sett. + insetti vivi spolverati con calcio 1–2×/sett.'
            : primaryMacro === 'aracnidi' || primaryMacro === 'starter-kit'
            ? 'prede vive proporzionate (blatte *Phoetalia*, grilli, drosofile per sling) ogni 5–7 giorni da giovani, ogni 10–14 da adulti.'
            : 'foglie secche di quercia, legno bianco degradato, verdure biologiche e osso di seppia.';
        return {
          text: `Per **${primary.name}** (*${primary.scientificName}*), la dieta ideale consiste in ${dietHint}`,
          matchedProducts: [primary],
          detectedTopic: `prod:${primary.id}`,
          quickFollowUps: ['Che terrario e clima servono?', 'Come funziona la spedizione?'],
          poweredBy: 'local',
        };
      }
      const deliveryTxt = primary.isVertebrate
        ? 'Solo ritiro a mano in sede (Rimini) o in fiera (caparra 50%).'
        : 'Spedibile 24/48h (Lunedì/Martedì) in box termico con Garanzia LAG.';
      return {
        text: `Ecco i parametri chiave di **${primary.name}** (*${primary.scientificName}*):\n\n• **Temperatura:** ${primary.care.temp}\n• **Umidità:** ${primary.care.humidity}${
          primary.care.adultSize ? `\n• **Taglia da adulto:** ${primary.care.adultSize}` : ''
        }${primary.care.terrariumSize ? `\n• **Teca / Box min.:** ${primary.care.terrariumSize}` : ''}\n• **Habitat & Livello:** ${primary.care.habitat} (${primary.care.difficulty})\n• **Consegna:** ${deliveryTxt}`,
        matchedProducts,
        detectedTopic: `prod:${primary.id}`,
        quickFollowUps: ['Cosa mangia e ogni quanto?', 'Che substrato consigli?'],
        poweredBy: 'local',
      };
    }

    return {
      text: `Ecco i dettagli su **${primary.name}** (€${primary.price.toFixed(2).replace('.', ',')}):\n\n${primary.description}`,
      matchedProducts,
      detectedTopic: `prod:${primary.id}`,
      quickFollowUps: ['Come preparo un terrario bioattivo?', 'Come funzionano le spedizioni?'],
      poweredBy: 'local',
    };
  }

  // 13. Beginner Advice fallback (always sorted by price_asc so collector morphs are NEVER dumped blindly!)
  if (hasAny(q, ['neofit*', 'iniziare', 'principiant*', 'prima migale', 'primo rettile', 'primo geco', 'prima specie', 'semplice per iniziare', 'mai avuto'])) {
    const wantsReptile = hasAny(q, ['rettile', 'rettili', 'geco', 'gechi']);
    const wantsSpider = hasAny(q, ['migale', 'migali', 'tarantola', 'ragno', 'aracnid*']);

    if (wantsReptile && !wantsSpider) {
      const beginnerGeckos = content.products
        .filter((p) => p.status !== 'incoming' && getProductMacroId(p) === 'rettili' && p.care?.difficulty === 'Principiante')
        .sort((a, b) => a.price - b.price)
        .slice(0, 2);
      return {
        text: `Ottima scelta partire per gradi. Per iniziare con i **rettili** senza complicarti la vita punta su:\n\n• **Geco Lutto (*Lepidodactylus lugubris*):** compatto (8–10 cm), 22–26°C, sociale e partenogenetico, perfetto in un piccolo bioattivo (opzione più accessibile in catalogo).\n• **Geco Leopardino (*Eublepharis macularius*):** terricolo arido (28–32°C spot termostatato, 35–45% umidità, teca 60×40×30 cm), insettivoro puro.\n• **Geco Gargoyle (*R. auriculatus*) o Crestato (*C. ciliatus*):** arboricoli vicini a temperatura ambiente (22–26°C, 60–75% umidità), dieta CGD + insetti.\n\nPreferisci un setup deserticolo o tropicale piantumato?`,
        youtubeVideos: explicitVideoRequest ? pickUnshownVideo(['yt-miglior-rettile'], videos, shownVideoIds) : undefined,
        matchedProducts: beginnerGeckos,
        detectedTopic: beginnerGeckos.length > 0 ? `prods:${beginnerGeckos.map((p) => p.id).join(',')}` : 'rettili_neofiti',
        quickFollowUps: ['E come si tiene il primo che mi hai consigliato?', 'Come si ritira un rettile in fiera?'],
        poweredBy: 'local',
      };
    }

    if (!wantsReptile && !wantsSpider) {
      const starterPicks = [
        ...content.products.filter((p) => p.status !== 'incoming' && (p.category === 'migali' || getProductMacroId(p) === 'starter-kit') && p.care?.difficulty === 'Principiante').sort((a, b) => a.price - b.price).slice(0, 1),
        ...content.products.filter((p) => p.status !== 'incoming' && getProductMacroId(p) === 'rettili' && p.care?.difficulty === 'Principiante').sort((a, b) => a.price - b.price).slice(0, 1),
      ];
      return {
        text: `Ottima scelta partire per gradi. Per fare il primo passo (o il primo salto, visto il mio settore) senza complicarti la vita ti consiglio le specie per principianti del catalogo: gestione lineare e parametri facili da mantenere.\n\nStai pensando a un rettile, un insetto o un piccolo aracnide?`,
        matchedProducts: starterPicks.length > 0 ? starterPicks : undefined,
        detectedTopic: starterPicks.length > 0 ? `prods:${starterPicks.map((p) => p.id).join(',')}` : 'neofiti_generale',
        quickFollowUps: ['Prima migale per iniziare?', 'Avete gechi a prezzi accessibili per neofiti?', 'Quanto costa la spedizione?'],
        poweredBy: 'local',
      };
    }

    const beginnerSpiders = content.products
      .filter((p) => p.status !== 'incoming' && p.category === 'migali' && p.care?.difficulty === 'Principiante')
      .sort((a, b) => a.price - b.price)
      .slice(0, 2);
    return {
      text: `Ottima scelta partire per gradi. Per fare il primo passo (o il primo salto, visto il mio settore) con la tua **prima migale**, punta su terricole del Nuovo Mondo:\n\n• **Grammostola pulchripes** (*Chaco Golden Knee*): temperamento calmo, 22–26°C, umidità 55–65%, adulto 18–20 cm.\n• **Lasiodora parahybana** (*Salmon Pink*): robusta, crescita rapida, 23–27°C, umidità 65–75%, adulto 20–25 cm.\n• **Alternative valide:** *Brachypelma hamorii*, *Tliltocatl albopilosus*, *Chromatopelma cyaneopubescens* (GBB) o *Phidippus regius*.\n\nHai già in mente le dimensioni della teca?`,
      youtubeVideos: explicitVideoRequest ? pickUnshownVideo(['yt-top5-migali', 'yt-tarantole-guida'], videos, shownVideoIds) : undefined,
      matchedProducts: beginnerSpiders,
      detectedTopic: beginnerSpiders.length > 0 ? `prods:${beginnerSpiders.map((p) => p.id).join(',')}` : 'migali_neofiti',
      quickFollowUps: ['E come si tiene il primo che mi hai consigliato?', 'Differenza Nuovo vs Vecchio Mondo?'],
      poweredBy: 'local',
    };
  }

  // 14. Bioactive, Scorpions, Feeders, General Husbandry (NO forced video spam!)
  if (hasAny(q, ['bioattivo', 'isopode', 'isopodi', 'millepiedi', 'spirostreptus', 'substrato', 'muffa', 'collemboli', 'drenaggio'])) {
    const subProducts = hasAny(q, ['substrato', 'substrati', 'sfondo', 'foglie']) ? content.products.filter((p) => p.category === 'substrati').slice(0, 2) : [];
    return {
      text: `Ecco le basi per un **terrario bioattivo sano (isopodi, millepiedi e microfauna)**:\n\n1. **Stratigrafia:** 3–5 cm di drenaggio (argilla espansa) + rete separatrice + 8–15 cm di substrato ricco di humus e legno degradato + foglie secche di quercia.\n2. **Gradiente di umidità:** mantieni **1/3 sempre umido** (con muschio/sfagno) e **2/3 più asciutti**, essenziale per la respirazione branchiale degli isopodi.\n3. **Calcio & Millepiedi:** osso di seppia sempre presente; per i millepiedi (*Spirostreptus*) usa substrato forestale nutritivo e **mai fibra di cocco pura**.\n4. **Muffa bianca iniziale:** fisiologica nelle prime 2 settimane — migliora l’aerazione e inserisci collemboli + isopodi!`,
      matchedProducts: subProducts.length > 0 ? subProducts : undefined,
      detectedTopic: 'bioattivo_substrati',
      quickFollowUps: ['Quali piante sicure inserire?', 'Come sterilizzare legni e cortecce?'],
      poweredBy: 'local',
    };
  }

  if (hasAny(q, ['scorpione', 'scorpioni', 'heterometrus', 'pandinus', 'amblipigio', 'amblipigi', 'charinus', 'damon'])) {
    return {
      text: `Ecco i punti chiave su **Scorpioni forestali e Amblipigi**:\n\n• **Scorpioni forestali (*Heterometrus*, *Pandinus*):** 24–28°C, umidità 75–85%, 10–12 cm di substrato scavabile e rifugi in corteccia. Regola generale: chele grandi e coda sottile = veleno blando (ma sempre animali da osservazione!).\n• **Amblipigi (*Charinus*, *Damon*):** **completamente privi di veleno!** Servono superfici verticali ruvide con spazio libero sotto per mutare appesi, 22–26°C e umidità 75–85%.`,
      youtubeVideos: hasAny(q, ['charinus', 'amblipig']) ? pickUnshownVideo(['yt-charinus-acosta'], videos, shownVideoIds) : undefined,
      detectedTopic: 'scorpioni_amblipigi',
      quickFollowUps: ['Perché gli scorpioni brillano sotto UV?', 'Cosa mangiano?'],
      poweredBy: 'local',
    };
  }

  if (hasAny(q, ['mangia', 'cibo', 'alimentazione', 'grilli', 'blatte', 'dubia', 'tarme', 'calcio', 'd3', 'pappa', 'cgd', 'cricket cream', 'gut load'])) {
    return {
      text: `Principi nutrizionali chiave per **rettili e artropodi**:\n\n• **Gut-loading:** nutri gli insetti da pasto (*Dubia*, *Phoetalia*, grilli, locuste) 24–48h prima con verdure ricche di calcio (tarassaco, cicoria, carota).\n• **Calcio & D3 (rettili):** spolvera gli insetti con calcio puro nella maggior parte dei pasti, calcio+D3 (1×/sett. senza UVB, 1–2×/mese con UVB T5) e multivitaminico ogni 10–14 giorni.\n• **Pappa CGD / Cricket Cream:** 1 parte polvere + ~2 parti acqua fino a consistenza cremosa; mai omogeneizzati per neonati umani.\n• **Migali & Scorpioni:** nessun integratore; prede ≤ cefalotorace ogni 5–7 giorni (sling) o 10–14 giorni (adulti).`,
      youtubeVideos: hasAny(q, ['cricket cream', 'pappa', 'cgd']) ? pickUnshownVideo(['yt-cricket-cream'], videos, shownVideoIds) : undefined,
      detectedTopic: 'alimentazione_dieta',
      quickFollowUps: ['Perché la mia migale non mangia?', 'Come funziona la lampada UVB?'],
      poweredBy: 'local',
    };
  }

  if (hasAny(q, ['migale', 'migali', 'tarantola', 'tarantole', 'aracnide', 'aracnidi'])) {
    return {
      text: `Le basi essenziali per una **migale** in salute:\n\n• **Teca:** larghezza ~3× il legspan; per le terricole lascia al massimo 1,5× il legspan di spazio libero sopra il substrato per evitare cadute; per le arboricole sviluppo verticale + ventilazione incrociata.\n• **Clima & Acqua:** 22–26°C per la maggior parte delle specie e **ciotola d’acqua pulita** (mai spugne o gel!).\n• **Gestione:** 1 esemplare per teca, pasti proporzionati e zero disturbo in premuta/muta.`,
      detectedTopic: 'migali_generale',
      quickFollowUps: ['Differenza Nuovo vs Vecchio Mondo?', 'Come sessare una migale dalla muta?'],
      poweredBy: 'local',
    };
  }

  if (hasAny(q, ['geco', 'gechi', 'rettile', 'rettili'])) {
    return {
      text: `I **gechi** sono uno dei gruppi di rettili più affascinanti (oltre 1.500 specie nel mondo!):\n\n• **Terrestri aridi** (es. *Geco Leopardino*): hanno palpebre mobili, non si arrampicano sul vetro, amano punto caldo 28–32°C termostatato e 3 tane.\n• **Arboricoli tropicali** (es. *Crestato*, *Gargoyle*, *Chahoua*, *Geco Lutto*): zampe con lamelle adesive, 22–26°C, nebulizzazione serale e dieta mista CGD + insetti.\n\nDimmi pure su quale specie o aspetto (dieta, muta, UVB, comportamento) vuoi scendere nel dettaglio!`,
      detectedTopic: 'rettili_generale',
      quickFollowUps: ['Differenza tra geco leopardino e crestato', 'Come gestire UVB e calcio?'],
      poweredBy: 'local',
    };
  }

  // 15. Explicit YouTube video lookup ONLY when strongly matched and not already shown
  const strictVideo = findStrictMatchingVideo(q, videos, shownVideoIds, explicitVideoRequest);
  if (strictVideo.length > 0 && explicitVideoRequest) {
    return {
      text: `Ecco il video dedicato sul canale **@castrosexotics** che tratta proprio questo tema. Se vuoi approfondire un dettaglio tecnico qui in chat, chiedi pure.`,
      youtubeVideos: strictVideo,
      detectedTopic: 'youtube_guida',
      quickFollowUps: ['Quali specie avete per iniziare?', 'Come funzionano le spedizioni?'],
      poweredBy: 'local',
    };
  }

  // 16. Helpful conversational fallback for any animal/nature question not yet in the offline encyclopedia
  if (isAnimalOrSiteRelated(q)) {
    return {
      text: `Al momento sto rispondendo con la mia **memoria locale rapida** (senza Gemini API Key attiva sul server), quindi su questo dettaglio specifico non ho la scheda completa pronta. Posso comunque aiutarti subito su tutto il **catalogo Castro's Exotics** (migali, gechi, scorpioni, amblipigi, isopodi, millepiedi, blatte, substrati, terrari bioattivi, spedizioni e fiere) — oppure, attivando la chiave **Gemini 4 Neon** da *Dev Studio → Bot → Chatbot*, converso liberamente su qualsiasi specie animale.`,
      quickFollowUps: ['Cerco qualcosa di semplice per iniziare', 'Come preparo un terrario bioattivo?', 'Quanto costa la spedizione?'],
      poweredBy: 'local',
    };
  }

  // 17. Warm concise 17+ nudge
  return {
    text: `Sono **${botName}**, la mascotte di **Castro's Exotics**. Posso aiutarti con le specie in catalogo, la stabulazione, i substrati o informazioni su spedizioni e ordini — dimmi pure cosa ti serve.`,
    suggestInstagram: false,
    quickFollowUps: ['Cerco qualcosa di semplice per iniziare', 'Stabulazione geco leopardino', 'Quanto costa la spedizione?'],
    poweredBy: 'local',
  };
}
