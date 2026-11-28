import type {
  BreederSpecimen,
  BreedingPair,
  CategoryId,
  FairEvent,
  GalleryPhoto,
  MacroCategoryId,
  MacroCategoryMeta,
  Product,
  ReviewItem,
} from './catalog';
import rawContent from './siteContent.json';

export interface CategoryMeta {
  id: CategoryId;
  macroId?: MacroCategoryId;
  label: string;
  labelEn: string;
  subtitle: string;
  image?: string;
}

export interface BrandInfo {
  name: string;
  tagline: string;
  pillars: string[];
  yearsExperience: number;
  rating: number;
  reviewsCount: number;
  googleReviewsUrl?: string;
  emailOrders: string;
  whatsappNumber: string;
  whatsappDigits: string;
  address: string;
  pickupNote: string;
  logoImage: string;
  wordmarkSubtitle: string;
  footerWordmarkSubtitle: string;
  socials: {
    instagram: string;
    youtube: string;
    tiktok: string;
    facebook: string;
  };
  shipping: {
    flatRate: number;
    freeThreshold: number;
    minOrder: number;
    days: string;
    lagMinTemp: number;
    lagMaxTemp: number;
    depositPercent: number;
    installmentMin: number;
  };
}

export interface NavbarContent {
  announcementIt: string;
  announcementEn: string;
  announcementCtaIt: string;
  announcementCtaEn: string;
}

export interface TrustItem {
  id: string;
  label: string;
  sub: string;
}

export interface HeroContent {
  backgroundImage: string;
  backgroundAlt: string;
  eyebrowIt: string;
  eyebrowEn: string;
  titleLine1It: string;
  titleLine2It: string;
  titleLine1En: string;
  titleLine2En: string;
  descIt: string;
  descEn: string;
  ctaPrimaryIt: string;
  ctaPrimaryEn: string;
  ctaSecondaryIt: string;
  ctaSecondaryEn: string;
  specPlateLabel: string;
  specPlateTitle: string;
  specPlateMeta: string;
  trustItems: TrustItem[];
}

export interface BentoItem {
  id: MacroCategoryId | 'galleria';
  tag: string;
  title: string;
  subtitle: string;
  image: string;
  size: 'lg' | 'md' | 'wide';
  targetSection?: string;
}

export interface BentoSectionContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  items: BentoItem[];
}

export interface CatalogSectionContent {
  eyebrow: string;
  title: string;
}

export interface SubstratesBannerContent {
  eyebrow: string;
  title: string;
  ctaLabel: string;
  visualImage: string;
  visualAlt: string;
  visualTag: string;
  visualTitle: string;
  visualDesc: string;
}

export interface ShippingInfoCard {
  id: string;
  title: string;
  text: string;
}

export interface ShippingSectionContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  cards: ShippingInfoCard[];
  simulatorEyebrow: string;
  simulatorTitle: string;
  simulatorDesc: string;
}

export interface AboutPillar {
  num: string;
  title: string;
  text: string;
}

export interface AboutStat {
  value: string;
  label: string;
}

export interface AboutSectionContent {
  eyebrow: string;
  title: string;
  intro: string;
  image?: string;
  imageBadge?: string;
  founderName?: string;
  founderRole?: string;
  quote?: string;
  stats?: AboutStat[];
  pillars: AboutPillar[];
  bloodlinesLabel: string;
  bloodlines: string[];
}

export interface FairsSectionContent {
  eyebrow: string;
  title: string;
  subtitle: string;
}

export interface ReviewsSectionContent {
  eyebrow: string;
  subtitleBadge: string;
}

export interface YoutubeStripContent {
  eyebrow: string;
  title: string;
  desc: string;
  ctaLabel: string;
}

export interface FooterSectionContent {
  description: string;
  newsletterTitle: string;
  newsletterDesc: string;
  copyrightSuffix: string;
  bottomWarning: string;
  catalogDisclaimer?: string;
}

export interface BreedersShowcaseContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  currentYear: number;
  pairs: BreedingPair[];
  breeders: BreederSpecimen[];
}

export interface GallerySectionContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  items: GalleryPhoto[];
}

export interface ChatbotYoutubeVideo {
  id: string;
  title: string;
  url: string;
  duration: string;
  isShort?: boolean;
  keywords: string[];
}

export interface ChatbotConfig {
  enabled: boolean;
  name: string;
  subtitle: string;
  welcomeMessage: string;
  instagramHandle: string;
  instagramUrl: string;
  youtubeVideos: ChatbotYoutubeVideo[];
}

export interface MaintenanceModeConfig {
  enabled: boolean;
  badge: string;
  title: string;
  subtitle: string;
  etaLabel: string;
  showContacts: boolean;
}

export interface SiteContent {
  brand: BrandInfo;
  navbar: NavbarContent;
  hero: HeroContent;
  bento: BentoSectionContent;
  catalogSection: CatalogSectionContent;
  substratesBanner: SubstratesBannerContent;
  shippingSection: ShippingSectionContent;
  breedersShowcase: BreedersShowcaseContent;
  gallerySection: GallerySectionContent;
  aboutSection: AboutSectionContent;
  fairsSection: FairsSectionContent;
  reviewsSection: ReviewsSectionContent;
  youtubeStrip: YoutubeStripContent;
  footerSection: FooterSectionContent;
  chatbot: ChatbotConfig;
  maintenanceMode?: MaintenanceModeConfig;
  macroCategories: MacroCategoryMeta[];
  categories: CategoryMeta[];
  products: Product[];
  fairs: FairEvent[];
  reviews: ReviewItem[];
}

export const INITIAL_SITE_CONTENT: SiteContent = rawContent as SiteContent;
