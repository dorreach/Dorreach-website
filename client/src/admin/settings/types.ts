export interface StoreSettings {
  brand_name: string;
  contact_phone: string;
  farmer_helpline: string;
  whatsapp_number: string;
  contact_email: string;
  business_address: string;
  low_stock_threshold: number;
  manual_payment_instructions: string | null;
  updated_at?: string | null;
  updated_by?: string | null;
}

export type UpdateStoreSettingsPayload = Omit<StoreSettings, 'updated_at' | 'updated_by'>;

export interface GstSettings {
  enabled: boolean;
  seller_gstin: string;
  seller_business_name: string;
  seller_business_address: string;
  seller_state: string;
  seller_state_code: string;
  invoice_prefix: string;
  default_gst_rate: number;
  shipping_gst_rate: number;
  prices_include_gst_default: boolean;
}

export interface PaymentSettings {
  razorpay_enabled: boolean;
  razorpay_configured: boolean;
  razorpay_webhook_configured: boolean;
  cod_enabled: boolean;
  manual_enabled: boolean;
  enable_customer_payment_charge: boolean;
  razorpay_fee_percent: number;
  razorpay_fee_fixed: number;
  cod_fee: number;
  max_cod_order_amount: number;
}

export interface PackagePreset {
  code: string;
  name: string;
  length_cm: number;
  breadth_cm: number;
  height_cm: number;
  max_weight_grams: number;
  tare_weight_grams: number;
  active: boolean;
}

export interface ShippingSettings {
  shiprocket_enabled: boolean;
  shiprocket_configured: boolean;
  shiprocket_webhook_configured: boolean;
  auto_create_shipment_on_confirm: boolean;
  pickup_location: string;
  pickup_pincode: string;
  default_weight_grams: number;
  default_length_cm: number;
  default_breadth_cm: number;
  default_height_cm: number;
  volumetric_divisor: number;
  fragile_cushioning_grams: number;
  box_fill_factor: number;
  use_slab_rounding: boolean;
  slab_step_kg: number;
  package_presets: PackagePreset[];
  auto_select_courier: boolean;
  courier_selection_strategy: 'CHEAPEST' | 'BALANCED' | 'FASTEST' | 'SHIPROCKET_RECOMMENDED';
  blocked_courier_ids: number[];
  blocked_courier_names: string[];
  min_courier_rating: number;
  max_cod_fee: number | null;
  fallback_shipping_charge: number;
  free_shipping_threshold: number | null;
}
