import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileDown, MessageCircle, RefreshCw, XCircle } from 'lucide-react';
import { ordersApi } from '../api';
import { checkoutApi } from '../../checkout/api';
import { loadRazorpayCheckoutScript } from '../../checkout/razorpayLoader';
import type { OrderRecord, TrackingEventRecord } from '../types';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/OrderStatusBadge';
import { TrackingTimeline } from '../components/TrackingTimeline';
import { formatINR } from '../../../shared/utils/format';
import { getSavedOrderWhatsAppUrl } from '../../../utils/whatsapp';
import { useStoreSettings } from '../../../shared/settings/SettingsContext';
import { ApiClientError } from '../../../shared/types/api';
import { Button, ErrorBanner, Loader, Modal } from '../../../shared/components';
import { useTranslatedList, useTranslation } from '../../../i18n';

export const OrderDetailPage: React.FC = () => {
  const { idOrNumber = '' } = useParams<{ idOrNumber: string }>();
  const { settings } = useStoreSettings();
  const { t } = useTranslation();
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [trackingEvents, setTrackingEvents] = useState<TrackingEventRecord[]>([]);

  const tr = useTranslatedList([
    ...(order?.items.flatMap((i) => [i.product_name, i.label]) || []),
    settings.manual_payment_instructions,
    'Loading order details...',
    'Order not found.',
    'Back to My Orders',
    'Placed on',
    'WhatsApp Support',
    'Items Snapshot',
    'Subtotal',
    'Delivery Charge',
    'Pending confirmation',
    'Total',
    'Delivery Address',
    'Near',
    'Phone:',
    'Note:',
    'Manual Payment Instructions',
    'Cancel Order?',
    'Keep Order',
    'Confirm Cancellation',
    'Reason (optional)',
    'Let us know why you are cancelling...',
  ]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [retryingPay, setRetryingPay] = useState(false);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);

  const loadOrder = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await ordersApi.getMyOrderTracking(idOrNumber);
      setOrder(data.order);
      setTrackingEvents(data.tracking_events || []);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load order.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadOrder();
  }, [idOrNumber]);

  const handleDownloadInvoice = async () => {
    if (!order) return;
    setDownloading(true);
    setError(null);
    try {
      await ordersApi.downloadMyInvoice(order.order_number);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not download invoice.');
    } finally {
      setDownloading(false);
    }
  };

  const handleRetryPayment = async () => {
    if (!order) return;
    setError(null);
    setRetryingPay(true);
    try {
      const ok = await loadRazorpayCheckoutScript();
      if (!ok) {
        setError('Unable to load Razorpay Checkout script.');
        setRetryingPay(false);
        return;
      }
      const init = await checkoutApi.createRazorpayOrder({ order_id: order.id });
      const RazorpayCtor = (window as unknown as {
        Razorpay?: new (opts: Record<string, unknown>) => { open: () => void };
      }).Razorpay;
      if (!RazorpayCtor) {
        setError('Razorpay SDK unavailable.');
        setRetryingPay(false);
        return;
      }
      const rzp = new RazorpayCtor({
        key: init.key_id,
        amount: init.amount_paise,
        currency: init.currency,
        name: 'DorReach',
        description: `Order ${init.order_number}`,
        order_id: init.razorpay_order_id,
        prefill: init.prefill,
        theme: { color: '#123F27' },
        handler: async (resp: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verified = await checkoutApi.verifyRazorpayPayment({
              order_id: init.order_id,
              ...resp,
            });
            setOrder(verified);
            await loadOrder();
          } catch (err) {
            setError(err instanceof ApiClientError ? err.message : 'Payment verification failed.');
          } finally {
            setRetryingPay(false);
          }
        },
        modal: {
          ondismiss: () => setRetryingPay(false),
        },
      });
      rzp.open();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to start payment retry.');
      setRetryingPay(false);
    }
  };

  const handleCancel = async () => {
    if (!order) return;
    setIsCancelling(true);
    setError(null);
    try {
      const updated = await ordersApi.cancelMyOrder(order.id, cancelReason.trim() || undefined);
      setOrder(updated);
      setCancelOpen(false);
      setCancelReason('');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not cancel order.');
    } finally {
      setIsCancelling(false);
    }
  };

  if (isLoading) return <Loader label={tr('Loading order details...')} />;
  if (!order) {
    return (
      <div className="space-y-4">
        <ErrorBanner message={error || tr('Order not found.')} />
        <Link to="/account/orders">
          <Button variant="outline" size="sm">{tr('Back to My Orders')}</Button>
        </Link>
      </div>
    );
  }

  const canCancel =
    order.status === 'PAYMENT_PENDING' || order.status === 'PLACED' || order.status === 'CONFIRMED';
  const canRetryPayment =
    order.payment_method === 'RAZORPAY' &&
    order.status !== 'CANCELLED' &&
    (order.payment_status === 'PENDING' || order.payment_status === 'FAILED');
  const canDownloadInvoice = !(
    order.payment_method === 'RAZORPAY' && order.status === 'PAYMENT_PENDING'
  );
  const gst = order.gst_breakdown;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <Link
            to="/account/orders"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4D8B38] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('account.myOrders')}</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
              {order.order_number}
            </h1>
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.payment_status} />
          </div>
          <p className="text-xs text-[#687269]">
            {tr('Placed on')} {new Date(order.created_at).toLocaleString('en-IN')} • {order.payment_method}
            {order.invoice_number ? ` • Invoice ${order.invoice_number}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canRetryPayment && (
            <Button
              size="sm"
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              isLoading={retryingPay}
              onClick={() => void handleRetryPayment()}
            >
              Retry Payment
            </Button>
          )}
          {canDownloadInvoice && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<FileDown className="w-3.5 h-3.5" />}
              isLoading={downloading}
              onClick={() => void handleDownloadInvoice()}
            >
              Invoice PDF
            </Button>
          )}
          <a
            href={getSavedOrderWhatsAppUrl(order, settings.whatsapp_number)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#EAF3DF] hover:bg-[#1E8E4E] text-[#123F27] hover:text-white text-xs font-bold transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>{tr('WhatsApp Support')}</span>
          </a>
          {canCancel && (
            <Button
              variant="danger"
              size="sm"
              leftIcon={<XCircle className="w-3.5 h-3.5" />}
              onClick={() => setCancelOpen(true)}
            >
              {t('account.cancelOrder')}
            </Button>
          )}
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="bg-white rounded-3xl border border-[#123F27]/12 p-4 sm:p-6">
        <TrackingTimeline order={order} trackingEvents={trackingEvents} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        <div className="md:col-span-7 bg-white rounded-3xl border border-[#123F27]/12 p-4 sm:p-6 space-y-4">
          <h2 className="font-serif-display text-xl font-bold text-[#123F27]">{tr('Items Snapshot')}</h2>
          <div className="divide-y divide-[#123F27]/10 text-xs sm:text-sm">
            {order.items.map((item) => (
              <div key={item.sku} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-[#123F27]">{tr(item.product_name)}</div>
                  <div className="text-xs text-[#687269]">
                    {tr(item.label)} • SKU: {item.sku}
                    {item.hsn_code ? ` • HSN: ${item.hsn_code}` : ''}
                    {item.gst_rate ? ` • GST ${item.gst_rate}%` : ''}
                  </div>
                  <div className="text-xs text-[#687269]">
                    {formatINR(item.unit_price)} × {item.quantity}
                  </div>
                </div>
                <div className="font-bold text-[#123F27] shrink-0">
                  {formatINR(item.line_total)}
                </div>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-[#123F27]/10 space-y-1.5 text-xs sm:text-sm">
            <div className="flex justify-between text-[#687269]">
              <span>{tr('Subtotal')}</span>
              <span>{formatINR(order.subtotal)}</span>
            </div>
            {gst && gst.total_gst > 0 && (
              <div className="p-2.5 rounded-xl bg-[#FAF8EF] text-xs space-y-0.5">
                <div className="flex justify-between font-bold text-[#123F27]">
                  <span>GST ({gst.supply_type === 'INTRA_STATE' ? 'Intra-State' : 'Inter-State'})</span>
                  <span>{formatINR(gst.total_gst)}</span>
                </div>
                {gst.supply_type === 'INTRA_STATE' ? (
                  <div className="flex justify-between text-[#687269]">
                    <span>CGST: {formatINR(gst.total_cgst)} • SGST: {formatINR(gst.total_sgst)}</span>
                  </div>
                ) : (
                  <div className="flex justify-between text-[#687269]">
                    <span>IGST: {formatINR(gst.total_igst)}</span>
                  </div>
                )}
              </div>
            )}
            <div className="flex justify-between text-[#687269]">
              <span>{tr('Delivery Charge')}</span>
              <span>
                {order.delivery_charge === null ? tr('Pending confirmation') : formatINR(order.delivery_charge)}
              </span>
            </div>
            {(order.payment_charge || 0) > 0 && (
              <div className="flex justify-between text-[#687269]">
                <span>Payment Charge</span>
                <span>{formatINR(order.payment_charge || 0)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold text-[#123F27] pt-1">
              <span>{tr('Total')}</span>
              <span>{formatINR(order.total)}</span>
            </div>
          </div>
        </div>

        <div className="md:col-span-5 bg-white rounded-3xl border border-[#123F27]/12 p-4 sm:p-6 space-y-4">
          <h2 className="font-serif-display text-xl font-bold text-[#123F27]">{tr('Delivery Address')}</h2>
          <div className="text-xs sm:text-sm text-[#202820] space-y-1">
            <div className="font-bold">{order.address_snapshot.label} — {order.address_snapshot.recipient_name}</div>
            <div>{order.address_snapshot.line1}</div>
            {order.address_snapshot.line2 && <div>{order.address_snapshot.line2}</div>}
            {order.address_snapshot.landmark && (
              <div className="text-[#687269]">{tr('Near')} {order.address_snapshot.landmark}</div>
            )}
            <div>
              {order.address_snapshot.city}, {order.address_snapshot.state} — {order.address_snapshot.pincode}
            </div>
            <div className="text-[#687269]">{tr('Phone:')} {order.address_snapshot.phone}</div>
          </div>
          {order.customer_note && (
            <div className="p-3 rounded-xl bg-[#FAF8EF] text-xs text-[#687269]">
              <strong className="text-[#123F27]">{tr('Note:')}</strong> {order.customer_note}
            </div>
          )}
          {order.payment_method === 'MANUAL' && settings.manual_payment_instructions && (
            <div className="p-3 rounded-xl bg-[#EAF3DF]/65 border border-[#4D8B38]/25 text-xs text-[#123F27] space-y-0.5">
              <div className="font-bold">{tr('Manual Payment Instructions')}</div>
              <p>{tr(settings.manual_payment_instructions)}</p>
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title={tr('Cancel Order?')}
        subtitle={order.order_number}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setCancelOpen(false)}>
              {tr('Keep Order')}
            </Button>
            <Button variant="danger" size="sm" isLoading={isCancelling} onClick={() => void handleCancel()}>
              {tr('Confirm Cancellation')}
            </Button>
          </>
        }
      >
        <div className="space-y-2">
          <label className="block text-xs font-bold text-[#123F27]">{tr('Reason (optional)')}</label>
          <textarea
            rows={3}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder={tr('Let us know why you are cancelling...')}
            className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
          />
        </div>
      </Modal>
    </div>
  );
};
