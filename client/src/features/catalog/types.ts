export interface ProductTaxInfo {
  hsn_code?: string;
  gst_rate?: number;
  gst_inclusive?: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  sort_order: number;
  active: boolean;
  product_count?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface ProductVariant {
  sku: string;
  pack_size: string;
  label: string;
  price: number;
  mrp?: number | null;
  stock?: number;
  active: boolean;
}

export interface NutritionRow {
  nutrient: string;
  per_100g: string;
  note?: string | null;
}

export interface Product extends ProductTaxInfo {
  id: string;
  name: string;
  slug: string;
  subtitle: string | null;
  badge: string | null;
  short_description: string;
  description: string;
  category_id: string;
  category_name: string;
  category_slug: string;
  images: string[];
  videos?: string[];
  gallery_captions: string[];
  variants: ProductVariant[];
  default_pack_size: string | null;
  active: boolean;
  featured: boolean;
  featured_order: number | null;
  ingredients: string[];
  sourcing_details: string;
  processing_info: string;
  storage_instructions: string;
  nutrition_per_100g: NutritionRow[];
  highlights: string[];
  related_slugs: string[];
  min_price: number;
  total_stock: number;
  in_stock: boolean;
  related_products?: Product[];
  created_at?: string | null;
  updated_at?: string | null;
}

export type ProductSortOption = 'featured' | 'newest' | 'price_asc' | 'price_desc' | 'name_asc';

export interface ProductListParams {
  search?: string;
  category?: string;
  featured?: boolean;
  in_stock?: boolean;
  sort?: ProductSortOption;
  page?: number;
  limit?: number;
}
