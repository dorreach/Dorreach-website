import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, AlertOctagon, Webhook } from 'lucide-react';
import { adminOrdersApi } from '../api';
import type { PaymentTransaction, WebhookEventRecord } from '../types';
import { formatINR } from '../../../shared/utils/format';
import { ApiClientError, type PaginationMeta } from '../../../shared/types/api';
import { EmptyState, ErrorBanner, Loader, Pagination, Table } from '../../../shared/components';

type RecTab = 'failed' | 'webhooks';

export const AdminReconciliationPage: React.FC = () => {
  const [tab, setTab] = useState<RecTab>('failed');
  const [providerFilter, setProviderFilter] = useState('ALL');
  const [failedPayments, setFailedPayments] = useState<PaymentTransaction[]>([]);
  const [webhooks, setWebhooks] = useState<WebhookEventRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    total_pages: 1,
  });
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (tab === 'failed') {
        const res = await adminOrdersApi.listFailedPayments(page);
        setFailedPayments(res.items);
        setMeta(res.meta);
      } else {
        const res = await adminOrdersApi.listWebhooks(
          page,
          providerFilter === 'ALL' ? undefined : providerFilter
        );
        setWebhooks(res.items);
        setMeta(res.meta);
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load reconciliation logs.');
    } finally {
      setIsLoading(false);
    }
  }, [tab, providerFilter, page]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link
          to="/admin/orders"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4D8B38] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Orders</span>
        </Link>
        <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
          Failed Payments & Webhook History
        </h1>
        <p className="text-xs sm:text-sm text-[#687269]">
          Audit failed Razorpay attempts and idempotent Razorpay / Shiprocket webhook deliveries.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setTab('failed');
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${
              tab === 'failed'
                ? 'bg-[#123F27] text-white'
                : 'bg-white border border-[#123F27]/12 text-[#123F27]'
            }`}
          >
            <AlertOctagon className="w-3.5 h-3.5" />
            <span>Failed Payments</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('webhooks');
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${
              tab === 'webhooks'
                ? 'bg-[#123F27] text-white'
                : 'bg-white border border-[#123F27]/12 text-[#123F27]'
            }`}
          >
            <Webhook className="w-3.5 h-3.5" />
            <span>Webhook Logs</span>
          </button>
        </div>

        {tab === 'webhooks' && (
          <select
            value={providerFilter}
            onChange={(e) => {
              setProviderFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-full bg-white border border-[#123F27]/15 text-xs font-semibold text-[#123F27]"
          >
            <option value="ALL">All Providers</option>
            <option value="RAZORPAY">RAZORPAY</option>
            <option value="SHIPROCKET">SHIPROCKET</option>
          </select>
        )}
      </div>

      {error && <ErrorBanner message={error} />}

      {isLoading ? (
        <Loader label="Loading logs..." />
      ) : tab === 'failed' ? (
        failedPayments.length === 0 ? (
          <EmptyState title="No failed payment attempts recorded." icon={<AlertOctagon className="w-6 h-6" />} />
        ) : (
          <>
            <Table headers={['Order', 'Amount', 'Gateway ID', 'Error', 'Timestamp']}>
              {failedPayments.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-mono text-xs font-bold">
                    <Link
                      to={`/admin/orders/${encodeURIComponent(p.order_number)}`}
                      className="text-[#4D8B38] hover:underline"
                    >
                      {p.order_number}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatINR(p.amount)}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[#687269]">
                    {p.razorpay_payment_id || p.razorpay_order_id || '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-rose-700">
                    {p.error_code ? `${p.error_code}: ` : ''}
                    {p.error_description || 'Payment failed'}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#687269] whitespace-nowrap">
                    {p.created_at ? new Date(p.created_at).toLocaleString('en-IN') : '—'}
                  </td>
                </tr>
              ))}
            </Table>
            <Pagination meta={meta} onPageChange={(p) => setPage(p)} />
          </>
        )
      ) : webhooks.length === 0 ? (
        <EmptyState title="No webhook events received yet." icon={<Webhook className="w-6 h-6" />} />
      ) : (
        <>
          <Table headers={['Provider', 'Event', 'Order', 'Status', 'Note', 'Timestamp']}>
            {webhooks.map((w) => (
              <tr key={w.id}>
                <td className="px-4 py-3 font-bold text-xs text-[#123F27]">{w.provider}</td>
                <td className="px-4 py-3 font-mono text-xs">{w.event_type}</td>
                <td className="px-4 py-3 font-mono text-xs">
                  {w.order_number ? (
                    <Link
                      to={`/admin/orders/${encodeURIComponent(w.order_number)}`}
                      className="text-[#4D8B38] hover:underline"
                    >
                      {w.order_number}
                    </Link>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="px-4 py-3 text-xs font-semibold">{w.status}</td>
                <td className="px-4 py-3 text-xs text-[#687269]">{w.note || '—'}</td>
                <td className="px-4 py-3 text-xs text-[#687269] whitespace-nowrap">
                  {w.created_at ? new Date(w.created_at).toLocaleString('en-IN') : '—'}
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
