import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  Clock,
  IndianRupee,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  FileSpreadsheet,
  MessageSquareQuote,
  Sprout,
  Mail,
} from 'lucide-react';
import { adminDashboardApi } from '../api';
import type { DashboardSummary } from '../types';
import { OrderStatusBadge, PaymentStatusBadge } from '../../../features/orders/components/OrderStatusBadge';
import { formatINR } from '../../../shared/utils/format';
import { ApiClientError } from '../../../shared/types/api';
import { Badge, Button, ErrorBanner, Loader, Table } from '../../../shared/components';
import { useTranslatedList, useTranslation } from '../../../i18n';

export const AdminDashboardPage: React.FC = () => {
  const { t } = useTranslation();
  const tr = useTranslatedList([
    'Loading dashboard metrics...',
    'total orders all time',
    'Placed, confirmed, or packed',
    'Pending COD/manual:',
    'Limit:',
    'units',
    'active products',
    'Recent Orders',
    'View All',
    'No orders yet.',
    'Low Stock Alerts',
    'Manage Stock',
    'All active variants are above the low-stock limit.',
    'Out',
    'left',
    'New Leads & Submissions',
    'Catalog Enquiries',
    'Buyer Enquiries',
    'Produce Listings',
    'Contact Messages',
    'Awaiting contact',
    'Awaiting verification',
    'Unread messages',
    'View queue',
  ]);
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setIsLoading(true);
    setError(null);
    try {
      setData(await adminDashboardApi.getSummary());
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load dashboard.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (isLoading) return <Loader label={tr('Loading dashboard metrics...')} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
            {t('admin.dashboard.title')}
          </h1>
          <p className="text-xs sm:text-sm text-[#687269]">
            {t('brand.shortMission')}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          onClick={() => void load()}
        >
          {t('common.retry')}
        </Button>
      </div>

      {error && <ErrorBanner message={error} />}

      {data && (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#123F27]/12 p-3.5 sm:p-5 space-y-1.5 sm:space-y-2 shadow-2xs min-w-0">
              <div className="flex items-center justify-between gap-1 text-[10px] sm:text-xs font-bold text-[#687269] uppercase tracking-wider">
                <span className="truncate">{t('admin.dashboard.ordersToday')}</span>
                <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#4D8B38] shrink-0" />
              </div>
              <div className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
                {data.orders_today}
              </div>
              <div className="text-[11px] sm:text-xs text-[#687269] line-clamp-1">{data.total_orders} {tr('total orders all time')}</div>
            </div>

            <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#123F27]/12 p-3.5 sm:p-5 space-y-1.5 sm:space-y-2 shadow-2xs min-w-0">
              <div className="flex items-center justify-between gap-1 text-[10px] sm:text-xs font-bold text-[#687269] uppercase tracking-wider">
                <span className="truncate">{t('admin.dashboard.pendingOrders')}</span>
                <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D9B65D] shrink-0" />
              </div>
              <div className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
                {data.pending_orders}
              </div>
              <div className="text-[11px] sm:text-xs text-[#687269] line-clamp-1">{tr('Placed, confirmed, or packed')}</div>
            </div>

            <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#123F27]/12 p-3.5 sm:p-5 space-y-1.5 sm:space-y-2 shadow-2xs min-w-0">
              <div className="flex items-center justify-between gap-1 text-[10px] sm:text-xs font-bold text-[#687269] uppercase tracking-wider">
                <span className="truncate">{t('admin.dashboard.revenue')}</span>
                <IndianRupee className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#4D8B38] shrink-0" />
              </div>
              <div className="font-serif-display text-xl sm:text-3xl font-bold text-[#123F27] truncate">
                {formatINR(data.revenue_paid)}
              </div>
              <div className="text-[11px] sm:text-xs text-[#687269] truncate">
                {tr('Pending COD/manual:')} {formatINR(data.pending_payment_value)}
              </div>
            </div>

            <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#123F27]/12 p-3.5 sm:p-5 space-y-1.5 sm:space-y-2 shadow-2xs min-w-0">
              <div className="flex items-center justify-between gap-1 text-[10px] sm:text-xs font-bold text-[#687269] uppercase tracking-wider">
                <span className="truncate">{t('admin.dashboard.lowStock')}</span>
                <AlertTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600 shrink-0" />
              </div>
              <div className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
                {data.low_stock_count}
              </div>
              <div className="text-[11px] sm:text-xs text-[#687269] line-clamp-1">
                {tr('Limit:')} ≤ {data.low_stock_threshold} {tr('units')} • {data.active_products} {tr('active products')}
              </div>
            </div>
          </div>

          {/* New Lead Counts */}
          {data.lead_counts && (
            <div className="space-y-3">
              <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
                {tr('New Leads & Submissions')}
              </h2>
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                {[
                  {
                    label: tr('Catalog Enquiries'),
                    count: data.lead_counts.catalog_enquiries_new,
                    hint: tr('Awaiting contact'),
                    to: '/admin/leads/catalog-enquiries',
                    icon: FileSpreadsheet,
                  },
                  {
                    label: tr('Buyer Enquiries'),
                    count: data.lead_counts.buyer_enquiries_new,
                    hint: tr('Awaiting contact'),
                    to: '/admin/leads/buyer-enquiries',
                    icon: MessageSquareQuote,
                  },
                  {
                    label: tr('Produce Listings'),
                    count: data.lead_counts.produce_listings_new,
                    hint: tr('Awaiting verification'),
                    to: '/admin/leads/produce-listings',
                    icon: Sprout,
                  },
                  {
                    label: tr('Contact Messages'),
                    count: data.lead_counts.contact_messages_new,
                    hint: tr('Unread messages'),
                    to: '/admin/leads/contact-messages',
                    icon: Mail,
                  },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <Link
                      key={card.to}
                      to={card.to}
                      className="group bg-white rounded-2xl sm:rounded-3xl border border-[#123F27]/12 hover:border-[#4D8B38] p-3.5 sm:p-5 space-y-1.5 sm:space-y-2 shadow-2xs transition-colors min-w-0"
                    >
                      <div className="flex items-center justify-between gap-1 text-[10px] sm:text-xs font-bold text-[#687269] uppercase tracking-wider">
                        <span className="truncate">{card.label}</span>
                        <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#4D8B38] shrink-0" />
                      </div>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
                          {card.count}
                        </span>
                        {card.count > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-[#D9B65D]/30 text-[#123F27] text-[10px] font-bold">
                            {card.count}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-1 text-[10.5px] sm:text-xs text-[#687269]">
                        <span className="truncate">{card.hint}</span>
                        <span className="hidden sm:inline-flex items-center gap-1 font-bold text-[#4D8B38] group-hover:underline shrink-0">
                          <span>{tr('View queue')}</span>
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Recent Orders */}
            <div className="xl:col-span-7 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
                  {tr('Recent Orders')}
                </h2>
                <Link
                  to="/admin/orders"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#4D8B38] hover:underline"
                >
                  <span>{tr('View All')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              {data.recent_orders.length === 0 ? (
                <div className="bg-white rounded-3xl border border-[#123F27]/12 p-6 text-xs text-[#687269]">
                  {tr('No orders yet.')}
                </div>
              ) : (
                <Table headers={[t('account.orderNumber'), t('admin.customers.title'), t('account.orderTotal'), t('common.status'), t('checkout.paymentMethod')]}>
                  {data.recent_orders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#FAF8EF]/60">
                      <td className="px-4 py-3 font-mono text-xs font-bold text-[#123F27]">
                        <Link
                          to={`/admin/orders/${encodeURIComponent(order.order_number)}`}
                          className="hover:underline"
                        >
                          {order.order_number}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-xs">{order.customer_name}</td>
                      <td className="px-4 py-3 font-bold text-[#123F27]">
                        {formatINR(order.total)}
                      </td>
                      <td className="px-4 py-3"><OrderStatusBadge status={order.status} /></td>
                      <td className="px-4 py-3"><PaymentStatusBadge status={order.payment_status} /></td>
                    </tr>
                  ))}
                </Table>
              )}
            </div>

            {/* Low Stock Alerts */}
            <div className="xl:col-span-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
                  {tr('Low Stock Alerts')}
                </h2>
                <Link
                  to="/admin/stock"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#4D8B38] hover:underline"
                >
                  <span>{tr('Manage Stock')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="bg-white rounded-3xl border border-[#123F27]/12 divide-y divide-[#123F27]/8 overflow-hidden">
                {data.low_stock_variants.length === 0 ? (
                  <div className="p-6 text-xs text-[#687269]">
                    {tr('All active variants are above the low-stock limit.')} ({data.low_stock_threshold})
                  </div>
                ) : (
                  data.low_stock_variants.map((v) => (
                    <div key={v.sku} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-bold text-[#123F27] truncate">{v.product_name}</div>
                        <div className="text-[#687269] font-mono text-[11px]">
                          {v.pack_size} • {v.sku}
                        </div>
                      </div>
                      <Badge tone={v.stock === 0 ? 'rose' : 'amber'}>
                        {v.stock === 0 ? tr('Out') : `${v.stock} ${tr('left')}`}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
