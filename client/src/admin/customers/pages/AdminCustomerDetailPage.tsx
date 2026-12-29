import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { adminCustomersApi } from '../api';
import type { CustomerDetailResponse } from '../types';
import { OrderStatusBadge, PaymentStatusBadge } from '../../../features/orders/components/OrderStatusBadge';
import { formatINR } from '../../../shared/utils/format';
import { ApiClientError } from '../../../shared/types/api';
import { Badge, Button, ErrorBanner, Loader, Pagination, Table } from '../../../shared/components';
import { useTranslatedList, useTranslation } from '../../../i18n';

export const AdminCustomerDetailPage: React.FC = () => {
  const { id = '' } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const tr = useTranslatedList([
    'Loading customer history...',
    'Customer not found.',
    'Back to Customers',
    'orders',
    'Total spent',
    'Blocked',
    'Active',
    'Unblock Customer',
    'Block Customer',
    'Saved Addresses',
    'No saved addresses.',
    'Default',
    'Order History',
    'No orders placed yet.',
    'Order #',
    'Date',
    'Total',
    'Status',
    'Payment',
    'Open',
    'View',
  ]);
  const [data, setData] = useState<CustomerDetailResponse | null>(null);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (targetPage = page) => {
    setIsLoading(true);
    setError(null);
    try {
      setData(await adminCustomersApi.getDetail(id, targetPage));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load customer.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load(page);
  }, [id, page]);

  const handleToggleBlock = async () => {
    if (!data) return;
    try {
      await adminCustomersApi.setBlocked(id, !data.customer.is_blocked);
      await load(page);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Action failed.');
    }
  };

  if (isLoading) return <Loader label={tr('Loading customer history...')} />;
  if (!data) {
    return (
      <div className="space-y-4">
        <ErrorBanner message={error || tr('Customer not found.')} />
        <Link to="/admin/customers">
          <Button variant="outline" size="sm">{tr('Back to Customers')}</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/admin/customers"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4D8B38] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{tr('Back to Customers')}</span>
          </Link>
          <div className="flex items-center gap-2.5">
            <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
              {data.customer.name}
            </h1>
            <Badge tone={data.customer.is_blocked ? 'rose' : 'green'}>
              {data.customer.is_blocked ? tr('Blocked') : tr('Active')}
            </Badge>
          </div>
          <p className="text-xs text-[#687269]">
            {data.customer.email || '—'} • {data.customer.phone || '—'} • {data.customer.order_count}{' '}
            {tr('orders')} • {tr('Total spent')} {formatINR(data.customer.total_spent)}
          </p>
        </div>

        <Button
          variant={data.customer.is_blocked ? 'secondary' : 'danger'}
          size="sm"
          onClick={() => void handleToggleBlock()}
        >
          {data.customer.is_blocked ? tr('Unblock Customer') : tr('Block Customer')}
        </Button>
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="space-y-3">
        <h2 className="font-serif-display text-xl font-bold text-[#123F27]">{tr('Saved Addresses')}</h2>
        {data.addresses.length === 0 ? (
          <p className="text-xs text-[#687269]">{tr('No saved addresses.')}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.addresses.map((addr) => (
              <div
                key={addr.id}
                className="bg-white rounded-2xl border border-[#123F27]/12 p-4 text-xs space-y-0.5"
              >
                <div className="font-bold text-[#123F27]">
                  {addr.label} — {addr.recipient_name} {addr.is_default ? `(${tr('Default')})` : ''}
                </div>
                <div>
                  {addr.line1}
                  {addr.line2 ? `, ${addr.line2}` : ''}
                </div>
                <div className="text-[#687269]">
                  {addr.city}, {addr.state} — {addr.pincode} • {addr.phone}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3">
        <h2 className="font-serif-display text-xl font-bold text-[#123F27]">{tr('Order History')}</h2>
        {data.orders.length === 0 ? (
          <p className="text-xs text-[#687269]">{tr('No orders placed yet.')}</p>
        ) : (
          <>
            <Table headers={[t('account.orderNumber'), t('account.orderDate'), t('account.orderTotal'), t('common.status'), t('checkout.paymentMethod'), tr('Open')]}>
              {data.orders.map((order) => (
                <tr key={order.id} className="hover:bg-[#FAF8EF]/60">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-[#123F27]">
                    {order.order_number}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#687269]">
                    {new Date(order.created_at).toLocaleDateString('en-IN')}
                  </td>
                  <td className="px-4 py-3 font-bold">{formatINR(order.total)}</td>
                  <td className="px-4 py-3"><OrderStatusBadge status={order.status} /></td>
                  <td className="px-4 py-3"><PaymentStatusBadge status={order.payment_status} /></td>
                  <td className="px-4 py-3">
                    <Link
                      to={`/admin/orders/${encodeURIComponent(order.order_number)}`}
                      className="text-xs font-bold text-[#4D8B38] hover:underline"
                    >
                      {tr('View')}
                    </Link>
                  </td>
                </tr>
              ))}
            </Table>
            <Pagination meta={data.orders_meta} onPageChange={(p) => setPage(p)} />
          </>
        )}
      </div>
    </div>
  );
};
