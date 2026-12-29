import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ArrowRight, FileDown, Truck } from 'lucide-react';
import { ordersApi } from '../api';
import type { OrderRecord } from '../types';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/OrderStatusBadge';
import { formatINR } from '../../../shared/utils/format';
import { ApiClientError, type PaginationMeta } from '../../../shared/types/api';
import { Button, EmptyState, ErrorBanner, Loader, Pagination } from '../../../shared/components';
import { useTranslatedList, useTranslation } from '../../../i18n';

const STATUS_TABS = [
  'ALL',
  'PAYMENT_PENDING',
  'PLACED',
  'CONFIRMED',
  'PACKED',
  'SHIPPED',
  'IN_TRANSIT',
  'DELIVERED',
  'CANCELLED',
];

const STATUS_TAB_LABELS: Record<string, string> = {
  PAYMENT_PENDING: 'Payment Pending',
  PLACED: 'Placed',
  CONFIRMED: 'Confirmed',
  PACKED: 'Packed',
  SHIPPED: 'Shipped',
  IN_TRANSIT: 'In Transit',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

export const MyOrdersPage: React.FC = () => {
  const { t } = useTranslation();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 10, total: 0, total_pages: 1 });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    ordersApi
      .listMyOrders({ status: statusFilter === 'ALL' ? undefined : statusFilter, page, limit: 10 })
      .then((res) => {
        if (active) {
          setOrders(res.items);
          setMeta(res.meta);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Unable to load orders.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, page]);

  const tr = useTranslatedList(orders.flatMap((o) => o.items.map((i) => i.product_name)));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
          {t('account.myOrders')}
        </h1>
        <p className="text-xs sm:text-sm text-[#687269]">
          {t('account.orderTimeline')}
        </p>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap pb-0.5">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => {
              setStatusFilter(tab);
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              statusFilter === tab
                ? 'bg-[#123F27] text-white'
                : 'bg-white border border-[#123F27]/12 text-[#202820] hover:bg-[#EAF3DF]'
            }`}
          >
            {tab === 'ALL' ? t('common.all') : t(`orderStatus.${tab}`, undefined, STATUS_TAB_LABELS[tab] || tab.replace(/_/g, ' '))}
          </button>
        ))}
      </div>

      {error && <ErrorBanner message={error} />}

      {isLoading ? (
        <Loader label={t('common.loading')} />
      ) : orders.length === 0 ? (
        <EmptyState
          title={t('account.noOrders')}
          icon={<Package className="w-6 h-6" />}
          action={
            <Link to="/products">
              <Button size="sm">{t('cart.shopProducts')}</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const canInvoice = !(
              order.payment_method === 'RAZORPAY' && order.status === 'PAYMENT_PENDING'
            );
            return (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-[#123F27]/12 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#123F27]">
                      {order.order_number}
                    </span>
                    <OrderStatusBadge status={order.status} />
                    <PaymentStatusBadge status={order.payment_status} />
                  </div>
                  <div className="text-xs text-[#687269]">
                    {new Date(order.created_at).toLocaleString('en-IN')} • {order.items.length} item(s) •{' '}
                    {order.payment_method}
                    {order.invoice_number ? (
                      <>
                        {' '}
                        • <span className="whitespace-nowrap">{order.invoice_number}</span>
                      </>
                    ) : null}
                  </div>
                  <div className="text-xs text-[#202820] truncate">
                    {order.items.map((i) => `${tr(i.product_name)} × ${i.quantity}`).join(', ')}
                  </div>
                  {(order.awb_number || order.courier_name) && (
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#4D8B38]">
                      <Truck className="w-3.5 h-3.5" />
                      <span>
                        {order.courier_name || 'Courier'} • AWB {order.awb_number || 'Pending'}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <div className="text-lg font-bold text-[#123F27]">{formatINR(order.total)}</div>
                  <div className="flex items-center gap-2">
                    {canInvoice && (
                      <button
                        type="button"
                        onClick={() => void ordersApi.downloadMyInvoice(order.order_number)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-[11px] font-bold text-[#123F27] hover:bg-[#EAF3DF] cursor-pointer"
                        title="Download GST Invoice"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Invoice</span>
                      </button>
                    )}
                    <Link to={`/account/orders/${encodeURIComponent(order.order_number)}`}>
                      <Button
                        variant="secondary"
                        size="sm"
                        rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                      >
                        {t('common.viewDetails')}
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
          <Pagination meta={meta} onPageChange={(p) => setPage(p)} />
        </div>
      )}
    </div>
  );
};
