import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  History,
  MessageCircle,
  Package,
  Phone,
  RefreshCw,
  RotateCcw,
  Truck,
  User,
} from 'lucide-react';
import { adminOrdersApi } from '../api';
import { adminSettingsApi } from '../../settings/api';
import type { PackagePreset } from '../../settings/types';
import type { AdminOrderFullDetail, CourierQuotesResponse, PaymentStatus } from '../types';
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from '../../../features/orders/components/OrderStatusBadge';
import { TrackingTimeline } from '../../../features/orders/components/TrackingTimeline';
import { formatINR } from '../../../shared/utils/format';
import { ApiClientError } from '../../../shared/types/api';
import { Button, ErrorBanner, Loader, Modal } from '../../../shared/components';

type DetailTab =
  | 'order'
  | 'customer'
  | 'payment'
  | 'gst'
  | 'shipping'
  | 'timeline'
  | 'refunds';

const CANCELLABLE_STATUSES = new Set([
  'PAYMENT_PENDING',
  'PLACED',
  'CONFIRMED',
  'PROCESSING',
  'PACKED',
  'READY_TO_SHIP',
]);

export const AdminOrderDetailPage: React.FC = () => {
  const { idOrNumber = '' } = useParams<{ idOrNumber: string }>();

  const [detail, setDetail] = useState<AdminOrderFullDetail | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>('order');
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Status transition state
  const [deliveryCharge, setDeliveryCharge] = useState('');
  const [actionNote, setActionNote] = useState('');
  const [courierName, setCourierName] = useState('');
  const [trackingId, setTrackingId] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');

  // Payment manual update state
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('PENDING');
  const [paymentRef, setPaymentRef] = useState('');
  const [paymentNote, setPaymentNote] = useState('');

  // Shiprocket create shipment & override state
  const [srCourierId, setSrCourierId] = useState('');
  const [srCourierOverrideReason, setSrCourierOverrideReason] = useState('');
  const [srPresetCode, setSrPresetCode] = useState('');
  const [srWeightKg, setSrWeightKg] = useState('');
  const [srLength, setSrLength] = useState('');
  const [srBreadth, setSrBreadth] = useState('');
  const [srHeight, setSrHeight] = useState('');
  const [srOverrideReason, setSrOverrideReason] = useState('');
  const [srManifest, setSrManifest] = useState(true);
  const [boxPresets, setBoxPresets] = useState<PackagePreset[]>([]);
  const [liveQuotes, setLiveQuotes] = useState<CourierQuotesResponse | null>(null);
  const [quotesLoading, setQuotesLoading] = useState(false);

  // Billing reconciliation state
  const [billFreight, setBillFreight] = useState('');
  const [billAddWeight, setBillAddWeight] = useState('');
  const [billRto, setBillRto] = useState('');
  const [billCodFee, setBillCodFee] = useState('');
  const [billOther, setBillOther] = useState('');
  const [billNote, setBillNote] = useState('');

  // Cancel modal
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  // Refund modal
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');

  const hydrateFromDetail = useCallback((data: AdminOrderFullDetail) => {
    setDetail(data);
    const o = data.order;
    setDeliveryCharge(o.delivery_charge !== null ? String(o.delivery_charge) : '');
    setCourierName(o.courier_name || o.courier?.name || '');
    setTrackingId(o.awb_number || o.courier?.tracking_id || '');
    setTrackingUrl(o.tracking_url || o.courier?.tracking_url || '');
    setPaymentStatus(o.payment_status);
    setPaymentRef(o.payment_reference || '');
    const recon = data.shipment?.billing_reconciliation;
    if (recon) {
      setBillFreight(String(recon.billed_freight_charge ?? 0));
      setBillAddWeight(recon.additional_weight_charge ? String(recon.additional_weight_charge) : '');
      setBillRto(recon.rto_charge ? String(recon.rto_charge) : '');
      setBillCodFee(recon.cod_fee_actual ? String(recon.cod_fee_actual) : '');
      setBillOther(recon.other_adjustment ? String(recon.other_adjustment) : '');
      setBillNote(recon.reconciliation_note || '');
    }
  }, []);

  const handleFetchQuotes = async () => {
    if (!detail) return;
    setQuotesLoading(true);
    setError(null);
    try {
      const q = await adminOrdersApi.getCourierQuotes(detail.order.id);
      setLiveQuotes(q);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to fetch Shiprocket quotes.');
    } finally {
      setQuotesLoading(false);
    }
  };

  const reload = useCallback(async () => {
    const fresh = await adminOrdersApi.getFullDetail(idOrNumber);
    hydrateFromDetail(fresh);
  }, [idOrNumber, hydrateFromDetail]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    adminOrdersApi
      .getFullDetail(idOrNumber)
      .then((data) => {
        if (active) hydrateFromDetail(data);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Unable to load order.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    adminSettingsApi
      .getShipping()
      .then((cfg) => {
        if (active && Array.isArray(cfg.package_presets)) {
          setBoxPresets(cfg.package_presets.filter((p) => p.active));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [idOrNumber, hydrateFromDetail]);

  const runAction = async (fn: () => Promise<unknown>, okMsg: string) => {
    setError(null);
    setSuccess(null);
    setIsBusy(true);
    try {
      await fn();
      await reload();
      setActionNote('');
      setPaymentNote('');
      setSuccess(okMsg);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
          ? err.message
          : 'Action failed.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  if (isLoading) return <Loader label="Loading order details..." />;
  if (!detail) {
    return (
      <div className="space-y-4">
        <ErrorBanner message={error || 'Order not found.'} />
        <Link to="/admin/orders">
          <Button variant="outline" size="sm">Back to Orders</Button>
        </Link>
      </div>
    );
  }

  const { order, payments, refunds, invoice, shipment, tracking_events, webhook_events } = detail;
  const canCancel = CANCELLABLE_STATUSES.has(order.status);
  const totalRefunded = refunds
    .filter((r) => r.status !== 'FAILED')
    .reduce((acc, r) => acc + r.amount, 0);
  const remainingRefundable = Math.max(0, Number((order.total - totalRefunded).toFixed(2)));
  const canRefund =
    (order.payment_status === 'PAID' || order.payment_status === 'PARTIALLY_REFUNDED') &&
    remainingRefundable > 0;
  const cleanPhone = (order.address_snapshot.phone || order.customer_phone || '').replace(/[^\d]/g, '');
  const waHref = cleanPhone
    ? `https://wa.me/${cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone}?text=${encodeURIComponent(
        `Hello ${order.customer_name}, regarding your DorReach order ${order.order_number}.`
      )}`
    : null;

  const tabs: { id: DetailTab; label: string; icon: React.ReactNode }[] = [
    { id: 'order', label: 'Order Information', icon: <Package className="w-3.5 h-3.5" /> },
    { id: 'customer', label: 'Customer Information', icon: <User className="w-3.5 h-3.5" /> },
    { id: 'payment', label: 'Payment Details', icon: <CreditCard className="w-3.5 h-3.5" /> },
    { id: 'gst', label: 'GST & Invoice', icon: <FileText className="w-3.5 h-3.5" /> },
    { id: 'shipping', label: 'Shipping & Tracking', icon: <Truck className="w-3.5 h-3.5" /> },
    { id: 'timeline', label: 'Order Timeline', icon: <History className="w-3.5 h-3.5" /> },
    { id: 'refunds', label: 'Refunds & Transactions', icon: <RotateCcw className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4D8B38] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Orders</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
              {order.order_number}
            </h1>
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.payment_status} />
          </div>
          <p className="text-xs text-[#687269]">
            <strong className="text-[#123F27]">{order.customer_name}</strong> •{' '}
            {order.payment_method} • {formatINR(order.total)} • Placed{' '}
            {new Date(order.created_at).toLocaleString('en-IN')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(invoice || order.payment_method !== 'RAZORPAY' || order.payment_status === 'PAID') && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Download className="w-3.5 h-3.5" />}
              isLoading={isBusy}
              onClick={() =>
                void runAction(
                  () => adminOrdersApi.downloadInvoice(order.order_number),
                  'Invoice PDF downloaded.'
                )
              }
            >
              Invoice PDF
            </Button>
          )}
          {canRefund && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
              onClick={() => {
                setRefundAmount('');
                setRefundReason('');
                setRefundOpen(true);
              }}
            >
              Refund
            </Button>
          )}
          {canCancel && (
            <Button variant="danger" size="sm" onClick={() => setCancelOpen(true)}>
              Cancel Order
            </Button>
          )}
        </div>
      </div>

      {order.status === 'CANCELLED' &&
        (order.payment_status === 'PAID' || order.payment_status === 'PARTIALLY_REFUNDED') && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 flex items-start gap-2.5 text-xs sm:text-sm">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <strong>Refund Pending:</strong> This order was cancelled with paid amount{' '}
              {formatINR(remainingRefundable)} remaining. Open the{' '}
              <button
                type="button"
                onClick={() => setActiveTab('refunds')}
                className="underline font-bold cursor-pointer"
              >
                Refunds & Transactions
              </button>{' '}
              tab to initiate a refund.
            </div>
          </div>
        )}

      {error && <ErrorBanner message={error} />}
      {success && (
        <div className="p-3 rounded-2xl bg-[#EAF3DF] text-[#123F27] text-xs sm:text-sm flex items-center gap-2 font-semibold">
          <CheckCircle2 className="w-4 h-4 text-[#4D8B38]" />
          <span>{success}</span>
        </div>
      )}

      {/* 7-Tab Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 border-b border-[#123F27]/10">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#123F27] text-white'
                : 'bg-white text-[#123F27] border border-[#123F27]/12 hover:bg-[#EAF3DF]'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: Order Information */}
      {activeTab === 'order' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-6 space-y-4">
            <h2 className="font-serif-display text-xl font-bold text-[#123F27]">Order Items</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead className="text-[11px] uppercase tracking-wider text-[#687269] border-b border-[#123F27]/10">
                  <tr>
                    <th className="py-2 text-left">Item</th>
                    <th className="py-2 text-left">HSN / GST</th>
                    <th className="py-2 text-right">Qty</th>
                    <th className="py-2 text-right">Unit</th>
                    <th className="py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#123F27]/8">
                  {order.items.map((item) => (
                    <tr key={item.sku}>
                      <td className="py-3 pr-3">
                        <div className="font-bold text-[#123F27]">{item.product_name}</div>
                        <div className="text-[11px] text-[#687269]">
                          {item.label} • <span className="font-mono">{item.sku}</span>
                        </div>
                      </td>
                      <td className="py-3 pr-3 text-[11px] font-mono text-[#687269] whitespace-nowrap">
                        {item.hsn_code || '—'}
                        {item.gst_rate !== undefined && ` (${item.gst_rate}%)`}
                      </td>
                      <td className="py-3 text-right">{item.quantity}</td>
                      <td className="py-3 text-right whitespace-nowrap">{formatINR(item.unit_price)}</td>
                      <td className="py-3 text-right font-bold text-[#123F27] whitespace-nowrap">
                        {formatINR(item.line_total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pt-3 border-t border-[#123F27]/10 space-y-1.5 text-xs sm:text-sm max-w-sm ml-auto">
              <div className="flex justify-between text-[#687269]">
                <span>Subtotal</span>
                <span>{formatINR(order.subtotal)}</span>
              </div>
              {order.gst_breakdown && order.gst_breakdown.total_gst > 0 && (
                <div className="flex justify-between text-[#687269]">
                  <span>GST ({order.gst_breakdown.supply_type === 'INTRA_STATE' ? 'CGST+SGST' : 'IGST'})</span>
                  <span>{formatINR(order.gst_breakdown.total_gst)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#687269]">
                <span>Shipping Charge</span>
                <span>
                  {order.delivery_charge === null ? 'Not set yet' : formatINR(order.delivery_charge)}
                </span>
              </div>
              {!!order.payment_charge && order.payment_charge > 0 && (
                <div className="flex justify-between text-[#687269]">
                  <span>Payment Fee (customer)</span>
                  <span>{formatINR(order.payment_charge)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-base text-[#123F27] pt-1 border-t border-[#123F27]/10">
                <span>Grand Total</span>
                <span>{formatINR(order.total)}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-6 space-y-4">
            <h2 className="font-serif-display text-xl font-bold text-[#123F27]">Order Action</h2>

            {order.status === 'PAYMENT_PENDING' && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                Awaiting verified Razorpay payment or webhook confirmation. Do not ship before payment is verified.
              </p>
            )}

            {order.status === 'PLACED' && (
              <>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#123F27]">
                    Delivery Charge (₹) *
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={deliveryCharge}
                    onChange={(e) => {
                      if (/^\d*(\.\d{0,2})?$/.test(e.target.value)) setDeliveryCharge(e.target.value);
                    }}
                    placeholder="Enter amount (0 for free)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Optional note..."
                  value={actionNote}
                  onChange={(e) => setActionNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                />
                <Button
                  isLoading={isBusy}
                  disabled={deliveryCharge.trim() === ''}
                  className="w-full"
                  onClick={() =>
                    void runAction(
                      () =>
                        adminOrdersApi.updateStatus(order.id, {
                          status: 'CONFIRMED',
                          delivery_charge: Math.max(0, Number(deliveryCharge)),
                          note: actionNote.trim() || undefined,
                        }),
                      'Order confirmed.'
                    )
                  }
                >
                  Confirm Order
                </Button>
              </>
            )}

            {(order.status === 'CONFIRMED' || order.status === 'PROCESSING') && (
              <>
                <input
                  type="text"
                  placeholder="Packing note (optional)..."
                  value={actionNote}
                  onChange={(e) => setActionNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                />
                <Button
                  isLoading={isBusy}
                  className="w-full"
                  onClick={() =>
                    void runAction(
                      () =>
                        adminOrdersApi.updateStatus(order.id, {
                          status: 'PACKED',
                          note: actionNote.trim() || undefined,
                        }),
                      'Order marked as PACKED.'
                    )
                  }
                >
                  Mark as PACKED
                </Button>
              </>
            )}

            {(order.status === 'PACKED' || order.status === 'READY_TO_SHIP') && (
              <>
                <input
                  type="text"
                  placeholder="Courier Name (e.g. DTDC, BlueDart)"
                  value={courierName}
                  onChange={(e) => setCourierName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                />
                <input
                  type="text"
                  placeholder="AWB / Tracking ID"
                  value={trackingId}
                  onChange={(e) => setTrackingId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs font-mono"
                />
                <input
                  type="url"
                  placeholder="Tracking URL (optional)"
                  value={trackingUrl}
                  onChange={(e) => setTrackingUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                />
                <Button
                  isLoading={isBusy}
                  leftIcon={<Truck className="w-4 h-4" />}
                  className="w-full"
                  onClick={() =>
                    void runAction(
                      () =>
                        adminOrdersApi.updateStatus(order.id, {
                          status: 'SHIPPED',
                          courier_name: courierName.trim() || undefined,
                          tracking_id: trackingId.trim() || undefined,
                          tracking_url: trackingUrl.trim() || undefined,
                          note: actionNote.trim() || undefined,
                        }),
                      'Order marked as SHIPPED.'
                    )
                  }
                >
                  Mark as SHIPPED
                </Button>
                <p className="text-[11px] text-[#687269]">
                  Or open the{' '}
                  <button
                    type="button"
                    onClick={() => setActiveTab('shipping')}
                    className="text-[#4D8B38] font-bold underline cursor-pointer"
                  >
                    Shipping & Tracking
                  </button>{' '}
                  tab to create a Shiprocket shipment.
                </p>
              </>
            )}

            {['SHIPMENT_CREATED', 'PICKED_UP', 'SHIPPED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY'].includes(
              order.status
            ) && (
              <>
                <input
                  type="text"
                  placeholder="Delivery note (optional)..."
                  value={actionNote}
                  onChange={(e) => setActionNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                />
                <Button
                  isLoading={isBusy}
                  className="w-full"
                  onClick={() =>
                    void runAction(
                      () =>
                        adminOrdersApi.updateStatus(order.id, {
                          status: 'DELIVERED',
                          note: actionNote.trim() || undefined,
                        }),
                      'Order marked as DELIVERED.'
                    )
                  }
                >
                  Mark as DELIVERED
                </Button>
              </>
            )}

            {(order.status === 'DELIVERED' || order.status === 'CANCELLED' || order.status === 'RETURNED') && (
              <p className="text-xs text-[#687269]">
                This order is in a terminal state (<strong>{order.status}</strong>).
                {order.cancelled_reason && ` Reason: ${order.cancelled_reason}`}
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Customer Information */}
      {activeTab === 'customer' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-6 space-y-3 text-sm">
            <h2 className="font-serif-display text-xl font-bold text-[#123F27]">Customer Details</h2>
            <div>
              <span className="text-xs text-[#687269] block">Name</span>
              <strong className="text-[#123F27]">{order.customer_name}</strong>
            </div>
            <div>
              <span className="text-xs text-[#687269] block">Phone</span>
              <strong className="font-mono text-[#123F27]">
                {order.customer_phone || order.address_snapshot.phone}
              </strong>
            </div>
            <div>
              <span className="text-xs text-[#687269] block">Email</span>
              <strong className="text-[#123F27]">
                {order.customer_email || order.address_snapshot.email || '—'}
              </strong>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              {cleanPhone && (
                <a
                  href={`tel:${order.address_snapshot.phone}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#EAF3DF] text-[#123F27] text-xs font-bold hover:bg-[#123F27] hover:text-white transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call Customer</span>
                </a>
              )}
              {waHref && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#25D366]/15 text-[#123F27] text-xs font-bold hover:bg-[#25D366] hover:text-white transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              )}
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-6 space-y-2 text-sm">
            <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
              Delivery Address Snapshot
            </h2>
            <div className="font-bold text-[#123F27]">
              {order.address_snapshot.label} — {order.address_snapshot.recipient_name}
            </div>
            <div>{order.address_snapshot.line1}</div>
            {order.address_snapshot.line2 && <div>{order.address_snapshot.line2}</div>}
            {order.address_snapshot.landmark && (
              <div className="text-xs text-[#687269]">
                Landmark: {order.address_snapshot.landmark}
              </div>
            )}
            <div>
              {order.address_snapshot.city}
              {order.address_snapshot.district ? `, ${order.address_snapshot.district}` : ''},{' '}
              {order.address_snapshot.state} —{' '}
              <span className="font-mono font-bold">{order.address_snapshot.pincode}</span>
            </div>
            <div className="text-xs text-[#687269] pt-1">
              Phone: {order.address_snapshot.phone}
            </div>
            {order.customer_note && (
              <div className="mt-3 p-3 rounded-xl bg-[#FAF8EF] text-xs text-[#123F27]">
                <strong>Customer Note:</strong> {order.customer_note}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Payment Details */}
      {activeTab === 'payment' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
                  Payment Summary
                </h2>
                <PaymentStatusBadge status={order.payment_status} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                <div className="p-3 rounded-2xl bg-[#FAF8EF]">
                  <span className="text-[11px] text-[#687269] block">Method</span>
                  <strong className="text-[#123F27]">{order.payment_method}</strong>
                </div>
                <div className="p-3 rounded-2xl bg-[#FAF8EF]">
                  <span className="text-[11px] text-[#687269] block">Order Total</span>
                  <strong className="text-[#123F27]">{formatINR(order.total)}</strong>
                </div>
                <div className="p-3 rounded-2xl bg-[#FAF8EF]">
                  <span className="text-[11px] text-[#687269] block">Razorpay Order ID</span>
                  <strong className="font-mono text-xs text-[#123F27] break-all">
                    {order.razorpay_order_id || '—'}
                  </strong>
                </div>
                <div className="p-3 rounded-2xl bg-[#FAF8EF]">
                  <span className="text-[11px] text-[#687269] block">Razorpay Payment ID</span>
                  <strong className="font-mono text-xs text-[#123F27] break-all">
                    {order.razorpay_payment_id || '—'}
                  </strong>
                </div>
                <div className="p-3 rounded-2xl bg-[#FAF8EF]">
                  <span className="text-[11px] text-[#687269] block">Customer Checkout Fee</span>
                  <strong className="text-[#123F27]">{formatINR(order.payment_charge || 0)}</strong>
                </div>
                <div className="p-3 rounded-2xl bg-[#EAF3DF]/60">
                  <span className="text-[11px] text-[#687269] block">
                    Actual Razorpay Fee / Tax (Reconciliation)
                  </span>
                  <strong className="text-[#123F27]">
                    {order.gateway_fee_actual !== null && order.gateway_fee_actual !== undefined
                      ? `${formatINR(order.gateway_fee_actual)} (tax ${formatINR(
                          order.gateway_tax_actual || 0
                        )})`
                      : 'Pending settlement'}
                  </strong>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-6 space-y-3">
              <h3 className="font-serif-display text-lg font-bold text-[#123F27]">
                Payment Attempts ({payments.length})
              </h3>
              {payments.length === 0 ? (
                <p className="text-xs text-[#687269]">No gateway payment attempts recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="text-[11px] uppercase tracking-wider text-[#687269] border-b border-[#123F27]/10">
                      <tr>
                        <th className="py-2 text-left">Status</th>
                        <th className="py-2 text-left">Payment ID</th>
                        <th className="py-2 text-right">Amount</th>
                        <th className="py-2 text-left">Detail / Error</th>
                        <th className="py-2 text-right">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#123F27]/8">
                      {payments.map((p) => (
                        <tr key={p.id}>
                          <td className="py-2 pr-2">
                            <PaymentStatusBadge status={p.status as PaymentStatus} />
                          </td>
                          <td className="py-2 pr-2 font-mono text-[11px]">
                            {p.razorpay_payment_id || p.razorpay_order_id || '—'}
                          </td>
                          <td className="py-2 pr-2 text-right font-semibold">{formatINR(p.amount)}</td>
                          <td className="py-2 pr-2 text-[#687269]">
                            {p.error_description
                              ? `${p.error_code || 'ERROR'}: ${p.error_description}`
                              : p.payment_method_detail || p.method}
                          </td>
                          <td className="py-2 text-right whitespace-nowrap text-[#687269]">
                            {p.created_at ? new Date(p.created_at).toLocaleString('en-IN') : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-6 space-y-3.5">
            <h3 className="font-serif-display text-lg font-bold text-[#123F27]">
              Update Manual Payment Status
            </h3>
            <select
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm font-semibold text-[#123F27]"
            >
              <option value="PENDING">PENDING</option>
              <option value="AUTHORIZED">AUTHORIZED</option>
              <option value="PAID">PAID</option>
              <option value="FAILED">FAILED</option>
              <option value="PARTIALLY_REFUNDED">PARTIALLY REFUNDED</option>
              <option value="REFUNDED">REFUNDED</option>
            </select>
            <input
              type="text"
              placeholder="Reference / UTR / Cash receipt"
              value={paymentRef}
              onChange={(e) => setPaymentRef(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs font-mono"
            />
            <input
              type="text"
              placeholder="Payment note (optional)"
              value={paymentNote}
              onChange={(e) => setPaymentNote(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
            />
            <Button
              variant="secondary"
              size="sm"
              isLoading={isBusy}
              className="w-full"
              onClick={() =>
                void runAction(
                  () =>
                    adminOrdersApi.updatePayment(order.id, {
                      payment_status: paymentStatus,
                      payment_reference: paymentRef.trim() || undefined,
                      note: paymentNote.trim() || undefined,
                    }),
                  'Payment status updated.'
                )
              }
            >
              Save Payment Status
            </Button>
          </div>
        </div>
      )}

      {/* TAB 4: GST & Invoice */}
      {activeTab === 'gst' && (
        <div className="bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
                GST Tax Breakdown & Invoice
              </h2>
              {invoice ? (
                <p className="text-xs text-[#687269] mt-0.5">
                  Invoice <strong className="font-mono text-[#123F27]">{invoice.invoice_number}</strong> •
                  Issued {invoice.issued_at ? new Date(invoice.issued_at).toLocaleString('en-IN') : '—'} •
                  GSTIN: <span className="font-mono">{invoice.seller_gstin || 'Not configured'}</span>
                </p>
              ) : (
                <p className="text-xs text-[#687269] mt-0.5">
                  No invoice issued yet (issued automatically on COD/manual order creation or after Razorpay payment verification).
                </p>
              )}
            </div>
            {(invoice || order.payment_method !== 'RAZORPAY' || order.payment_status === 'PAID') && (
              <Button
                size="sm"
                leftIcon={<Download className="w-3.5 h-3.5" />}
                isLoading={isBusy}
                onClick={() =>
                  void runAction(
                    () => adminOrdersApi.downloadInvoice(order.order_number),
                    'Invoice PDF downloaded.'
                  )
                }
              >
                Download PDF Invoice
              </Button>
            )}
          </div>

          {order.gst_breakdown ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-[#FAF8EF]">
                  <span className="text-[#687269] block">Supply Type</span>
                  <strong className="text-[#123F27]">
                    {order.gst_breakdown.supply_type === 'INTRA_STATE' ? 'Intra-State' : 'Inter-State'}
                  </strong>
                </div>
                <div className="p-3 rounded-2xl bg-[#FAF8EF]">
                  <span className="text-[#687269] block">Place of Supply</span>
                  <strong className="text-[#123F27]">
                    {order.gst_breakdown.place_of_supply} ({order.gst_breakdown.place_of_supply_code})
                  </strong>
                </div>
                <div className="p-3 rounded-2xl bg-[#FAF8EF]">
                  <span className="text-[#687269] block">Taxable Value</span>
                  <strong className="text-[#123F27]">
                    {formatINR(order.gst_breakdown.total_taxable_value)}
                  </strong>
                </div>
                <div className="p-3 rounded-2xl bg-[#EAF3DF]/70">
                  <span className="text-[#687269] block">Total GST</span>
                  <strong className="text-[#123F27]">
                    {formatINR(order.gst_breakdown.total_gst)}
                  </strong>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="text-[11px] uppercase tracking-wider text-[#687269] border-b border-[#123F27]/10">
                    <tr>
                      <th className="py-2 text-left">HSN Code</th>
                      <th className="py-2 text-right">Rate</th>
                      <th className="py-2 text-right">Taxable Value</th>
                      <th className="py-2 text-right">CGST</th>
                      <th className="py-2 text-right">SGST</th>
                      <th className="py-2 text-right">IGST</th>
                      <th className="py-2 text-right">Total GST</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#123F27]/8">
                    {order.gst_breakdown.hsn_summary.map((row, idx) => (
                      <tr key={`${row.hsn_code}-${row.gst_rate}-${idx}`}>
                        <td className="py-2 font-mono font-semibold text-[#123F27]">{row.hsn_code}</td>
                        <td className="py-2 text-right">{row.gst_rate}%</td>
                        <td className="py-2 text-right">{formatINR(row.taxable_value)}</td>
                        <td className="py-2 text-right">{formatINR(row.cgst_amount)}</td>
                        <td className="py-2 text-right">{formatINR(row.sgst_amount)}</td>
                        <td className="py-2 text-right">{formatINR(row.igst_amount)}</td>
                        <td className="py-2 text-right font-bold">{formatINR(row.gst_amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="text-xs text-[#687269]">
                Shipping GST ({order.gst_breakdown.shipping_gst_rate}%):{' '}
                <strong className="text-[#123F27]">{formatINR(order.gst_breakdown.shipping_gst)}</strong>
              </div>
            </>
          ) : (
            <p className="text-xs text-[#687269]">
              This legacy order was placed before GST tax breakdowns were enabled.
            </p>
          )}
        </div>
      )}

      {/* TAB 5: Shipping & Tracking */}
      {activeTab === 'shipping' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
                  Shipment Weight &amp; Dimensions Snapshot (Admin Only)
                </h2>
                {order.shipping_snapshot && (
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      order.shipping_snapshot.is_complete
                        ? 'bg-[#EAF3DF] text-[#123F27]'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {order.shipping_snapshot.is_complete
                      ? `${order.shipping_snapshot.weight_basis} BILLING`
                      : 'MISSING SHIPPING INFO'}
                  </span>
                )}
              </div>

              {order.shipping_snapshot ? (
                <div className="space-y-4 text-xs">
                  {!order.shipping_snapshot.is_complete && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950">
                      <strong>Shipment blocked until complete:</strong> Missing mandatory shipping fields for:{' '}
                      {order.shipping_snapshot.missing_items
                        .map((m) => `${m.sku || m.product_name} (${m.missing_fields.join(', ')})`)
                        .join('; ') || 'parcel weight/dimensions'}.
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="p-2.5 rounded-xl bg-[#FAF8EF]">
                      <span className="text-[#687269] block">Net Items</span>
                      <strong className="text-[#123F27]">
                        {(order.shipping_snapshot.total_net_weight_grams / 1000).toFixed(3)} kg
                      </strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#FAF8EF]">
                      <span className="text-[#687269] block">Pkg + Box + Cushion</span>
                      <strong className="text-[#123F27]">
                        {order.shipping_snapshot.total_item_packaging_weight_grams}g +{' '}
                        {order.shipping_snapshot.outer_box_tare_grams}g +{' '}
                        {order.shipping_snapshot.fragile_cushioning_grams}g
                      </strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#FAF8EF]">
                      <span className="text-[#687269] block">Actual Packed</span>
                      <strong className="text-[#123F27]">
                        {order.shipping_snapshot.actual_packed_weight_kg.toFixed(3)} kg
                      </strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#FAF8EF]">
                      <span className="text-[#687269] block">
                        Volumetric (÷{order.shipping_snapshot.volumetric_divisor})
                      </span>
                      <strong className="text-[#123F27]">
                        {order.shipping_snapshot.volumetric_weight_kg.toFixed(3)} kg
                      </strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#EAF3DF]/70">
                      <span className="text-[#687269] block">Billable / Chargeable</span>
                      <strong className="text-[#123F27]">
                        {order.shipping_snapshot.chargeable_weight_kg.toFixed(2)} kg (slab{' '}
                        {order.shipping_snapshot.courier_slab_kg} kg)
                      </strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#FAF8EF]">
                      <span className="text-[#687269] block">Dimensions (L×W×H)</span>
                      <strong className="text-[#123F27]">
                        {order.shipping_snapshot.length_cm}×{order.shipping_snapshot.breadth_cm}×
                        {order.shipping_snapshot.height_cm} cm
                      </strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#FAF8EF]">
                      <span className="text-[#687269] block">Box Preset / Mode</span>
                      <strong className="text-[#123F27]">
                        {order.shipping_snapshot.package_preset_name ||
                          order.shipping_snapshot.package_mode}
                      </strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#FAF8EF]">
                      <span className="text-[#687269] block">Handling</span>
                      <strong className="text-[#123F27]">
                        {order.shipping_snapshot.fragile_or_liquid ? 'Fragile / Liquid' : 'Standard'}
                      </strong>
                    </div>
                  </div>

                  {order.shipping_snapshot.line_breakdown?.length > 0 && (
                    <div className="overflow-x-auto pt-1">
                      <table className="w-full text-[11px]">
                        <thead className="uppercase tracking-wider text-[#687269] border-b border-[#123F27]/10">
                          <tr>
                            <th className="py-1.5 text-left">SKU</th>
                            <th className="py-1.5 text-right">Qty</th>
                            <th className="py-1.5 text-right">Net / Pkg</th>
                            <th className="py-1.5 text-right">Line Packed</th>
                            <th className="py-1.5 text-right">Unit Box</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#123F27]/8">
                          {order.shipping_snapshot.line_breakdown.map((ln) => (
                            <tr key={ln.sku}>
                              <td className="py-1.5 font-mono font-semibold text-[#123F27]">
                                {ln.sku}
                                {ln.fragile_or_liquid && (
                                  <span className="ml-1 text-amber-700 font-sans">• Fragile</span>
                                )}
                              </td>
                              <td className="py-1.5 text-right">{ln.quantity}</td>
                              <td className="py-1.5 text-right text-[#687269]">
                                {ln.net_weight_grams ?? '—'}g / {ln.packaging_weight_grams ?? 0}g
                              </td>
                              <td className="py-1.5 text-right font-semibold">
                                {ln.line_packed_weight_grams ? `${ln.line_packed_weight_grams}g` : '—'}
                              </td>
                              <td className="py-1.5 text-right text-[#687269]">
                                {ln.length_cm && ln.breadth_cm && ln.height_cm
                                  ? `${ln.length_cm}×${ln.breadth_cm}×${ln.height_cm}`
                                  : 'Missing'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {order.shipping_override_history && order.shipping_override_history.length > 0 && (
                    <div className="pt-2 border-t border-[#123F27]/10 space-y-1.5">
                      <div className="font-bold text-[#123F27] uppercase tracking-wider text-[10px]">
                        Manual Shipping Override Audit Log
                      </div>
                      {[...order.shipping_override_history].reverse().map((ev, idx) => (
                        <div key={idx} className="p-2 rounded-xl bg-[#FAF8EF] text-[11px] text-[#687269]">
                          <strong className="text-[#123F27]">{ev.actor_name}</strong> •{' '}
                          {new Date(ev.timestamp).toLocaleString('en-IN')} — <em>{ev.reason}</em>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[#687269]">
                  Legacy order placed before shipping weight snapshots were introduced.
                </p>
              )}
            </div>

            <div className="bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
                  Shipment Details
                </h2>
                {shipment?.awb_number && (
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                    isLoading={isBusy}
                    onClick={() =>
                      void runAction(
                        () => adminOrdersApi.syncTracking(order.id),
                        'Tracking synced from Shiprocket.'
                      )
                    }
                  >
                    Sync Tracking
                  </Button>
                )}
              </div>

              {shipment ? (
                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 rounded-2xl bg-[#FAF8EF]">
                      <span className="text-[11px] text-[#687269] block">Courier</span>
                      <strong className="text-[#123F27]">{shipment.courier_name || '—'}</strong>
                    </div>
                    <div className="p-3 rounded-2xl bg-[#FAF8EF]">
                      <span className="text-[11px] text-[#687269] block">AWB Number</span>
                      <strong className="font-mono text-[#123F27]">{shipment.awb_number || 'Pending'}</strong>
                    </div>
                    <div className="p-3 rounded-2xl bg-[#FAF8EF]">
                      <span className="text-[11px] text-[#687269] block">Provider / Status</span>
                      <strong className="text-[#123F27]">
                        {shipment.provider} • {shipment.status}
                      </strong>
                    </div>
                    <div className="p-3 rounded-2xl bg-[#FAF8EF]">
                      <span className="text-[11px] text-[#687269] block">Weight / Dims</span>
                      <strong className="text-[#123F27]">
                        {shipment.weight_kg ? `${shipment.weight_kg} kg` : '—'}
                        {shipment.dimensions_cm
                          ? ` • ${shipment.dimensions_cm.length}×${shipment.dimensions_cm.breadth}×${shipment.dimensions_cm.height} cm`
                          : ''}
                      </strong>
                    </div>
                  </div>
                  {shipment.last_error && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                      <strong>Last Shipment Error:</strong> {shipment.last_error}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {(shipment.tracking_url || order.tracking_url) && (
                      <a
                        href={shipment.tracking_url || order.tracking_url || '#'}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#EAF3DF] text-[#123F27] text-xs font-bold"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open Tracking</span>
                      </a>
                    )}
                    {(shipment.label_url || order.label_url) && (
                      <a
                        href={shipment.label_url || order.label_url || '#'}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#123F27]/15 text-[#123F27] text-xs font-bold"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Shipping Label</span>
                      </a>
                    )}
                    {(shipment.manifest_url || order.manifest_url) && (
                      <a
                        href={shipment.manifest_url || order.manifest_url || '#'}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#123F27]/15 text-[#123F27] text-xs font-bold"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Manifest</span>
                      </a>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#687269]">
                  No Shiprocket shipment created yet. Click <strong>Fetch Live Quotes</strong> to compare couriers, or click <strong>Create Shipment</strong> to auto-select the best eligible courier.
                </p>
              )}
            </div>

            {/* Automatic Courier Selection & Billing Reconciliation */}
            {shipment && (
              <div className="bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-serif-display text-lg font-bold text-[#123F27]">
                    Selection Audit &amp; Billing Reconciliation
                  </h3>
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                    {shipment.selection_strategy && (
                      <span className="px-2 py-0.5 rounded-full bg-[#EAF3DF] text-[#123F27]">
                        Strategy: {shipment.selection_strategy}
                      </span>
                    )}
                    {shipment.auto_selected && (
                      <span className="px-2 py-0.5 rounded-full bg-[#123F27] text-white">
                        AUTO-SELECTED
                      </span>
                    )}
                    {shipment.courier_override && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                        MANUAL OVERRIDE
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div className="p-2.5 rounded-xl bg-[#FAF8EF]">
                    <span className="text-[#687269] block">Quoted Total</span>
                    <strong className="text-[#123F27]">
                      {shipment.quoted_total !== null && shipment.quoted_total !== undefined
                        ? formatINR(shipment.quoted_total)
                        : '—'}
                    </strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FAF8EF]">
                    <span className="text-[#687269] block">Final Billed</span>
                    <strong className="text-[#123F27]">
                      {shipment.billing_reconciliation
                        ? formatINR(shipment.billing_reconciliation.final_billed_amount)
                        : '—'}
                    </strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FAF8EF]">
                    <span className="text-[#687269] block">Variance</span>
                    <strong
                      className={
                        (shipment.billing_reconciliation?.billing_variance || 0) > 0
                          ? 'text-rose-700'
                          : 'text-[#4D8B38]'
                      }
                    >
                      {shipment.billing_reconciliation
                        ? `${shipment.billing_reconciliation.billing_variance >= 0 ? '+' : ''}${formatINR(
                            shipment.billing_reconciliation.billing_variance
                          )}`
                        : '—'}
                    </strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FAF8EF]">
                    <span className="text-[#687269] block">ETD / Rating</span>
                    <strong className="text-[#123F27]">
                      {shipment.estimated_delivery_date || '—'}
                      {shipment.courier_rating ? ` • ★${shipment.courier_rating}` : ''}
                    </strong>
                  </div>
                </div>

                {shipment.courier_override_reason && (
                  <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                    <strong>Override reason:</strong> {shipment.courier_override_reason}
                  </p>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] pt-1">
                  <div>
                    <span className="text-[#687269] block">Freight (₹)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={billFreight}
                      onChange={(e) => {
                        if (/^\d*(\.\d{0,2})?$/.test(e.target.value)) setBillFreight(e.target.value);
                      }}
                      placeholder="0"
                      className="w-full px-2 py-1.5 rounded-lg bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                    />
                  </div>
                  <div>
                    <span className="text-[#687269] block">+Weight (₹)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={billAddWeight}
                      onChange={(e) => {
                        if (/^\d*(\.\d{0,2})?$/.test(e.target.value)) setBillAddWeight(e.target.value);
                      }}
                      placeholder="0"
                      className="w-full px-2 py-1.5 rounded-lg bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                    />
                  </div>
                  <div>
                    <span className="text-[#687269] block">RTO (₹)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={billRto}
                      onChange={(e) => {
                        if (/^\d*(\.\d{0,2})?$/.test(e.target.value)) setBillRto(e.target.value);
                      }}
                      placeholder="0"
                      className="w-full px-2 py-1.5 rounded-lg bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                    />
                  </div>
                  <div>
                    <span className="text-[#687269] block">COD Fee (₹)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={billCodFee}
                      onChange={(e) => {
                        if (/^\d*(\.\d{0,2})?$/.test(e.target.value)) setBillCodFee(e.target.value);
                      }}
                      placeholder="0"
                      className="w-full px-2 py-1.5 rounded-lg bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                    />
                  </div>
                  <div>
                    <span className="text-[#687269] block">Other Adj (₹)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={billOther}
                      onChange={(e) => {
                        if (/^-?\d*(\.\d{0,2})?$/.test(e.target.value)) setBillOther(e.target.value);
                      }}
                      placeholder="0"
                      className="w-full px-2 py-1.5 rounded-lg bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                    />
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={billNote}
                    onChange={(e) => setBillNote(e.target.value)}
                    placeholder="Reconciliation note (e.g. Shiprocket weight dispute #...)"
                    className="flex-1 px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    isLoading={isBusy}
                    onClick={() =>
                      void runAction(
                        () =>
                          adminOrdersApi.updateShippingBilling(order.id, {
                            billed_freight_charge: Number(billFreight) || 0,
                            additional_weight_charge: Number(billAddWeight) || 0,
                            rto_charge: Number(billRto) || 0,
                            cod_fee_actual: Number(billCodFee) || 0,
                            other_adjustment: Number(billOther) || 0,
                            reconciliation_note: billNote.trim() || undefined,
                          }),
                        'Courier billing reconciliation updated.'
                      )
                    }
                  >
                    Save Billing Adjustment
                  </Button>
                </div>
              </div>
            )}

            {/* Live / Saved Courier Quotations Comparison */}
            <div className="bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-serif-display text-lg font-bold text-[#123F27]">
                    Courier Quotations &amp; Rate Comparison
                  </h3>
                  {(liveQuotes?.strategy_used || shipment?.selection_strategy) && (
                    <p className="text-[11px] text-[#687269]">
                      Strategy:{' '}
                      <strong>{liveQuotes?.strategy_used || shipment?.selection_strategy}</strong>
                      {liveQuotes?.fallback_used ? ' (fallback applied)' : ''}
                    </p>
                  )}
                </div>
                {!shipment?.awb_number && (
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                    isLoading={quotesLoading}
                    onClick={() => void handleFetchQuotes()}
                  >
                    Fetch Live Quotes
                  </Button>
                )}
              </div>

              {(() => {
                const quoteRows = liveQuotes?.quotations || shipment?.courier_quotations || [];
                if (quoteRows.length === 0) {
                  return (
                    <p className="text-xs text-[#687269]">
                      {liveQuotes?.message ||
                        'No courier quotations cached yet. Fetch live quotes or create a shipment to compare Shiprocket partners.'}
                    </p>
                  );
                }
                return (
                  <div className="overflow-x-auto">
                    <table className="w-full text-[11px]">
                      <thead className="uppercase tracking-wider text-[#687269] border-b border-[#123F27]/10">
                        <tr>
                          <th className="py-2 text-left">Courier</th>
                          <th className="py-2 text-right">Rate / COD</th>
                          <th className="py-2 text-right">Total</th>
                          <th className="py-2 text-center">ETD</th>
                          <th className="py-2 text-center">Perf (R/P/D/RTO)</th>
                          <th className="py-2 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#123F27]/8">
                        {quoteRows.map((q) => (
                          <tr
                            key={q.courier_company_id}
                            className={
                              q.selected
                                ? 'bg-[#EAF3DF]/60'
                                : !q.eligible
                                ? 'opacity-60'
                                : ''
                            }
                          >
                            <td className="py-2 pr-2">
                              <div className="font-bold text-[#123F27] flex items-center gap-1.5 flex-wrap">
                                <span>{q.courier_name}</span>
                                {q.selected && (
                                  <span className="px-1.5 py-0.5 rounded bg-[#123F27] text-white text-[9px]">
                                    AUTO
                                  </span>
                                )}
                                {q.is_recommended && (
                                  <span className="px-1.5 py-0.5 rounded bg-[#D9B65D]/30 text-[#123F27] text-[9px]">
                                    SR REC
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-[#687269] font-mono">
                                ID {q.courier_company_id}
                                {q.selection_score !== null && q.selection_score !== undefined
                                  ? ` • Score ${q.selection_score}`
                                  : ''}
                              </div>
                              {!q.eligible && q.excluded_reason && (
                                <div className="text-[10px] text-rose-700 font-semibold">
                                  Excluded: {q.excluded_reason}
                                </div>
                              )}
                            </td>
                            <td className="py-2 pr-2 text-right whitespace-nowrap">
                              {formatINR(q.rate)} / {formatINR(q.cod_charges)}
                            </td>
                            <td className="py-2 pr-2 text-right font-bold text-[#123F27] whitespace-nowrap">
                              {formatINR(q.total_quoted_rate)}
                            </td>
                            <td className="py-2 pr-2 text-center whitespace-nowrap">
                              {q.etd || `${q.estimated_delivery_days}d`}
                            </td>
                            <td className="py-2 pr-2 text-center whitespace-nowrap text-[#687269]">
                              {q.rating}/{q.pickup_performance}/{q.delivery_performance}/{q.rto_performance}
                            </td>
                            <td className="py-2 text-right whitespace-nowrap">
                              {!shipment?.awb_number && q.eligible ? (
                                <button
                                  type="button"
                                  onClick={() => setSrCourierId(String(q.courier_company_id))}
                                  className="px-2 py-1 rounded-full bg-white border border-[#123F27]/20 text-[10px] font-bold text-[#123F27] hover:bg-[#123F27] hover:text-white cursor-pointer"
                                >
                                  {srCourierId === String(q.courier_company_id) ? 'Selected' : 'Use'}
                                </button>
                              ) : (
                                <span className="text-[#687269]">—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>

            <div className="bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-6 space-y-3">
              <h3 className="font-serif-display text-lg font-bold text-[#123F27]">
                Courier Scan Events ({tracking_events.length})
              </h3>
              {tracking_events.length === 0 ? (
                <p className="text-xs text-[#687269]">No live courier scans recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {tracking_events.map((ev) => (
                    <div key={ev.id} className="p-3 rounded-2xl bg-[#FAF8EF] text-xs flex justify-between gap-3">
                      <div>
                        <div className="font-bold text-[#123F27]">
                          {ev.activity || ev.status_label}
                        </div>
                        <div className="text-[#687269]">
                          {ev.location || 'Transit Hub'} • {ev.source}
                          {ev.mapped_status ? ` → ${ev.mapped_status}` : ''}
                        </div>
                      </div>
                      <div className="text-[#687269] whitespace-nowrap">
                        {ev.event_time ? new Date(ev.event_time).toLocaleString('en-IN') : ''}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            {!shipment?.awb_number && order.status !== 'CANCELLED' && order.status !== 'DELIVERED' && (
              <div className="bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-6 space-y-3">
                <h3 className="font-serif-display text-lg font-bold text-[#123F27]">
                  {shipment ? 'Retry Shiprocket Shipment' : 'Create Shiprocket Shipment'}
                </h3>
                <p className="text-[11px] text-[#687269]">
                  Leave overrides blank to use the order&apos;s backend-calculated snapshot. Any manual override requires an audit reason.
                </p>
                <div className="space-y-2">
                  <select
                    value={srPresetCode}
                    onChange={(e) => setSrPresetCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                  >
                    <option value="">Use auto-calculated box preset</option>
                    {boxPresets.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.name} ({p.length_cm}×{p.breadth_cm}×{p.height_cm} cm, max {p.max_weight_grams}g)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Courier ID (optional)"
                    value={srCourierId}
                    onChange={(e) => {
                      if (/^\d*$/.test(e.target.value)) setSrCourierId(e.target.value);
                    }}
                    className="px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Override Weight kg"
                    value={srWeightKg}
                    onChange={(e) => {
                      if (/^\d*(\.\d{0,2})?$/.test(e.target.value)) setSrWeightKg(e.target.value);
                    }}
                    className="px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Override L cm"
                    value={srLength}
                    onChange={(e) => {
                      if (/^\d*(\.\d{0,1})?$/.test(e.target.value)) setSrLength(e.target.value);
                    }}
                    className="px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Override W cm"
                    value={srBreadth}
                    onChange={(e) => {
                      if (/^\d*(\.\d{0,1})?$/.test(e.target.value)) setSrBreadth(e.target.value);
                    }}
                    className="px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Override H cm"
                    value={srHeight}
                    onChange={(e) => {
                      if (/^\d*(\.\d{0,1})?$/.test(e.target.value)) setSrHeight(e.target.value);
                    }}
                    className="px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                  />
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#123F27] cursor-pointer px-1">
                    <input
                      type="checkbox"
                      checked={srManifest}
                      onChange={(e) => setSrManifest(e.target.checked)}
                      className="accent-[#123F27]"
                    />
                    <span>Manifest</span>
                  </label>
                </div>
                {(srCourierId) && (
                  <input
                    type="text"
                    placeholder="Reason for overriding auto-selected courier (optional)"
                    value={srCourierOverrideReason}
                    onChange={(e) => setSrCourierOverrideReason(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-amber-50/70 border border-amber-300 text-xs"
                  />
                )}
                {(srPresetCode || srWeightKg || srLength || srBreadth || srHeight) && (
                  <input
                    type="text"
                    placeholder="Reason for manual shipping override (required) *"
                    value={srOverrideReason}
                    onChange={(e) => setSrOverrideReason(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-amber-50/70 border border-amber-300 text-xs"
                  />
                )}
                <div className="flex flex-col gap-2">
                  {(srCourierId) && (
                  <input
                    type="text"
                    placeholder="Reason for overriding auto-selected courier (optional)"
                    value={srCourierOverrideReason}
                    onChange={(e) => setSrCourierOverrideReason(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-amber-50/70 border border-amber-300 text-xs"
                  />
                )}
                {(srPresetCode || srWeightKg || srLength || srBreadth || srHeight) && (
                    <Button
                      variant="outline"
                      size="sm"
                      isLoading={isBusy}
                      disabled={srOverrideReason.trim().length < 3}
                      className="w-full"
                      onClick={() =>
                        void runAction(async () => {
                          await adminOrdersApi.overrideShipping(order.id, {
                            package_preset_code: srPresetCode || undefined,
                            weight_kg: srWeightKg ? Number(srWeightKg) : undefined,
                            length_cm: srLength ? Number(srLength) : undefined,
                            breadth_cm: srBreadth ? Number(srBreadth) : undefined,
                            height_cm: srHeight ? Number(srHeight) : undefined,
                            override_reason: srOverrideReason.trim(),
                          });
                          setSrOverrideReason('');
                        }, 'Shipping weight/dimensions override saved with audit log.')
                      }
                    >
                      Save Override Only
                    </Button>
                  )}
                  <Button
                    isLoading={isBusy}
                    leftIcon={<Truck className="w-4 h-4" />}
                    className="w-full"
                    onClick={() =>
                      void runAction(
                        () =>
                          adminOrdersApi.createShipment(order.id, {
                            courier_company_id: srCourierId ? Number(srCourierId) : undefined,
                            courier_override_reason: srCourierOverrideReason.trim() || undefined,
                            package_preset_code: srPresetCode || undefined,
                            weight_kg: srWeightKg ? Number(srWeightKg) : undefined,
                            length_cm: srLength ? Number(srLength) : undefined,
                            breadth_cm: srBreadth ? Number(srBreadth) : undefined,
                            height_cm: srHeight ? Number(srHeight) : undefined,
                            override_reason: srOverrideReason.trim() || undefined,
                            generate_manifest: srManifest,
                          }),
                        'Shiprocket shipment created.'
                      )
                    }
                  >
                    {shipment ? 'Retry Shipment' : 'Create Shipment'}
                  </Button>
                </div>
              </div>
            )}

            <div className="bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-6 space-y-3">
              <h3 className="font-serif-display text-lg font-bold text-[#123F27]">
                Manual Courier Override
              </h3>
              <input
                type="text"
                placeholder="Courier Name"
                value={courierName}
                onChange={(e) => setCourierName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
              />
              <input
                type="text"
                placeholder="AWB / Tracking ID"
                value={trackingId}
                onChange={(e) => setTrackingId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs font-mono"
              />
              <input
                type="url"
                placeholder="Tracking URL"
                value={trackingUrl}
                onChange={(e) => setTrackingUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
              />
              <Button
                variant="secondary"
                size="sm"
                isLoading={isBusy}
                className="w-full"
                onClick={() =>
                  void runAction(
                    () =>
                      adminOrdersApi.updateTracking(order.id, {
                        courier_name: courierName.trim() || undefined,
                        tracking_id: trackingId.trim() || undefined,
                        tracking_url: trackingUrl.trim() || undefined,
                      }),
                    'Courier tracking updated.'
                  )
                }
              >
                Save Tracking Info
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: Order Timeline */}
      {activeTab === 'timeline' && (
        <div className="bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-6">
          <TrackingTimeline
            order={order}
            shipment={shipment}
            trackingEvents={tracking_events}
          />
        </div>
      )}

      {/* TAB 7: Refunds & Transactions */}
      {activeTab === 'refunds' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
                  Refunds ({refunds.length})
                </h2>
                <p className="text-xs text-[#687269]">
                  Total Paid: <strong>{formatINR(order.total)}</strong> • Refunded:{' '}
                  <strong>{formatINR(totalRefunded)}</strong> • Remaining:{' '}
                  <strong className="text-[#123F27]">{formatINR(remainingRefundable)}</strong>
                </p>
              </div>
              {canRefund && (
                <Button
                  size="sm"
                  leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                  onClick={() => {
                    setRefundAmount('');
                    setRefundReason('');
                    setRefundOpen(true);
                  }}
                >
                  Initiate Refund
                </Button>
              )}
            </div>

            {refunds.length === 0 ? (
              <p className="text-xs text-[#687269]">No refunds have been issued for this order.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="text-[11px] uppercase tracking-wider text-[#687269] border-b border-[#123F27]/10">
                    <tr>
                      <th className="py-2 text-left">Refund ID</th>
                      <th className="py-2 text-left">Mode</th>
                      <th className="py-2 text-left">Status</th>
                      <th className="py-2 text-right">Amount</th>
                      <th className="py-2 text-left">Reason</th>
                      <th className="py-2 text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#123F27]/8">
                    {refunds.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2 pr-2 font-mono">{r.razorpay_refund_id || r.id.slice(-8)}</td>
                        <td className="py-2 pr-2">{r.mode}</td>
                        <td className="py-2 pr-2 font-bold text-[#123F27]">{r.status}</td>
                        <td className="py-2 pr-2 text-right font-bold">{formatINR(r.amount)}</td>
                        <td className="py-2 pr-2 text-[#687269]">{r.reason || '—'}</td>
                        <td className="py-2 text-right text-[#687269] whitespace-nowrap">
                          {r.created_at ? new Date(r.created_at).toLocaleString('en-IN') : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-6 space-y-3">
            <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
              Webhook History ({webhook_events.length})
            </h2>
            {webhook_events.length === 0 ? (
              <p className="text-xs text-[#687269]">No webhooks logged for this order yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="text-[11px] uppercase tracking-wider text-[#687269] border-b border-[#123F27]/10">
                    <tr>
                      <th className="py-2 text-left">Provider</th>
                      <th className="py-2 text-left">Event</th>
                      <th className="py-2 text-left">Status</th>
                      <th className="py-2 text-left">Note</th>
                      <th className="py-2 text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#123F27]/8">
                    {webhook_events.map((w) => (
                      <tr key={w.id}>
                        <td className="py-2 pr-2 font-bold text-[#123F27]">{w.provider}</td>
                        <td className="py-2 pr-2 font-mono">{w.event_type}</td>
                        <td className="py-2 pr-2">{w.status}</td>
                        <td className="py-2 pr-2 text-[#687269]">{w.note || '—'}</td>
                        <td className="py-2 text-right text-[#687269] whitespace-nowrap">
                          {w.created_at ? new Date(w.created_at).toLocaleString('en-IN') : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Cancel Modal */}
      <Modal
        isOpen={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel Order (Admin)"
        subtitle={order.order_number}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setCancelOpen(false)}>
              Back
            </Button>
            <Button
              variant="danger"
              size="sm"
              isLoading={isBusy}
              onClick={() =>
                void runAction(async () => {
                  await adminOrdersApi.cancelOrder(
                    order.id,
                    cancelReason.trim() || 'Cancelled by admin.'
                  );
                  setCancelOpen(false);
                  setCancelReason('');
                }, 'Order cancelled and stock restored.')
              }
            >
              Confirm Cancel
            </Button>
          </>
        }
      >
        <textarea
          rows={3}
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          placeholder="Reason for cancellation..."
          className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
        />
      </Modal>

      {/* Refund Modal */}
      <Modal
        isOpen={refundOpen}
        onClose={() => setRefundOpen(false)}
        title={`Initiate Refund (${order.payment_method})`}
        subtitle={`Order ${order.order_number} • Max refundable: ${formatINR(remainingRefundable)}`}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setRefundOpen(false)}>
              Back
            </Button>
            <Button
              variant="danger"
              size="sm"
              isLoading={isBusy}
              disabled={refundReason.trim().length < 3}
              onClick={() =>
                void runAction(async () => {
                  await adminOrdersApi.refundOrder(order.id, {
                    amount: refundAmount.trim() === '' ? undefined : Number(refundAmount),
                    reason: refundReason.trim(),
                  });
                  setRefundOpen(false);
                  setRefundAmount('');
                  setRefundReason('');
                }, 'Refund processed.')
              }
            >
              Process Refund
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm">
          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#123F27]">
              Amount (₹) — leave blank for full refund ({formatINR(remainingRefundable)})
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={refundAmount}
              onChange={(e) => {
                if (/^\d*(\.\d{0,2})?$/.test(e.target.value)) setRefundAmount(e.target.value);
              }}
              placeholder={`e.g. ${remainingRefundable}`}
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#123F27]">Reason *</label>
            <textarea
              rows={3}
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              placeholder="Explain why this refund is being issued..."
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
            />
          </div>
          <p className="text-[11px] text-[#687269]">
            {order.payment_method === 'RAZORPAY' && order.razorpay_payment_id
              ? 'This will call Razorpay Refund API securely from the backend.'
              : 'This records a manual refund entry (ensure you have refunded the customer via bank/UPI).'}
          </p>
        </div>
      </Modal>
    </div>
  );
};
