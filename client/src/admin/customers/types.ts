import type { PaginationMeta } from '../../shared/types/api';
import type { OrderRecord } from '../../features/orders/types';

export interface CustomerSummary {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: string;
  is_blocked: boolean;
  created_at?: string | null;
  order_count: number;
  total_spent: number;
  last_order_at?: string | null;
}

export interface CustomerAddress {
  id: string;
  label: string;
  recipient_name: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  pincode: string;
  landmark?: string | null;
  is_default: boolean;
}

export interface CustomerDetailResponse {
  customer: CustomerSummary;
  addresses: CustomerAddress[];
  orders: OrderRecord[];
  orders_meta: PaginationMeta;
}
