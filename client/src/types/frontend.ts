export type OwnProductCategory =
  | 'Honey'
  | 'Ghee'
  | 'Red Chilli'
  | 'Natural Oils'
  | 'Turmeric'
  | 'Spices';

export interface PackOption {
  label: string;
  price: number;
  mrp?: number;
  weightGramsOrMl: string;
  inStock: boolean;
}

export interface NutritionRow {
  nutrient: string;
  per100g: string;
  note?: string;
}

export interface OwnProduct {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  category: OwnProductCategory;
  featuredOnHome: boolean;
  homeOrder?: number;
  badge?: string;
  shortDescription: string;
  description: string;
  price: number;
  defaultPackSize: string;
  packOptions: PackOption[];
  images: string[];
  galleryCaptions: string[];
  ingredients: string[];
  sourcingDetails: string;
  processingInfo: string;
  storageInstructions: string;
  nutritionPer100g: NutritionRow[];
  highlights: string[];
  relatedIds: string[];
}

export interface CartItem {
  itemKey: string;
  productId: string;
  slug: string;
  name: string;
  category: string;
  sku?: string;
  packSize?: string;
  packLabel: string;
  unitPrice: number;
  quantity: number;
  maxStock?: number;
  image: string;
}

export type CatalogLanguageCode = 'en' | 'hi' | 'te' | 'ta' | 'ml' | 'kn';

export interface CropSpecTranslation {
  title: string;
  varietyLabel: string;
  summary: string;
  qualityNote: string;
  processingNote: string;
}

export type ProduceAvailability = 'Fresh Stock' | 'Upcoming Harvest';

export type CropCategory =
  | 'Rice'
  | 'Tomatoes'
  | 'Vegetables'
  | 'Fruits'
  | 'Pulses'
  | 'Groundnut'
  | 'Spices';

export type SupplierType =
  | 'Individual Farmer'
  | 'FPO / FPC'
  | 'Village Aggregator'
  | 'Primary Mill'
  | 'Sortex Unit'
  | 'Regional Wholesaler'
  | 'Contract Farming / Seed Co.'
  | "Women's SHG";

export interface ProducePhoto {
  url: string;
  caption: string;
  verificationNote: string;
}

export interface ProduceListing {
  id: string;
  listingCode: string;
  availability: ProduceAvailability;
  readinessStatus: 'Ready for Dispatch' | 'Sortex Ready' | 'Harvesting This Week' | 'Harvesting Next Month';
  supplierType: SupplierType;
  cropCategory: CropCategory;
  cropName: string;
  variety: string;
  businessUse: string;
  qualityProcessing: 'Sortex Cleaned' | 'Raw / Unpolished' | 'Farm Graded' | 'Sun Dried' | 'Fresh Harvest';
  moisturePercent: string;
  brokenOrKernelCount: string;
  bagSize: string;
  totalQuantity: string;
  moq: string;
  village: string;
  mandal: string;
  district: string;
  state: string;
  harvestWindow: string;
  photos: [ProducePhoto, ProducePhoto];
  translations: Record<CatalogLanguageCode, CropSpecTranslation>;
}

export type BlogCategory =
  | 'Farming'
  | 'Agricultural Updates'
  | 'Rice & Grains'
  | 'Natural Food'
  | 'Honey & Ghee'
  | 'Farmer Stories'
  | 'DorReach Updates';

export interface BlogArticle {
  id: string;
  slug: string;
  title: string;
  category: BlogCategory;
  featured?: boolean;
  publishedDate: string;
  readTime: string;
  author: string;
  authorRole: string;
  coverImage: string;
  excerpt: string;
  tags: string[];
  sections: {
    heading: string;
    paragraphs: string[];
  }[];
  keyTakeaways: string[];
  relatedSlugs: string[];
}
