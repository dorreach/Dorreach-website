import type { GstBreakdown, OrderRecord, OrderStatus, PaymentMethod, PaymentStatus } from '../orders/types';

export type { OrderStatus, PaymentMethod, PaymentStatus, GstBreakdown };
export type Order = OrderRecord;

export interface Address {
  id: string;
  user_id?: string;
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
  is_default: boolean;
}

export interface CreateAddressPayload {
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
  is_default?: boolean;
}

export interface CourierOption {
  courier_company_id: number;
  courier_name: string;
  rate: number;
  cod_charges: number;
  estimated_delivery_days: string;
  etd: string;
  rating?: number | null;
}

export interface ServiceabilityResult {
  provider_configured: boolean;
  serviceable: boolean;
  pickup_pincode: string;
  delivery_pincode: string;
  recommended_charge: number | null;
  free_shipping_applied: boolean;
  couriers: CourierOption[];
  message: string;
}

export interface CheckoutQuote {
  subtotal: number;
  discount_amount: number;
  shipping_charge: number;
  shipping_gst: number;
  shipping_gst_rate: number;
  payment_charge: number;
  total: number;
  shipping_determined: boolean;
  gst_breakdown: GstBreakdown;
  serviceability: ServiceabilityResult;
  payment_options: {
    razorpay_available: boolean;
    cod_enabled: boolean;
    manual_enabled: boolean;
    enable_customer_payment_charge: boolean;
    cod_fee: number;
    max_cod_order_amount: number;
  };
}

export interface RazorpayInitResponse {
  key_id: string;
  razorpay_order_id: string;
  amount_paise: number;
  currency: string;
  order_id: string;
  order_number: string;
  total: number;
  prefill: {
    name: string;
    email: string;
    contact: string;
  };
}
