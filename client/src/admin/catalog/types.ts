export type CatalogAvailability = 'Fresh Stock' | 'Upcoming Harvest';
export type CatalogReadiness =
  | 'Ready for Dispatch'
  | 'Sortex Ready'
  | 'Harvesting This Week'
  | 'Harvesting Next Month';
export type CatalogCategory =
  | 'Rice'
  | 'Tomatoes'
  | 'Vegetables'
  | 'Fruits'
  | 'Pulses'
  | 'Groundnut'
  | 'Spices';
export type CatalogQuality =
  | 'Sortex Cleaned'
  | 'Raw / Unpolished'
  | 'Farm Graded'
  | 'Sun Dried'
  | 'Fresh Harvest';

export interface CatalogPhotoItem {
  url: string;
  caption: string;
  verification_note: string;
}

export interface CatalogSpecBlock {
  title: string;
  variety_label: string;
  summary: string;
  quality_note: string;
  processing_note: string;
}

export interface CatalogListing {
  id: string;
  listing_code: string;
  availability: CatalogAvailability;
  readiness_status: CatalogReadiness;
  supplier_type: string;
  crop_category: CatalogCategory;
  crop_name: string;
  variety: string;
  business_use: string;
  quality_processing: CatalogQuality;
  moisture_percent: string;
  broken_or_kernel_count: string;
  bag_size: string;
  total_quantity: string;
  moq: string;
  village: string;
  mandal: string;
  district: string;
  state: string;
  harvest_window: string;
  photos: CatalogPhotoItem[];
  translations: Partial<Record<'en' | 'hi' | 'te' | 'ta' | 'ml' | 'kn', CatalogSpecBlock>>;
  active?: boolean;
  source_produce_listing_id?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface CatalogFiltersResponse {
  states: string[];
  districts: string[];
  crop_categories: string[];
  total_active: number;
}

export interface CatalogFormPayload {
  source_produce_listing_id?: string | null;
  copy_source_photos?: boolean;
  active: boolean;
  availability: string;
  readiness_status: string;
  supplier_type: string;
  crop_category: string;
  crop_name: string;
  variety: string;
  business_use: string;
  quality_processing: string;
  moisture_percent: string;
  broken_or_kernel_count: string;
  bag_size: string;
  total_quantity: string;
  moq: string;
  village: string;
  mandal: string;
  district: string;
  state: string;
  harvest_window: string;
  photos: CatalogPhotoItem[];
  translations: Record<string, CatalogSpecBlock>;
}

export const CATALOG_AVAILABILITY_OPTIONS = ['Fresh Stock', 'Upcoming Harvest'] as const;
export const CATALOG_READINESS_OPTIONS = [
  'Ready for Dispatch',
  'Sortex Ready',
  'Harvesting This Week',
  'Harvesting Next Month',
] as const;
export const CATALOG_CATEGORY_OPTIONS = [
  'Rice',
  'Tomatoes',
  'Vegetables',
  'Fruits',
  'Pulses',
  'Groundnut',
  'Spices',
] as const;
export const CATALOG_QUALITY_OPTIONS = [
  'Sortex Cleaned',
  'Raw / Unpolished',
  'Farm Graded',
  'Sun Dried',
  'Fresh Harvest',
] as const;
export const CATALOG_SUPPLIER_TYPES = [
  'Individual Farmer',
  'FPO / FPC',
  'Village Aggregator',
  'Primary Mill',
  'Sortex Unit',
  'Regional Wholesaler',
  'Contract Farming / Seed Co.',
  "Women's SHG",
] as const;
