export type MacroCategoryId =
  | 'rettili'
  | 'aracnidi'
  | 'artropodi'
  | 'acquatici'
  | 'starter-kit'
  | 'terraristica';

export type SubcategoryId =
  | 'ciliatus'
  | 'chahoua'
  | 'leopardini'
  | 'lugubris'
  | 'migali'
  | 'true-spiders'
  | 'scorpioni'
  | 'amblypygi'
  | 'isopodi'
  | 'millepiedi'
  | 'blatte-ornamentali'
  | 'poecilidi'
  | 'neocaridine'
  | 'kit-migali'
  | 'kit-phidippus'
  | 'kit-scorpioni'
  | 'substrati'
  | 'integratori'
  | 'piante';

export type CategoryId = 'all' | SubcategoryId;

export interface MacroCategoryMeta {
  id: MacroCategoryId;
  label: string;
  labelEn: string;
  tag: string;
  subtitle: string;
  subtitleEn: string;
  image: string;
}

export interface SubcategoryMeta {
  id: SubcategoryId;
  macroId: MacroCategoryId;
  label: string;
  labelEn: string;
  subtitle: string;
  subtitleEn: string;
  image: string;
}

export interface ProductVariant {
  id: string;
  label: string;
  price: number;
  compareAtPrice?: number;
}

export interface CareSpecs {
  temp: string;
  humidity: string;
  adultSize?: string;
  terrariumSize?: string;
  difficulty: 'Principiante' | 'Intermedio' | 'Esperto';
  habitat: string;
}

export type BreederSex = 'M' | 'F' | 'U';
export type BreederStatus = 'active' | 'sold' | 'archive';

export interface ManualParentRef {
  name: string;
  morph?: string;
  year?: string;
  lineage?: string;
  image?: string;
}

export interface PedigreeAncestor {
  breederId?: string;
  name: string;
  morph: string;
  year?: string;
  sex?: BreederSex;
  image?: string;
  notes?: string;
}

export interface ProductPedigree {
  code?: string;
  generationNote?: string;
  isParthenogenetic?: boolean;
  sireId?: string;
  dameId?: string;
  sire?: PedigreeAncestor;
  dame?: PedigreeAncestor;
  paternalGrandsire?: PedigreeAncestor;
  paternalGranddame?: PedigreeAncestor;
  maternalGrandsire?: PedigreeAncestor;
  maternalGranddame?: PedigreeAncestor;
}

export interface BreederSpecimen {
  id: string;
  code: string;
  name: string;
  scientificName: string;
  morph: string;
  sex: BreederSex;
  year: string;
  birthDate?: string;
  status?: BreederStatus;
  lineage: string;
  weight?: string;
  notes?: string;
  image: string;
  featured?: boolean;
  sireId?: string;
  dameId?: string;
  sireManual?: ManualParentRef;
  dameManual?: ManualParentRef;
}

export interface PairingParentSlot {
  breederId?: string;
  name: string;
  morph: string;
  year: string;
  lineage: string;
  image: string;
  notes?: string;
}

export type PairingStatus = 'pairing' | 'incubating' | 'expected' | 'planned';

export interface BreedingPair {
  id: string;
  code: string;
  year: number;
  title: string;
  scientificName: string;
  status: PairingStatus;
  goal: string;
  notes?: string;
  sire: PairingParentSlot;
  dame: PairingParentSlot;
}

export type GalleryCategoryId = 'allevamento' | 'fiere' | 'terrari';

export interface GalleryPhoto {
  id: string;
  title: string;
  category: GalleryCategoryId;
  location: string;
  date: string;
  caption: string;
  image: string;
  layout?: 'wide' | 'tall' | 'standard';
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  scientificName: string;
  macroCategory?: MacroCategoryId;
  category: SubcategoryId;
  categoryLabel: string;
  price: number;
  compareAtPrice?: number;
  image: string;
  gallery?: string[];
  badges: string[];
  isVertebrate: boolean;
  shippable: boolean;
  status: 'available' | 'preorder' | 'incoming';
  shortDescription: string;
  description: string;
  lineage?: string;
  pedigree?: ProductPedigree;
  care?: CareSpecs;
  variants?: ProductVariant[];
  featured?: boolean;
}

export interface FairEvent {
  id: string;
  name: string;
  date: string;
  location: string;
  status: 'open' | 'soon' | 'international';
  highlight?: boolean;
  description: string;
}

export interface ReviewItem {
  id: string;
  author: string;
  rating: number;
  date: string;
  text: string;
  verifiedItem: string;
}

export const BRAND_INFO = {
  name: "Castro's Exotics",
  tagline: 'Breeding your dreams.',
  pillars: ['Selezione', 'Qualità', 'Purezza'] as const,
  yearsExperience: 12,
  rating: 4.9,
  reviewsCount: 7,
  emailOrders: 'castrosexotics@gmail.com',
  whatsappNumber: '+39 388 998 6430',
  whatsappDigits: '393889986430',
  address: 'Rimini, Italia',
  pickupNote: 'Ritiro a mano in sede zona Rimini esclusivamente su appuntamento',
  socials: {
    instagram: 'https://www.instagram.com/castro.exotics/',
    youtube: 'https://www.youtube.com/@castrosexotics',
    tiktok: 'https://www.tiktok.com/@castrosexotics',
    facebook: 'https://www.facebook.com/profile.php?id=61550964282556&locale=it_IT',
  },
  shipping: {
    flatRate: 15,
    freeThreshold: 100,
    minOrder: 25,
    days: 'Lunedì e Martedì',
    lagMinTemp: 18,
    lagMaxTemp: 26,
    depositPercent: 50,
    installmentMin: 300,
  },
};

export const MACRO_CATEGORIES: MacroCategoryMeta[] = [
  {
    id: 'rettili',
    label: 'Rettili',
    labelEn: 'Reptiles',
    tag: 'HOLDBACK & BREEDERS',
    subtitle: 'Gechi selezionati da linee europee: colori intensi e genetica documentata',
    subtitleEn: 'Selected geckos from top European bloodlines with documented genetics',
    image: '/assets/products/chahoua-red.jpg',
  },
  {
    id: 'aracnidi',
    label: 'Aracnidi',
    labelEn: 'Arachnids',
    tag: 'MIGALI, SCORPIONI & RAGNI',
    subtitle: 'Migali CB, True Spiders, scorpioni forestali e amblipigi d’allevamento',
    subtitleEn: 'Captive-bred tarantulas, true spiders, forest scorpions and whip spiders',
    image: '/assets/banner-arthropods.jpg',
  },
  {
    id: 'artropodi',
    label: 'Artropodi',
    labelEn: 'Arthropods',
    tag: 'BIOATTIVO & COLLEZIONE',
    subtitle: 'Isopodi da collezione, millepiedi giganti e blatte ornamentali CB',
    subtitleEn: 'Collector isopods, giant millipedes and ornamental captive-bred roaches',
    image: '/assets/products/cubaris-papaya.webp',
  },
  {
    id: 'acquatici',
    label: 'Animali Acquatici',
    labelEn: 'Aquatic Animals',
    tag: 'LINEE D’ACQUA DOLCE',
    subtitle: 'Poecilidi selezionati e Neocaridine d’acqua dolce per acquari piantumati',
    subtitleEn: 'Selected freshwater Poeciliids and Neocaridina shrimp for planted tanks',
    image: '/assets/categories/poecilidi.jpg',
  },
  {
    id: 'starter-kit',
    label: 'Starter Kit',
    labelEn: 'Starter Kits',
    tag: 'PRONTI PER INIZIARE',
    subtitle: 'Set completi e chiavi in mano per iniziare in sicurezza con migali, ragni saltatori e scorpioni',
    subtitleEn: 'Turnkey beginner setups for tarantulas, jumping spiders and scorpions',
    image: '/assets/products/kit-tarantola.png',
  },
  {
    id: 'terraristica',
    label: 'Terraristica, Piante & Accessori',
    labelEn: 'Terrariums, Plants & Care',
    tag: 'FORMULA CASTRO’S',
    subtitle: 'Substrati naturali, sfondi modellabili, integratori bioattivi e piante per terrari',
    subtitleEn: 'Artisan substrates, clay walls, bioactive leaf litter, calcium and terrarium plants',
    image: '/assets/categories/piante.jpg',
  },
];

export const CATEGORIES: {
  id: CategoryId;
  macroId?: MacroCategoryId;
  label: string;
  labelEn: string;
  subtitle: string;
  image?: string;
}[] = [
  { id: 'all', label: 'Tutto il Catalogo', labelEn: 'Full Catalog', subtitle: 'Tutti gli esemplari e i prodotti' },
  { id: 'ciliatus', macroId: 'rettili', label: 'Ciliatus', labelEn: 'Crested Geckos', subtitle: 'Correlophus ciliatus e gechi arboricoli della Nuova Caledonia', image: '/assets/hero-gecko-red-bicolor-natural.jpg' },
  { id: 'chahoua', macroId: 'rettili', label: 'Chahoua', labelEn: 'Chahoua Geckos', subtitle: 'Mniarogekko chahoua Grande Terre & Pine Island da linee europee', image: '/assets/products/chahoua-red.jpg' },
  { id: 'leopardini', macroId: 'rettili', label: 'Leopardini', labelEn: 'Leopard Geckos', subtitle: 'Eublepharis macularius Black Night e linee dark selezionate', image: '/assets/products/black-night-male.jpg' },
  { id: 'lugubris', macroId: 'rettili', label: 'Lugubris', labelEn: 'Mourning Geckos', subtitle: 'Lepidodactylus lugubris sociali e partenogenetici per bioattivi', image: '/assets/products/lugubris.jpg' },
  { id: 'migali', macroId: 'aracnidi', label: 'Migali / Tarantole', labelEn: 'Tarantulas', subtitle: 'Migali nate in cattività per neofiti e collezionisti', image: '/assets/products/grammostola.jpg' },
  { id: 'true-spiders', macroId: 'aracnidi', label: 'True Spiders', labelEn: 'True Spiders', subtitle: 'Ragni saltatori e specie araneomorfe selezionate', image: '/assets/categories/true-spiders.jpg' },
  { id: 'scorpioni', macroId: 'aracnidi', label: 'Scorpioni', labelEn: 'Scorpions', subtitle: 'Scorpioni forestali CB robusti e affascinanti', image: '/assets/products/heterometrus.jpg' },
  { id: 'amblypygi', macroId: 'aracnidi', label: 'Amblypygi', labelEn: 'Whip Spiders', subtitle: 'Predatori notturni privi di veleno nati in cattività', image: '/assets/products/charinus.jpg' },
  { id: 'isopodi', macroId: 'artropodi', label: 'Isopodi', labelEn: 'Isopods', subtitle: 'Colonie Cubaris, Armadillidium e spazzini bioattivi', image: '/assets/products/cubaris-papaya.webp' },
  { id: 'millepiedi', macroId: 'artropodi', label: 'Millepiedi', labelEn: 'Millipedes', subtitle: 'Spirostreptus e diplopodi detritivori pacifici CB', image: '/assets/products/spirostreptus.webp' },
  { id: 'blatte-ornamentali', macroId: 'artropodi', label: 'Blatte Ornamentali', labelEn: 'Ornamental Roaches', subtitle: 'Colonie ornamentali e specie selezionate d’allevamento', image: '/assets/products/gyna.webp' },
  { id: 'poecilidi', macroId: 'acquatici', label: 'Poecilidi', labelEn: 'Poeciliids', subtitle: 'Guppy, Endler e linee selezionate d’acqua dolce', image: '/assets/categories/poecilidi.jpg' },
  { id: 'neocaridine', macroId: 'acquatici', label: 'Neocaridine', labelEn: 'Neocaridina Shrimp', subtitle: 'Caridine nane d’acqua dolce in linee cromatiche pure', image: '/assets/categories/neocaridine.jpg' },
  { id: 'kit-migali', macroId: 'starter-kit', label: 'Starter Kit Migali', labelEn: 'Tarantula Starter Kits', subtitle: 'Teca, substrato, arredi e guida pronti all’uso per migali', image: '/assets/products/kit-tarantola.png' },
  { id: 'kit-phidippus', macroId: 'starter-kit', label: 'Starter Kit Ragni Saltatori', labelEn: 'Jumping Spider Kits', subtitle: 'Terrario verticale completo per Phidippus regius', image: '/assets/products/kit-phidippus.png' },
  { id: 'kit-scorpioni', macroId: 'starter-kit', label: 'Starter Kit Scorpioni', labelEn: 'Scorpion Starter Kits', subtitle: 'Set completo dedicato a scorpioni forestali CB', image: '/assets/products/kit-scorpione.png' },
  { id: 'substrati', macroId: 'terraristica', label: 'Substrati & Sfondi', labelEn: 'Substrates & Backgrounds', subtitle: 'Miscele naturali artigianali e sfondi spalmabili bioattivi', image: '/assets/products/sfondo-bioattivo.png' },
  { id: 'integratori', macroId: 'terraristica', label: 'Integratori & Bioattivo', labelEn: 'Supplements & Leaf Litter', subtitle: 'Ossa di seppia naturali, foglie di quercia e micro-arredi', image: '/assets/products/foglie-quercia.avif' },
  { id: 'piante', macroId: 'terraristica', label: 'Piante', labelEn: 'Plants', subtitle: 'Bromelie, Pothos, Fittonia e botaniche sicure per terrari', image: '/assets/categories/piante.jpg' },
];

export const SUBCATEGORY_TO_MACRO: Record<SubcategoryId, MacroCategoryId> = {
  ciliatus: 'rettili',
  chahoua: 'rettili',
  leopardini: 'rettili',
  lugubris: 'rettili',
  migali: 'aracnidi',
  'true-spiders': 'aracnidi',
  scorpioni: 'aracnidi',
  amblypygi: 'aracnidi',
  isopodi: 'artropodi',
  millepiedi: 'artropodi',
  'blatte-ornamentali': 'artropodi',
  poecilidi: 'acquatici',
  neocaridine: 'acquatici',
  'kit-migali': 'starter-kit',
  'kit-phidippus': 'starter-kit',
  'kit-scorpioni': 'starter-kit',
  substrati: 'terraristica',
  integratori: 'terraristica',
  piante: 'terraristica',
};

export function getProductMacroId(product: Pick<Product, 'macroCategory' | 'category'>): MacroCategoryId {
  return product.macroCategory ?? SUBCATEGORY_TO_MACRO[product.category] ?? 'terraristica';
}

export const PRODUCTS: Product[] = [
  {
    id: 'auriculatus-red-stripe-2024',
    slug: 'red-stripe-red-base-maschio-2024',
    name: 'Red Stripe Red Base — Maschio 2024',
    scientificName: 'Rhacodactylus auriculatus',
    macroCategory: 'rettili',
    category: 'ciliatus',
    categoryLabel: 'Ciliatus',
    price: 1500,
    image: '/assets/products/auriculatus-red.jpg',
    badges: ['HOLDBACK QUALITY', 'SOLO RITIRO / FIERA'],
    isVertebrate: true,
    shippable: false,
    status: 'available',
    featured: true,
    shortDescription:
      'Maschio riproduttore 2024 ad altissima saturazione rossa su base red, struttura imponente e genetica selezionata.',
    description:
      'Esemplare maschio CB 2024 di Rhacodactylus auriculatus con pattern Red Stripe continuo su base rossa profonda. Alimentato con pappa completa premium e insetti spolverati. Disponibile pagamento a rate con saldo alla consegna a mano in sede (Rimini) o nelle principali fiere italiane ed europee.',
    lineage: 'Linea Europea Selezionata — Alta Saturazione Red Base',
    care: {
      temp: '22°C – 26°C',
      humidity: '60% – 75%',
      difficulty: 'Principiante',
      habitat: 'Arboreo / Terrario Verticale',
    },
  },
  {
    id: 'black-night-mack-snow-2025',
    slug: 'black-night-mack-snow-maschio-2025',
    name: 'Black Night Mack Snow — Maschio 2025',
    scientificName: 'Eublepharis macularius',
    macroCategory: 'rettili',
    category: 'leopardini',
    categoryLabel: 'Leopardini',
    price: 950,
    image: '/assets/products/black-night-male.jpg',
    badges: ['LINEA ZUURMOND', 'CONSEGNA IN FIERA'],
    isVertebrate: true,
    shippable: false,
    status: 'available',
    featured: true,
    shortDescription:
      'Geco leopardino maschio 2025 Black Night Mack Snow da linea certificata Ferdinand Zuurmond. Pigmentazione scurissima.',
    description:
      'Esemplare CB 2025 proveniente dal nostro programma di selezione Black Night (sangue Ferdinand Zuurmond). Contrasto eccezionale tra melanismo profondo e influenza Mack Snow. Prenotabile con caparra o piano rateale e ritiro a mano a Verona Reptiles, Squamata o in sede.',
    lineage: 'Ferdinand Zuurmond Bloodline — Pure Black Night Project',
    care: {
      temp: '28°C – 32°C (spot)',
      humidity: '35% – 45%',
      difficulty: 'Principiante',
      habitat: 'Terricolo Arido',
    },
  },
  {
    id: 'chahoua-gt-high-red-2025',
    slug: 'baby-chahoua-gt-high-red',
    name: 'Baby Chahoua GT High Red (BxC04-25)',
    scientificName: 'Mniarogekko chahoua',
    macroCategory: 'rettili',
    category: 'chahoua',
    categoryLabel: 'Chahoua',
    price: 300,
    compareAtPrice: 400,
    image: '/assets/products/chahoua-red.jpg',
    badges: ['OFFERTA -25%', 'HOLDBACK QUALITY'],
    isVertebrate: true,
    shippable: false,
    status: 'available',
    featured: true,
    shortDescription:
      'Grande Terre High Red codice BxC04-25, potenziale cromatico eccezionale da riproduttori top europei.',
    description:
      'Baby CB 2025 di Mniarogekko chahoua Grande Terre linea High Red. Già avviato su dieta mista CGD e piccoli insetti. Genetica proveniente da linee selezionate Rose Pink / Mooncake / Egzo City. Consegna a mano in sede o prenotazione per le prossime fiere.',
    lineage: 'Grande Terre High Red — Linee Rose Pink / Egzo City',
    care: {
      temp: '22°C – 25°C',
      humidity: '65% – 80%',
      difficulty: 'Intermedio',
      habitat: 'Arboreo Foresta Pluviale',
    },
  },
  {
    id: 'black-night-femmina-2025',
    slug: 'black-night-femmina-2025',
    name: 'Black Night — Femmina 2025',
    scientificName: 'Eublepharis macularius',
    macroCategory: 'rettili',
    category: 'leopardini',
    categoryLabel: 'Leopardini',
    price: 300,
    image: '/assets/products/black-night-female.jpg',
    badges: ['CONSEGNA IN FIERA', 'CB 2025'],
    isVertebrate: true,
    shippable: false,
    status: 'available',
    featured: false,
    shortDescription:
      'Femmina CB 2025 Black Night sana, vorace e già perfettamente avviata. Ideale per progetti riproduttivi dark.',
    description:
      'Femmina di geco leopardino Black Night nata nel nostro allevamento nel 2025. Ottima struttura, coda piena e pigmentazione scura omogenea in ulteriore intensificazione con la crescita. Consegna a mano o prenotazione in fiera.',
    lineage: 'Castro’s Exotics Black Night Selection',
    care: {
      temp: '28°C – 32°C (spot)',
      humidity: '35% – 45%',
      difficulty: 'Principiante',
      habitat: 'Terricolo Arido',
    },
  },
  {
    id: 'lepidodactylus-lugubris-2025',
    slug: 'lepidodactylus-lugubris-baby-2025',
    name: 'Lepidodactylus lugubris Baby 2025',
    scientificName: 'Lepidodactylus lugubris',
    macroCategory: 'rettili',
    category: 'lugubris',
    categoryLabel: 'Lugubris',
    price: 20,
    image: '/assets/products/lugubris.jpg',
    badges: ['PARTENOGENETICO', 'BIOATTIVO'],
    isVertebrate: true,
    shippable: false,
    status: 'available',
    shortDescription:
      'Geco lutto CB 2025, specie sociale e partenogenetica perfetta per terrari tropicali piantumati.',
    description:
      'Piccoli gechi arboricoli notturni e vocali, facili da gestire in piccoli gruppi all’interno di terrari bioattivi ben piantumati. Si nutrono di pappa per gechi e drosofile. Solo ritiro a mano in sede o in fiera.',
    care: {
      temp: '22°C – 26°C',
      humidity: '70% – 85%',
      difficulty: 'Principiante',
      habitat: 'Arboreo Tropicale',
    },
    variants: [
      { id: '1x', label: '1 Esemplare', price: 20 },
      { id: '2x', label: '2 Esemplari', price: 35 },
    ],
  },
  {
    id: 'grammostola-pulchripes-3fh',
    slug: 'grammostola-pulchripes-3fh',
    name: 'Grammostola pulchripes 3fh',
    scientificName: 'Grammostola pulchripes',
    macroCategory: 'aracnidi',
    category: 'migali',
    categoryLabel: 'Migali / Tarantole',
    price: 20,
    image: '/assets/products/grammostola.jpg',
    badges: ['SPEDIZIONE 24/48H', 'TOP NEOFITI'],
    isVertebrate: false,
    shippable: true,
    status: 'available',
    featured: true,
    shortDescription:
      'Chaco Golden Knee 3ª muta CB. Una delle migali più docili, longeve e scenografiche per iniziare.',
    description:
      'Spiderling 3fh nato in cattività di Grammostola pulchripes, celebre per le striature dorate sulle zampe e il temperamento calmo. Perfetta sia per neofiti sia per collezionisti. Spedizione tracciata 24/48h in box termico.',
    care: {
      temp: '22°C – 26°C',
      humidity: '55% – 65%',
      difficulty: 'Principiante',
      habitat: 'Terricolo Semi-Arido',
    },
  },
  {
    id: 'lasiodora-parahybana-3-4fh',
    slug: 'lasiodora-parahybana-3-4fh',
    name: 'Lasiodora parahybana 3/4fh',
    scientificName: 'Lasiodora parahybana',
    macroCategory: 'aracnidi',
    category: 'migali',
    categoryLabel: 'Migali / Tarantole',
    price: 10,
    image: '/assets/products/lasiodora.jpg',
    badges: ['SPEDIZIONE 24/48H', 'CRESCITA RAPIDA'],
    isVertebrate: false,
    shippable: true,
    status: 'available',
    featured: true,
    shortDescription:
      'Salmon Pink Birdeater 3/4fh. Tra le migali più grandi al mondo, voracissima e dalla crescita impressionante.',
    description:
      'Giovane esemplare 3/4fh di Lasiodora parahybana. Da adulta raggiunge dimensioni monumentali (oltre 20 cm di legspan) con eleganti setole rosate. Specie robusta e gratificante da osservare.',
    care: {
      temp: '23°C – 27°C',
      humidity: '65% – 75%',
      difficulty: 'Principiante',
      habitat: 'Terricolo Foresta',
    },
  },
  {
    id: 'heterometrus-silenus-cb2025',
    slug: 'heterometrus-silenus-2-3fh-cb2025',
    name: 'Heterometrus silenus 2/3fh CB2025',
    scientificName: 'Heterometrus silenus',
    macroCategory: 'aracnidi',
    category: 'scorpioni',
    categoryLabel: 'Scorpioni',
    price: 15,
    image: '/assets/products/heterometrus.jpg',
    badges: ['SPEDIZIONE 24/48H', 'CB 2025'],
    isVertebrate: false,
    shippable: true,
    status: 'available',
    featured: true,
    shortDescription:
      'Scorpione gigante delle foreste asiatiche nato in cattività nel 2025. Livrea nero lucido bluastro.',
    description:
      'Esemplare CB 2025 (2ª/3ª muta) di Heterometrus silenus. Scorpione imponente dalle chele possenti e dal veleno blando, ideale per terrari forestali umidi con substrato profondo per scavare.',
    care: {
      temp: '24°C – 28°C',
      humidity: '75% – 85%',
      difficulty: 'Principiante',
      habitat: 'Fossorio Foresta Pluviale',
    },
  },
  {
    id: 'charinus-acosta-1-2fh',
    slug: 'charinus-acosta-1-2fh',
    name: 'Charinus acosta 1/2fh',
    scientificName: 'Charinus acosta',
    macroCategory: 'aracnidi',
    category: 'amblypygi',
    categoryLabel: 'Amblypygi',
    price: 15,
    image: '/assets/products/charinus.jpg',
    badges: ['SPEDIZIONE 24/48H', 'AMBLYPYGI RARO'],
    isVertebrate: false,
    shippable: true,
    status: 'available',
    shortDescription:
      'Piccolo amblipigio partenogenetico cubano: completamente innocuo, privo di veleno, affascinante da allevare.',
    description:
      'Charinus acosta è una specie di amblipigio di piccole dimensioni, riprodotta in cattività, che si riproduce per partenogenesi. Richiede spazi compatti con cortecce verticali e buona umidità costante.',
    care: {
      temp: '22°C – 26°C',
      humidity: '75% – 85%',
      difficulty: 'Intermedio',
      habitat: 'Corticale / Umido',
    },
    variants: [
      { id: '1x', label: '1 Esemplare', price: 15 },
      { id: '3x', label: '3 Esemplari', price: 35 },
      { id: '5x', label: '5 Esemplari', price: 50 },
    ],
  },
  {
    id: 'cubaris-murina-papaya',
    slug: 'cubaris-murina-papaya',
    name: 'Cubaris murina "Papaya" (10 Esemplari)',
    scientificName: 'Cubaris murina',
    macroCategory: 'artropodi',
    category: 'isopodi',
    categoryLabel: 'Isopodi',
    price: 20,
    image: '/assets/products/cubaris-papaya.webp',
    badges: ['SPEDIZIONE 24/48H', 'BEST SELLER'],
    isVertebrate: false,
    shippable: true,
    status: 'available',
    featured: true,
    shortDescription:
      'Colonia da 10 esemplari del ricercato morph rosa-pesca "Papaya". Prolifici e perfetti per display o bioattivi.',
    description:
      'Uno dei Cubaris più apprezzati e facili da riprodurre: la varietà "Papaya" sfoggia una tonalità rosata-albicocca delicatissima. Ottima come specie da collezione e come spazzino in terrari tropicali umidi.',
    care: {
      temp: '21°C – 26°C',
      humidity: '70% – 85%',
      difficulty: 'Principiante',
      habitat: 'Bioattivo Tropicale',
    },
  },
  {
    id: 'armadillidium-maculatum',
    slug: 'armadillidium-maculatum',
    name: 'Armadillidium maculatum "Zebra" (12 Esemplari)',
    scientificName: 'Armadillidium maculatum',
    macroCategory: 'artropodi',
    category: 'isopodi',
    categoryLabel: 'Isopodi',
    price: 15,
    image: '/assets/products/maculatum.jpg',
    badges: ['SPEDIZIONE 24/48H', 'ICONICO'],
    isVertebrate: false,
    shippable: true,
    status: 'available',
    shortDescription:
      'Il classico isopod "Zebra" a bande bianche e nere ad alto contrasto. Diurno, attivo e resistente.',
    description:
      'Colonia starter da 12 esemplari di Armadillidium maculatum. Estremamente visibili anche durante il giorno, apprezzano un gradiente di umidità, foglie secche di quercia e osso di seppia sempre disponibile.',
    care: {
      temp: '18°C – 24°C',
      humidity: '55% – 70%',
      difficulty: 'Principiante',
      habitat: 'Mediterraneo / Bioattivo',
    },
  },
  {
    id: 'armadillidium-gestroi',
    slug: 'armadillidium-gestroi',
    name: 'Armadillidium gestroi (12 Esemplari)',
    scientificName: 'Armadillidium gestroi',
    macroCategory: 'artropodi',
    category: 'isopodi',
    categoryLabel: 'Isopodi',
    price: 15,
    image: '/assets/products/gestroi.jpg',
    badges: ['SPEDIZIONE 24/48H', 'TAGLIA LARGE'],
    isVertebrate: false,
    shippable: true,
    status: 'available',
    shortDescription:
      'Isopode gigante nero con macchie giallo vivo, robusto e molto appariscente nei terrari naturalistici.',
    description:
      'Specie di grandi dimensioni dall’inconfondibile livrea nera e gialla. Molto resistente e facile da allevare su substrato bioattivo ricco di legno bianco marcio e lettiera di quercia.',
    care: {
      temp: '18°C – 25°C',
      humidity: '60% – 75%',
      difficulty: 'Principiante',
      habitat: 'Bosco Temperato / Bioattivo',
    },
  },
  {
    id: 'porcellionides-pruinosus-orange',
    slug: 'porcellionides-pruinosus-orange',
    name: 'Porcellionides pruinosus "Orange" (15 Esemplari)',
    scientificName: 'Porcellionides pruinosus',
    macroCategory: 'artropodi',
    category: 'isopodi',
    categoryLabel: 'Isopodi',
    price: 10,
    image: '/assets/products/pruinosus-orange.jpg',
    badges: ['SPEDIZIONE 24/48H', 'CLEAN-UP CREW'],
    isVertebrate: false,
    shippable: true,
    status: 'available',
    shortDescription:
      'La clean-up crew definitiva: veloci, instancabili spazzini e dal vibrante colore arancio polvere.',
    description:
      'Colonia da 15 individui di Porcellionides pruinosus "Powder Orange". Si adattano a un’ampia gamma di terrari bioattivi (da gechi crestati a rettili semi-aridi) mantenendo il substrato pulito da residui organici.',
    care: {
      temp: '20°C – 28°C',
      humidity: '50% – 80%',
      difficulty: 'Principiante',
      habitat: 'Universale Bioattivo',
    },
  },
  {
    id: 'spirostreptus-sp1-cb',
    slug: 'spirostreptus-sp-1-cb',
    name: 'Spirostreptus sp. 1 (CB) x5 Mix',
    scientificName: 'Spirostreptus sp. 1',
    macroCategory: 'artropodi',
    category: 'millepiedi',
    categoryLabel: 'Millepiedi',
    price: 25,
    image: '/assets/products/spirostreptus.webp',
    badges: ['SPEDIZIONE 24/48H', 'MILLEPIEDI CB'],
    isVertebrate: false,
    shippable: true,
    status: 'available',
    shortDescription:
      'Gruppo di 5 millepiedi CB di taglia mista, pacifici detritivori ideali per terrari forestali.',
    description:
      'Millepiedi africani nati in cattività, caratterizzati da corpo elegante e comportamento docile. Fondamentale fornire almeno 10 cm del nostro Substrato Bioattivo ricco di foglie di quercia e legno decomposto.',
    care: {
      temp: '21°C – 26°C',
      humidity: '70% – 80%',
      difficulty: 'Principiante',
      habitat: 'Terricolo Forestale Profondo',
    },
  },
  {
    id: 'phoetalia-pallida',
    slug: 'phoetalia-pallida',
    name: 'Phoetalia pallida (15 Esemplari Mix)',
    scientificName: 'Phoetalia pallida',
    macroCategory: 'artropodi',
    category: 'blatte-ornamentali',
    categoryLabel: 'Blatte Ornamentali',
    price: 5,
    image: '/assets/products/phoetalia.jpg',
    badges: ['SPEDIZIONE 24/48H', 'CIBO VIVO'],
    isVertebrate: false,
    shippable: true,
    status: 'available',
    shortDescription:
      'Blatta morbida e velocissima a riprodursi, eccellente preda nutriente per migali, mantidi e piccoli gechi.',
    description:
      'Colonia starter da 15 esemplari taglia mix di Phoetalia pallida. Esoscheletro sottile e altissima appetibilità per anfibi, piccoli rettili e spiderling.',
    care: {
      temp: '24°C – 28°C',
      humidity: '55% – 70%',
      difficulty: 'Principiante',
      habitat: 'Box Allevamento Cibo Vivo',
    },
  },
  {
    id: 'gyna-caffrorum',
    slug: 'gyna-caffrorum',
    name: 'Gyna caffrorum (10 Esemplari Mix)',
    scientificName: 'Gyna caffrorum',
    macroCategory: 'artropodi',
    category: 'blatte-ornamentali',
    categoryLabel: 'Blatte Ornamentali',
    price: 10,
    image: '/assets/products/gyna.webp',
    badges: ['SPEDIZIONE 24/48H', 'BLATTA ORNAMENTALE'],
    isVertebrate: false,
    shippable: true,
    status: 'available',
    shortDescription:
      'Chrome Roach: splendida blatta ornamentale dai riflessi metallici e pattern bianco-nero, perfetta anche come feeder.',
    description:
      'Gruppo da 10 esemplari taglia mix di Gyna caffrorum. Le ninfe vivono scavando nel substrato, mentre gli adulti mostrano una colorazione brillante e ricercata dagli appassionati di blattoidei.',
    care: {
      temp: '24°C – 28°C',
      humidity: '65% – 75%',
      difficulty: 'Principiante',
      habitat: 'Substrato Torboso Umido',
    },
  },
  {
    id: 'substrato-aracnidi-1kg',
    slug: 'substrato-per-aracnidi-1kg',
    name: 'Substrato Professionale per Aracnidi (1 kg)',
    scientificName: "Castro's Professional Blend",
    macroCategory: 'terraristica',
    category: 'substrati',
    categoryLabel: 'Substrati & Sfondi',
    price: 8,
    image: '/assets/products/sub-aracnidi.png',
    badges: ['FORMULA CASTRO’S', 'SPEDIZIONE 24/48H'],
    isVertebrate: false,
    shippable: true,
    status: 'available',
    featured: true,
    shortDescription:
      'Miscela bilanciata anti-muffa ad alta tenuta di scavo per migali fossorie, terricole e scorpioni.',
    description:
      'Formulato e testato direttamente nei nostri terrari di allevamento. Garantisce ritenzione idrica modulabile, stabilità strutturale per gallerie stabili e totale assenza di pesticidi o concimi chimici.',
  },
  {
    id: 'sfondo-spalmabile-bioattivo-1kg',
    slug: 'sfondo-spalmabile-bioattivo-1kg',
    name: 'Sfondo Spalmabile per Terrari Bioattivi (1 kg)',
    scientificName: 'Natural Clay & Fiber Wall',
    macroCategory: 'terraristica',
    category: 'substrati',
    categoryLabel: 'Substrati & Sfondi',
    price: 10,
    image: '/assets/products/sfondo-bioattivo.png',
    badges: ['FORMULA CASTRO’S', 'BIOATTIVO'],
    isVertebrate: false,
    shippable: true,
    status: 'available',
    featured: true,
    shortDescription:
      'Composto naturale modellabile per creare pareti rocciose e forestali traspiranti dove attecchiscono muschi e piante epifite.',
    description:
      'Basta reidratare con acqua fino a consistenza cremosa e applicare sulle pareti del terrario. Perfetto per terrari tropicali di gechi crestati, rane, mantidi e aracnidi arboricoli.',
  },
  {
    id: 'substrato-incubazione-rettili',
    slug: 'substrato-incubazione-rettili-professionale',
    name: 'Substrato di Incubazione Rettili Professionale',
    scientificName: 'High-Yield Incubation Medium',
    macroCategory: 'terraristica',
    category: 'substrati',
    categoryLabel: 'Substrati & Sfondi',
    price: 10,
    image: '/assets/products/sub-incubazione.png',
    badges: ['LINEA BREEDER', 'SPEDIZIONE 24/48H'],
    isVertebrate: false,
    shippable: true,
    status: 'available',
    featured: true,
    shortDescription:
      'Il medium che usiamo ogni stagione per schiudere le nostre uova di Rhacodactylus, Mniarogekko ed Eublepharis.',
    description:
      'Mantiene umidità costante senza ristagni a diretto contatto con il guscio, riducendo drasticamente il rischio di muffe durante i mesi di incubazione.',
  },
  {
    id: 'substrato-bioattivo-isopodi-1kg',
    slug: 'substrato-bioattivo-isopodi-millepiedi-1kg',
    name: 'Substrato Bioattivo Isopodi, Coleotteri & Millepiedi (1 kg)',
    scientificName: 'Nutrient-Rich Forest Floor',
    macroCategory: 'terraristica',
    category: 'substrati',
    categoryLabel: 'Substrati & Sfondi',
    price: 8,
    image: '/assets/products/sub-bioattivo.png',
    badges: ['FORMULA CASTRO’S', 'RICCO DI CALCIO'],
    isVertebrate: false,
    shippable: true,
    status: 'available',
    shortDescription:
      'Miscela nutritiva completa con fibra vegetale, humus forestale, legno degradato e minerali essenziali.',
    description:
      'Ideale per far esplodere le colonie di Cubaris, Armadillidium, Porcellio e per il corretto sviluppo di larve di coleotteri e millepiedi.',
  },
  {
    id: 'starter-kit-tarantola',
    slug: 'starter-kit-tarantola',
    name: 'Starter Kit Tarantola Completo',
    scientificName: 'All-in-One Arachnid Setup',
    macroCategory: 'starter-kit',
    category: 'kit-migali',
    categoryLabel: 'Starter Kit Migali',
    price: 25,
    image: '/assets/products/kit-tarantola.png',
    badges: ['IN ARRIVO', 'KIT COMPLETO'],
    isVertebrate: false,
    shippable: true,
    status: 'incoming',
    shortDescription:
      'Tutto l’occorrente per avviare la tua prima migale: teca aerata, substrato Castro’s, rifugio in sughero e specie opzionale.',
    description:
      'Kit studiato da Alessandro Castro per accompagnare i neofiti con la massima sicurezza e il nostro supporto post-vendita a vita. Scegli solo il kit oppure abbinalo a una delle specie selezionate.',
    variants: [
      { id: 'only-kit', label: 'Solo Starter Kit', price: 25 },
      { id: 'geniculata', label: 'Kit + A. geniculata', price: 55 },
      { id: 'gbb', label: 'Kit + C. cyaneopubescens', price: 75 },
      { id: 'immanis', label: 'Kit + X. immanis', price: 100 },
    ],
  },
  {
    id: 'starter-kit-phidippus',
    slug: 'starter-kit-phidippus',
    name: 'Starter Kit Phidippus (Ragno Saltatore)',
    scientificName: 'Phidippus regius "Bahamas"',
    macroCategory: 'starter-kit',
    category: 'kit-phidippus',
    categoryLabel: 'Starter Kit Ragni Saltatori',
    price: 50,
    image: '/assets/products/kit-phidippus.png',
    badges: ['IN ARRIVO', 'ARBORICOLO'],
    isVertebrate: false,
    shippable: true,
    status: 'incoming',
    shortDescription:
      'Terrario verticale dedicato ai ragni saltatori con arredi magnetici, substrato e opzione Phidippus regius "Bahamas".',
    description:
      'Un micro-habitat verticale studiato per il comportamento arboricolo e diurno dei Phidippus, con ventilazione incrociata anti-condensa e apertura sicura che non distrugge la tana superiore.',
    variants: [
      { id: 'kit', label: 'Solo Starter Kit Verticale', price: 50 },
      { id: 'with-spider', label: 'Kit + Phidippus regius "Bahamas"', price: 75 },
    ],
  },
  {
    id: 'ossa-di-seppia',
    slug: 'ossa-di-seppia',
    name: 'Ossa di Seppia Naturali (Integratore Calcio)',
    scientificName: 'Natural Calcium Source',
    macroCategory: 'terraristica',
    category: 'integratori',
    categoryLabel: 'Integratori & Bioattivo',
    price: 5,
    image: '/assets/products/ossa-seppia.jpg',
    badges: ['SPEDIZIONE 24/48H', 'ESSENZIALE'],
    isVertebrate: false,
    shippable: true,
    status: 'available',
    shortDescription:
      'Fonte di calcio puro al 100% indispensabile per la muta di isopodi, millepiedi e chiocciole giganti.',
    description:
      'Ossa di seppia selezionate e lavate, pronte da posizionare intere o sbriciolate nei box bioattivi per garantire un apporto costante di carbonato di calcio.',
    variants: [
      { id: 'bag', label: 'Sacchetto Medio', price: 5 },
      { id: '1kg', label: 'Formato Allevatore (1 kg)', price: 30 },
    ],
  },
  {
    id: 'foglie-quercia-4l',
    slug: 'foglie-secche-di-quercia-4l',
    name: 'Foglie Secche di Quercia 4L',
    scientificName: 'Quercus sp. — Leaf Litter',
    macroCategory: 'terraristica',
    category: 'integratori',
    categoryLabel: 'Integratori & Bioattivo',
    price: 4,
    image: '/assets/products/foglie-quercia.avif',
    badges: ['SPEDIZIONE 24/48H', 'BIOATTIVO'],
    isVertebrate: false,
    shippable: true,
    status: 'available',
    shortDescription:
      'Lettiera naturale da 4 litri priva di pesticidi: nutrimento primario e rifugio microclimatico per isopodi e millepiedi.',
    description:
      'Raccolte in aree incontaminate ed essiccate con cura. Indispensabili in ogni terrario bioattivo per stimolare la microfauna e replicare il sottobosco naturale.',
  },
];

export const FAIRS_2026: FairEvent[] = [
  {
    id: 'verona-reptiles',
    name: 'Verona Reptiles',
    date: '04 Ottobre 2026',
    location: 'AreaExp — Cerea (VR)',
    status: 'open',
    highlight: true,
    description:
      'Prenotazioni ufficialmente aperte! Blocca i tuoi gechi, migali, isopodi e substrati con consegna diretta al nostro tavolo espositivo.',
  },
  {
    id: 'brixia-reptiles',
    name: 'Brixia Reptiles',
    date: 'Stagione 2026',
    location: 'Brixia Forum — Brescia',
    status: 'soon',
    description:
      'Presenti con selezione completa di artropodi, gechi CB 2025/2026 e linea substrati professionali.',
  },
  {
    id: 'squamata',
    name: 'Squamata',
    date: 'Stagione 2026',
    location: 'Ozzano dell’Emilia (BO)',
    status: 'soon',
    description:
      'Appuntamento di riferimento in Emilia-Romagna per la consegna a mano di vertebrati e prenotazioni.',
  },
  {
    id: 'hamm',
    name: 'Terraristika Hamm',
    date: 'Edizioni 2026',
    location: 'Zentralhallen — Hamm (DE)',
    status: 'international',
    description:
      'Ritiro su accordo privato e scambio linee genetiche europee per allevatori internazionali.',
  },
];

export const GOOGLE_REVIEWS: ReviewItem[] = [
  {
    id: 'rev-1',
    author: 'Marco B.',
    rating: 5,
    date: 'Recensione Google verificata',
    text: 'Animali stupendi e imballaggio impeccabile con box termico e scaldino. Alessandro mi ha seguito passo dopo passo anche dopo l’acquisto: supporto post-vendita davvero unico.',
    verifiedItem: 'Grammostola pulchripes & Substrato Aracnidi',
  },
  {
    id: 'rev-2',
    author: 'Giulia R.',
    rating: 5,
    date: 'Recensione Google verificata',
    text: 'Ritirato il mio primo Rhacodactylus a Verona Reptiles: esemplare sanissimo, colori pazzeschi dal vivo e genetica trasparente. Professionalità e passione vere.',
    verifiedItem: 'Geco Selezionato — Consegna in Fiera',
  },
  {
    id: 'rev-3',
    author: 'Davide L.',
    rating: 5,
    date: 'Recensione Google verificata',
    text: 'Colonie di Cubaris Papaya e Armadillidium arrivate vitalissime in meno di 24 ore. Anche lo sfondo spalmabile bioattivo è facilissimo da posare e rende benissimo.',
    verifiedItem: 'Cubaris murina "Papaya" & Linea Bioattiva',
  },
];
