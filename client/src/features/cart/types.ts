export interface ServerCartItem {
  product_id: string;
  slug: string;
  name: string;
  category_name: string;
  sku: string;
  pack_size: string;
  pack_label: string;
  image: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
  available: boolean;
  issue: string | null;
}

export interface ServerCart {
  items: ServerCartItem[];
  total_items: number;
  subtotal: number;
  has_unavailable_items: boolean;
}

export interface MergeCartPayloadItem {
  product_id: string;
  sku: string;
  quantity: number;
}

export interface MergeCartResponse {
  cart: ServerCart;
  warnings: string[];
}
