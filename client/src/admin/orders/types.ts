import type {
  OrderRecord,
  OrderStatus,
  PaymentStatus,
  ShipmentRecord,
  TrackingEventRecord,
} from '../../features/orders/types';

export interface ShippingSnapshotLine {
  sku: string;
  product_name: string;
  quantity: number;
  net_weight_grams?: number | null;
  packaging_weight_grams?: number | null;
  unit_packed_weight_grams?: number | null;
  line_packed_weight_grams?: number | null;
  length_cm?: number | null;
  breadth_cm?: number | null;
  height_cm?: number | null;
  packaging_type?: string | null;
  shipping_category?: string | null;
  fragile_or_liquid?: boolean;
  missing_fields?: string[];
}

export interface OrderShippingSnapshot {
  is_complete: boolean;
  missing_items: { sku: string; product_name: string; missing_fields: string[] }[];
  package_mode: string;
  package_preset_code?: string | null;
  package_preset_name?: string | null;
  total_item_quantity: number;
  total_net_weight_grams: number;
  total_item_packaging_weight_grams: number;
  outer_box_tare_grams: number;
  fragile_cushioning_grams: number;
  final_packed_weight_grams: number;
  length_cm: number;
  breadth_cm: number;
  height_cm: number;
  packaging_types: string[];
  shipping_categories: string[];
  fragile_or_liquid: boolean;
  actual_packed_weight_kg: number;
  volumetric_weight_kg: number;
  raw_chargeable_weight_kg: number;
  courier_slab_kg: number;
  chargeable_weight_kg: number;
  weight_basis: 'ACTUAL' | 'VOLUMETRIC';
  volumetric_divisor: number;
  overridden?: boolean;
  override_reason?: string | null;
  line_breakdown: ShippingSnapshotLine[];
}

export interface ShippingOverrideEvent {
  timestamp: string;
  actor_id: string;
  actor_name: string;
  reason: string;
  previous_values: Record<string, unknown>;
  new_values: Record<string, unknown>;
}

export interface AdminOrder extends OrderRecord {
  shipping_snapshot?: OrderShippingSnapshot | null;
  shipping_override_history?: ShippingOverrideEvent[];
}
export type { OrderStatus, PaymentStatus, ShipmentRecord, TrackingEventRecord };

export interface PaymentTransaction {
  id: string;
  order_id: string;
  order_number: string;
  method: string;
  status: string;
  amount: number;
  currency: string;
  customer_payment_charge: number;
  gateway_fee_actual?: number | null;
  gateway_tax_actual?: number | null;
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  payment_method_detail?: string | null;
  error_code?: string | null;
  error_description?: string | null;
  captured_at?: string | null;
  created_at?: string | null;
}

export interface RefundRecord {
  id: string;
  order_id: string;
  order_number: string;
  razorpay_payment_id?: string | null;
  razorpay_refund_id?: string | null;
  amount: number;
  currency: string;
  mode: string;
  status: string;
  reason?: string | null;
  initiated_by_name?: string | null;
  created_at?: string | null;
}

export interface WebhookEventRecord {
  id: string;
  provider: string;
  event_key: string;
  event_type: string;
  order_number?: string | null;
  status: string;
  note?: string | null;
  created_at?: string | null;
}

export interface InvoiceRecord {
  id: string;
  invoice_number: string;
  order_id: string;
  order_number: string;
  seller_gstin: string;
  seller_business_name: string;
  seller_state: string;
  seller_state_code: string;
  subtotal: number;
  shipping_charge: number;
  payment_charge: number;
  total: number;
  payment_status: string;
  issued_at?: string | null;
}

export interface CourierQuotation {
  courier_company_id: number;
  courier_name: string;
  rate: number;
  cod_charges: number;
  rto_charges: number;
  total_quoted_rate: number;
  estimated_delivery_days: string;
  estimated_delivery_days_num: number;
  etd: string;
  rating: number;
  pickup_performance: number;
  delivery_performance: number;
  rto_performance: number;
  cod_available: boolean;
  is_recommended: boolean;
  is_surface: boolean;
  eligible: boolean;
  excluded_reason?: string | null;
  selection_score?: number | null;
  selected: boolean;
}

export interface CourierQuotesResponse {
  provider_configured: boolean;
  serviceable: boolean;
  pickup_pincode: string;
  delivery_pincode: string;
  strategy_requested?: string;
  strategy_used?: string;
  fallback_used?: boolean;
  eligible_count?: number;
  excluded_count?: number;
  selected_courier?: CourierQuotation | null;
  quotations?: CourierQuotation[];
  message: string;
}

export interface BillingReconciliation {
  quoted_total: number;
  billed_freight_charge: number;
  additional_weight_charge: number;
  rto_charge: number;
  cod_fee_actual: number;
  other_adjustment: number;
  final_billed_amount: number;
  billing_variance: number;
  reconciliation_note?: string | null;
}

export interface CourierPerformanceRow {
  courier_company_id?: number | null;
  courier_name: string;
  total_shipments: number;
  delivered: number;
  in_transit: number;
  delivery_failed: number;
  rto_or_returned: number;
  cancelled: number;
  delivery_rate_pct: number;
  rto_rate_pct: number;
  avg_quoted_total?: number | null;
  avg_final_billed?: number | null;
  total_billing_variance: number;
  avg_rating?: number | null;
}

export interface AdminShipmentRecord extends ShipmentRecord {
  selection_strategy?: string | null;
  selection_fallback_used?: boolean;
  auto_selected?: boolean;
  courier_override?: boolean;
  courier_override_reason?: string | null;
  quoted_rate?: number | null;
  quoted_cod_charges?: number | null;
  quoted_total?: number | null;
  estimated_delivery_date?: string | null;
  estimated_delivery_days?: string | null;
  courier_rating?: number | null;
  pickup_performance?: number | null;
  delivery_performance?: number | null;
  rto_performance?: number | null;
  courier_quotations?: CourierQuotation[];
  billing_reconciliation?: BillingReconciliation | null;
}

export interface AdminOrderFullDetail {
  order: AdminOrder;
  payments: PaymentTransaction[];
  refunds: RefundRecord[];
  invoice: InvoiceRecord | null;
  shipment: AdminShipmentRecord | null;
  tracking_events: TrackingEventRecord[];
  webhook_events: WebhookEventRecord[];
}

export interface AdminOrderListParams {
  search?: string;
  status?: string;
  shipping_status?: string;
  payment_status?: string;
  payment_method?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  limit?: number;
}
