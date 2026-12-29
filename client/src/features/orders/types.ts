export type OrderStatus =
  | 'PAYMENT_PENDING'
  | 'PLACED'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'PACKED'
  | 'READY_TO_SHIP'
  | 'SHIPMENT_CREATED'
  | 'PICKED_UP'
  | 'SHIPPED'
  | 'IN_TRANSIT'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'DELIVERY_FAILED'
  | 'RTO_INITIATED'
  | 'RETURNED'
  | 'CANCELLED';

export type PaymentMethod = 'COD' | 'MANUAL' | 'RAZORPAY';
export type PaymentStatus =
  | 'PENDING'
  | 'AUTHORIZED'
  | 'PAID'
  | 'FAILED'
  | 'PARTIALLY_REFUNDED'
  | 'REFUNDED';

export interface GstHsnSummaryRow {
  hsn_code: string;
  gst_rate: number;
  taxable_value: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  gst_amount: number;
}

export interface GstBreakdown {
  seller_state: string;
  seller_state_code: string;
  place_of_supply: string;
  place_of_supply_code: string;
  supply_type: 'INTRA_STATE' | 'INTER_STATE';
  total_taxable_value: number;
  items_taxable_value: number;
  total_cgst: number;
  total_sgst: number;
  total_igst: number;
  total_gst: number;
  shipping_gst_rate: number;
  shipping_gst: number;
  hsn_summary: GstHsnSummaryRow[];
}

export interface OrderItem {
  product_id: string;
  product_name: string;
  slug: string;
  sku: string;
  pack_size: string;
  label: string;
  image?: string | null;
  unit_price: number;
  mrp?: number | null;
  quantity: number;
  line_total: number;
  hsn_code?: string;
  gst_rate?: number;
  gst_inclusive?: boolean;
  taxable_value?: number;
  cgst_amount?: number;
  sgst_amount?: number;
  igst_amount?: number;
  gst_amount?: number;
}

export interface ShipmentRecord {
  id: string;
  order_id: string;
  order_number: string;
  provider: string;
  shiprocket_order_id?: number | string | null;
  shiprocket_shipment_id?: number | string | null;
  awb_number?: string | null;
  courier_company_id?: number | null;
  courier_name?: string | null;
  tracking_url?: string | null;
  label_url?: string | null;
  manifest_url?: string | null;
  weight_kg?: number | null;
  dimensions_cm?: { length: number; breadth: number; height: number } | null;
  status: string;
  last_error?: string | null;
  last_synced_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface TrackingEventRecord {
  id: string;
  order_id: string;
  awb_number?: string | null;
  status_label: string;
  mapped_status?: string | null;
  activity: string;
  location: string;
  event_time: string;
  source: string;
}

export interface OrderRecord {
  id: string;
  order_number: string;
  user_id: string;
  customer_name: string;
  customer_email?: string | null;
  customer_phone?: string | null;
  items: OrderItem[];
  address_snapshot: {
    label: string;
    recipient_name: string;
    phone: string;
    email?: string | null;
    line1: string;
    line2?: string | null;
    city: string;
    district?: string | null;
    state: string;
    pincode: string;
    landmark?: string | null;
  };
  subtotal: number;
  discount_amount?: number;
  delivery_charge: number | null;
  shipping_charge?: number;
  payment_charge?: number;
  gateway_fee_actual?: number | null;
  gateway_tax_actual?: number | null;
  gst_breakdown?: GstBreakdown | null;
  total: number;
  status: OrderStatus;
  shipping_status?: string | null;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  payment_reference?: string | null;
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  invoice_number?: string | null;
  invoice_id?: string | null;
  shipment_id?: string | null;
  awb_number?: string | null;
  courier_name?: string | null;
  tracking_url?: string | null;
  label_url?: string | null;
  manifest_url?: string | null;
  customer_note?: string | null;
  courier: {
    name?: string | null;
    tracking_id?: string | null;
    tracking_url?: string | null;
    dispatched_at?: string | null;
  };
  status_history: {
    status: OrderStatus;
    timestamp: string;
    actor_id: string;
    actor_role: string;
    actor_name: string;
    note?: string | null;
  }[];
  payment_history: {
    payment_status: PaymentStatus;
    timestamp: string;
    actor_id: string;
    actor_name: string;
    note?: string | null;
  }[];
  cancelled_reason?: string | null;
  cancelled_by_role?: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderTrackingResponse {
  order: OrderRecord;
  shipment: ShipmentRecord | null;
  tracking_events: TrackingEventRecord[];
}
