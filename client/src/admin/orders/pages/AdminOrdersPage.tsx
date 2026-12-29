import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  ClipboardList,
  Download,
  Eye,
  FileText,
  Search,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import { adminOrdersApi } from '../api';
import type { AdminOrder } from '../types';
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from '../../../features/orders/components/OrderStatusBadge';
import { formatINR } from '../../../shared/utils/format';
import { ApiClientError, type PaginationMeta } from '../../../shared/types/api';
import {
  Button,
  EmptyState,
  ErrorBanner,
  Loader,
  Pagination,
  Table,
} from '../../../shared/components';
import { useTranslatedList, useTranslation } from '../../../i18n';

const STATUS_TABS = [
  'ALL',
  'PAYMENT_PENDING',
  'PLACED',
  'CONFIRMED',
  'PACKED',
  'SHIPMENT_CREATED',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'RTO_INITIATED',
  'CANCELLED',
];

const STATUS_TAB_LABELS: Record<string, string> = {
  PAYMENT_PENDING: 'Payment Pending',
  PLACED: 'Placed',
  CONFIRMED: 'Confirmed',
  PACKED: 'Packed',
  SHIPMENT_CREATED: 'Shipment Created',
  IN_TRANSIT: 'In Transit',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered',
  RTO_INITIATED: 'RTO Initiated',
  CANCELLED: 'Cancelled',
};

const SHIPPING_FILTERS = [
  'ALL',
  'SHIPMENT_CREATED',
  'PICKED_UP',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'DELIVERY_FAILED',
  'RTO_INITIATED',
  'RETURNED',
  'CANCELLED',
];

export const AdminOrdersPage: React.FC = () => {
  const { t } = useTranslation();
  const tr = useTranslatedList([
    'Open',
    'Export CSV',
    'Failed Payments & Webhooks',
    'Payment Method',
    'Shipping Status',
    'Invoice / AWB',
  ]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 15,
    total: 0,
    total_pages: 1,
  });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [shippingFilter, setShippingFilter] = useState('ALL');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed === debouncedSearch) return;
    const timer = window.setTimeout(() => {
      setDebouncedSearch(trimmed);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [search, debouncedSearch]);

  const loadOrders = useCallback(async () => {
    const reqId = ++requestSeqRef.current;
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminOrdersApi.list({
        search: debouncedSearch || undefined,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        shipping_status: shippingFilter === 'ALL' ? undefined : shippingFilter,
        payment_status: paymentFilter === 'ALL' ? undefined : paymentFilter,
        payment_method: methodFilter === 'ALL' ? undefined : methodFilter,
        page,
        limit: 15,
      });
      if (reqId !== requestSeqRef.current) return;
      setOrders(res.items);
      setMeta(res.meta);
    } catch (err) {
      if (reqId !== requestSeqRef.current) return;
      setError(err instanceof ApiClientError ? err.message : 'Failed to load orders.');
    } finally {
      if (reqId === requestSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, [debouncedSearch, statusFilter, shippingFilter, paymentFilter, methodFilter, page]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const handleExportCsv = async () => {
    setIsExporting(true);
    setError(null);
    try {
      await adminOrdersApi.exportCsv({
        search: search.trim() || undefined,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        shipping_status: shippingFilter === 'ALL' ? undefined : shippingFilter,
        payment_status: paymentFilter === 'ALL' ? undefined : paymentFilter,
        payment_method: methodFilter === 'ALL' ? undefined : methodFilter,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CSV export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
          {t('admin.orders.title')}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/admin/orders/courier-performance">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<BarChart3 className="w-3.5 h-3.5" />}
            >
              Courier Performance
            </Button>
          </Link>
          <Link to="/admin/orders/reconciliation">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ShieldAlert className="w-3.5 h-3.5" />}
            >
              {tr('Failed Payments & Webhooks')}
            </Button>
          </Link>
          <Button
            variant="secondary"
            size="sm"
            isLoading={isExporting}
            leftIcon={<Download className="w-3.5 h-3.5" />}
            onClick={() => void handleExportCsv()}
          >
            {tr('Export CSV')}
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#123F27]/12 space-y-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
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
                  : 'bg-[#FAF8EF] text-[#202820] hover:bg-[#EAF3DF]'
              }`}
            >
              {tab === 'ALL'
                ? t('common.all')
                : STATUS_TAB_LABELS[tab] || tab.replace(/_/g, ' ')}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 pt-2 border-t border-[#123F27]/8">
          <div className="relative lg:col-span-5">
            <Search className="w-4 h-4 text-[#687269] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t('admin.orders.searchPlaceholder')}
              className="w-full pl-9 pr-3 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
            />
          </div>

          <select
            value={paymentFilter}
            onChange={(e) => {
              setPaymentFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by payment status"
            className="lg:col-span-2 px-3 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs font-semibold text-[#123F27]"
          >
            <option value="ALL">Payment: All</option>
            <option value="PENDING">PENDING</option>
            <option value="AUTHORIZED">AUTHORIZED</option>
            <option value="PAID">PAID</option>
            <option value="FAILED">FAILED</option>
            <option value="PARTIALLY_REFUNDED">PARTIALLY REFUNDED</option>
            <option value="REFUNDED">REFUNDED</option>
          </select>

          <select
            value={methodFilter}
            onChange={(e) => {
              setMethodFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by payment method"
            className="lg:col-span-2 px-3 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs font-semibold text-[#123F27]"
          >
            <option value="ALL">{tr('Payment Method')}: All</option>
            <option value="RAZORPAY">RAZORPAY</option>
            <option value="COD">COD</option>
            <option value="MANUAL">MANUAL</option>
          </select>

          <select
            value={shippingFilter}
            onChange={(e) => {
              setShippingFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by shipping status"
            className="lg:col-span-3 px-3 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs font-semibold text-[#123F27]"
          >
            <option value="ALL">{tr('Shipping Status')}: All</option>
            {SHIPPING_FILTERS.filter((s) => s !== 'ALL').map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      {isLoading ? (
        <Loader label={t('common.loading')} />
      ) : orders.length === 0 ? (
        <EmptyState
          title={t('common.noResults')}
          icon={<ClipboardList className="w-6 h-6" />}
        />
      ) : (
        <>
          <Table
            headers={[
              t('account.orderNumber'),
              t('account.orderDate'),
              t('admin.customers.title'),
              t('account.orderTotal'),
              t('common.status'),
              t('checkout.paymentMethod'),
              tr('Invoice / AWB'),
              t('common.actions'),
            ]}
          >
            {orders.map((order) => (
              <tr key={order.id} className="hover:bg-[#FAF8EF]/60">
                <td className="px-4 py-3 font-mono text-xs font-bold text-[#123F27] whitespace-nowrap">
                  {order.order_number}
                </td>
                <td className="px-4 py-3 text-xs text-[#687269] whitespace-nowrap">
                  {new Date(order.created_at).toLocaleDateString('en-IN')}
                </td>
                <td className="px-4 py-3">
                  <div className="font-semibold text-[#123F27]">{order.customer_name}</div>
                  <div className="text-[11px] text-[#687269]">
                    {order.customer_phone || order.customer_email || order.address_snapshot.phone}
                  </div>
                </td>
                <td className="px-4 py-3 font-bold text-[#123F27] whitespace-nowrap">
                  <div>{formatINR(order.total)}</div>
                  {order.gst_breakdown && order.gst_breakdown.total_gst > 0 && (
                    <div className="text-[10px] font-normal text-[#687269]">
                      GST {formatINR(order.gst_breakdown.total_gst)}
                    </div>
                  )}
                </td>
                <td className="px-4 py-3">
                  <OrderStatusBadge status={order.status} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-col items-start gap-0.5">
                    <PaymentStatusBadge status={order.payment_status} />
                    <span className="text-[10px] text-[#687269] font-semibold">
                      {order.payment_method}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 text-[11px] text-[#687269] whitespace-nowrap">
                  {order.invoice_number ? (
                    <div className="inline-flex items-center gap-1 font-mono text-[#123F27] font-semibold">
                      <FileText className="w-3 h-3 text-[#4D8B38]" />
                      {order.invoice_number}
                    </div>
                  ) : (
                    <div className="text-[#687269]/70">—</div>
                  )}
                  {(order.awb_number || order.courier?.tracking_id) && (
                    <div className="inline-flex items-center gap-1 font-mono mt-0.5">
                      <Truck className="w-3 h-3 text-[#4D8B38]" />
                      {order.awb_number || order.courier?.tracking_id}
                    </div>
                  )}
                </td>
                <td className="px-4 py-3">
                  <Link
                    to={`/admin/orders/${encodeURIComponent(order.order_number)}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#EAF3DF] text-[#123F27] text-xs font-bold hover:bg-[#123F27] hover:text-white transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{tr('Open')}</span>
                  </Link>
                </td>
              </tr>
            ))}
          </Table>
          <Pagination meta={meta} onPageChange={(p) => setPage(p)} />
        </>
      )}
    </div>
  );
};
