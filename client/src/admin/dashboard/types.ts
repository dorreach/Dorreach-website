import type { OrderRecord } from '../../features/orders/types';
import type { StockOverviewRow } from '../products/types';
import type { LeadBadgeCounts } from '../leads/types';

export interface DashboardSummary {
  orders_today: number;
  pending_orders: number;
  revenue_paid: number;
  revenue_today: number;
  pending_payment_value: number;
  total_orders: number;
  active_products: number;
  low_stock_threshold: number;
  low_stock_count: number;
  recent_orders: OrderRecord[];
  low_stock_variants: StockOverviewRow[];
  lead_counts?: LeadBadgeCounts;
}
