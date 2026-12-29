import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, FileDown, MessageCircle, ShoppingBag, Truck } from 'lucide-react';
import { checkoutApi } from '../api';
import { ordersApi } from '../../orders/api';
import type { Order } from '../types';
import { formatINR } from '../../../shared/utils/format';
import { getSavedOrderWhatsAppUrl } from '../../../utils/whatsapp';
import { useStoreSettings } from '../../../shared/settings/SettingsContext';
import { ApiClientError } from '../../../shared/types/api';
import { Badge, Button, ErrorBanner, Loader } from '../../../shared/components';
import { useTranslation, useTranslatedList } from '../../../i18n';

export const OrderSuccessPage: React.FC = () => {
  const { orderNumber = '' } = useParams<{ orderNumber: string }>();
  const { settings } = useStoreSettings();
  const { t } = useTranslation();
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const tr = useTranslatedList([
    ...(order?.items.flatMap((i) => [i.product_name, i.label]) || []),
    settings.manual_payment_instructions,
    'Loading order confirmation...',
    'Order not found.',
    'Back to Products',
    'Subtotal',
    'Shipping Charge',
    'Manual Payment Instructions',
    'Delivery Address',
    'View & Track Order',
    'Continue Shopping',
  ]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    checkoutApi
      .getOrderByNumber(orderNumber)
      .then((data) => {
        if (active) setOrder(data);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Unable to load order.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderNumber]);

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

  if (isLoading) return <Loader fullPage label={tr('Loading order confirmation...')} />;
  if (!order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 space-y-4">
        <ErrorBanner message={error || tr('Order not found.')} />
        <Link to="/products">
          <Button variant="outline" size="sm">{tr('Back to Products')}</Button>
        </Link>
      </div>
    );
  }

  const whatsappUrl = getSavedOrderWhatsAppUrl(order, settings.whatsapp_number);
  const gst = order.gst_breakdown;
  const canDownloadInvoice = !(
    order.payment_method === 'RAZORPAY' && order.status === 'PAYMENT_PENDING'
  );

  return (
    <div className="bg-[#FAF8EF] min-h-[75vh] py-8 sm:py-12 px-3 sm:px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-10 shadow-sm space-y-6">
        {error && <ErrorBanner message={error} />}

        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-full bg-[#EAF3DF] text-[#4D8B38] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <span className="inline-block px-3 py-1 rounded-full bg-[#EAF3DF] text-[#123F27] text-xs font-bold">
            {order.payment_status === 'PAID'
              ? 'Payment Verified & Order Confirmed'
              : t('checkout.orderSuccessTitle')}
          </span>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
            {order.address_snapshot.recipient_name}
          </h1>
          <p className="text-xs sm:text-sm text-[#687269]">
            {t('account.orderNumber')}:{' '}
            <strong className="font-mono text-[#123F27]">{order.order_number}</strong>
            {order.invoice_number && (
              <>
                {' '}• Invoice:{' '}
                <strong className="font-mono text-[#123F27]">{order.invoice_number}</strong>
              </>
            )}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Badge tone="green">{t(`orderStatus.${order.status}`, undefined, order.status)}</Badge>
            <Badge tone="gold">
              {order.payment_method} • {t(`orderStatus.${order.payment_status}`, undefined, order.payment_status)}
            </Badge>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#FAF8EF] border border-[#123F27]/10 space-y-2 text-xs sm:text-sm">
          <div className="font-bold text-[#123F27]">{t('checkout.orderSummary')}</div>
          {order.items.map((item) => (
            <div key={item.sku} className="flex justify-between gap-2 text-[#202820]">
              <span>
                {tr(item.product_name)} ({tr(item.label)}) × {item.quantity}
              </span>
              <span className="font-semibold shrink-0">{formatINR(item.line_total)}</span>
            </div>
          ))}
          <div className="pt-2 border-t border-[#123F27]/10 space-y-1 text-xs">
            <div className="flex justify-between text-[#687269]">
              <span>{tr('Subtotal')}</span>
              <span>{formatINR(order.subtotal)}</span>
            </div>
            {gst && gst.total_gst > 0 && (
              <div className="flex justify-between text-[#687269]">
                <span>
                  GST ({gst.supply_type === 'INTRA_STATE' ? 'CGST + SGST' : 'IGST'})
                </span>
                <span>{formatINR(gst.total_gst)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#687269]">
              <span>{tr('Shipping Charge')}</span>
              <span>
                {order.delivery_charge === null
                  ? 'Confirmed before dispatch'
                  : formatINR(order.delivery_charge)}
              </span>
            </div>
            {(order.payment_charge || 0) > 0 && (
              <div className="flex justify-between text-[#687269]">
                <span>Payment Charge</span>
                <span>{formatINR(order.payment_charge || 0)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-[#123F27] text-base pt-1">
              <span>Total</span>
              <span>{formatINR(order.total)}</span>
            </div>
          </div>
        </div>

        {(order.awb_number || order.courier_name) && (
          <div className="p-4 rounded-2xl bg-[#EAF3DF]/60 border border-[#4D8B38]/25 text-xs flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#123F27] font-semibold">
              <Truck className="w-4 h-4 text-[#4D8B38]" />
              <span>
                {order.courier_name || 'Courier'} • AWB:{' '}
                <span className="font-mono">{order.awb_number || 'Pending'}</span>
              </span>
            </div>
            {order.tracking_url && (
              <a
                href={order.tracking_url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-bold text-[#123F27]"
              >
                Track Package
              </a>
            )}
          </div>
        )}

        {order.payment_method === 'MANUAL' && settings.manual_payment_instructions && (
          <div className="p-4 rounded-2xl bg-[#EAF3DF]/65 border border-[#4D8B38]/25 text-xs sm:text-sm text-[#123F27] space-y-1">
            <div className="font-bold">{tr('Manual Payment Instructions')}</div>
            <p className="text-[#202820] leading-relaxed">{tr(settings.manual_payment_instructions)}</p>
          </div>
        )}

        <div className="p-4 rounded-2xl bg-[#FAF8EF] border border-[#123F27]/10 text-xs text-[#687269] space-y-1">
          <div className="font-bold text-[#123F27]">
            {tr('Delivery Address')} ({order.address_snapshot.label})
          </div>
          <div className="text-[#202820]">
            {order.address_snapshot.recipient_name}, {order.address_snapshot.line1}
            {order.address_snapshot.line2 ? `, ${order.address_snapshot.line2}` : ''}
          </div>
          <div>
            {order.address_snapshot.city}, {order.address_snapshot.state} —{' '}
            {order.address_snapshot.pincode} • {order.address_snapshot.phone}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <Link to={`/account/orders/${encodeURIComponent(order.order_number)}`}>
            <Button size="md" className="w-full">
              {tr('View & Track Order')}
            </Button>
          </Link>

          {canDownloadInvoice && (
            <Button
              variant="outline"
              size="md"
              leftIcon={<FileDown className="w-4 h-4" />}
              isLoading={downloading}
              onClick={() => void handleDownloadInvoice()}
              className="w-full"
            >
              Download GST Invoice
            </Button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-1">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-xs font-bold text-[#1E8E4E] hover:underline"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{t('checkout.shareOnWhatsApp')}</span>
          </a>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4D8B38] hover:underline"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{tr('Continue Shopping')}</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
