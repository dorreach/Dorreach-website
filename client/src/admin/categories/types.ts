export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  sort_order: number;
  active: boolean;
  product_count?: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface CategoryFormPayload {
  name: string;
  slug?: string;
  description?: string | null;
  image?: string | null;
  sort_order: number;
  active: boolean;
}
