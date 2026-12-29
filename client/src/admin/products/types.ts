import type { NutritionRow, Product, ProductVariant } from '../../features/catalog/types';

export type PackagingType =
  | 'GLASS_JAR'
  | 'PLASTIC_BOTTLE'
  | 'POUCH'
  | 'TIN'
  | 'CORRUGATED_BOX'
  | 'CARTON'
  | 'OTHER';

export type ShippingCategory =
  | 'STANDARD'
  | 'LIQUID'
  | 'FRAGILE'
  | 'DRY_GOODS'
  | 'PERISHABLE'
  | 'BULK';

export interface AdminVariantShippingFields {
  net_weight_grams?: number | null;
  packaging_weight_grams?: number | null;
  final_packed_weight_grams?: number | null;
  weight_grams?: number | null;
  length_cm?: number | null;
  breadth_cm?: number | null;
  height_cm?: number | null;
}

export interface AdminProductVariant extends ProductVariant, AdminVariantShippingFields {}

export interface AdminProductShippingFields {
  net_weight_grams?: number | null;
  packaging_weight_grams?: number | null;
  final_packed_weight_grams?: number | null;
  weight_grams?: number | null;
  length_cm?: number | null;
  breadth_cm?: number | null;
  height_cm?: number | null;
  packaging_type?: PackagingType | null;
  shipping_category?: ShippingCategory | null;
  fragile_or_liquid?: boolean;
  volumetric_weight_kg?: number;
  shipping_complete?: boolean;
  shipping_missing_fields?: string[];
}

export interface AdminProduct extends Omit<Product, 'variants'>, AdminProductShippingFields {
  variants: AdminProductVariant[];
}

export interface ProductPayload {
  name: string;
  slug?: string;
  subtitle?: string | null;
  badge?: string | null;
  short_description: string;
  description: string;
  category_id: string;
  images: string[];
  videos: string[];
  gallery_captions: string[];
  variants: AdminProductVariant[];
  default_pack_size?: string | null;
  active: boolean;
  featured: boolean;
  featured_order?: number | null;
  ingredients: string[];
  sourcing_details: string;
  processing_info: string;
  storage_instructions: string;
  nutrition_per_100g: NutritionRow[];
  highlights: string[];
  related_slugs: string[];
  hsn_code?: string;
  gst_rate?: number;
  gst_inclusive?: boolean;
  net_weight_grams?: number | null;
  packaging_weight_grams?: number | null;
  final_packed_weight_grams?: number | null;
  weight_grams?: number | null;
  length_cm?: number | null;
  breadth_cm?: number | null;
  height_cm?: number | null;
  packaging_type?: PackagingType | null;
  shipping_category?: ShippingCategory | null;
  fragile_or_liquid?: boolean;
}

export interface AdminProductListParams {
  search?: string;
  category?: string;
  active?: boolean;
  featured?: boolean;
  low_stock?: boolean;
  threshold?: number;
  page?: number;
  limit?: number;
}

export interface StockOverviewRow {
  product_id: string;
  product_name: string;
  product_slug: string;
  product_active: boolean;
  category_name: string;
  image?: string | null;
  sku: string;
  pack_size: string;
  label: string;
  price: number;
  stock: number;
  variant_active: boolean;
}
