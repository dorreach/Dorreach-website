import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Plus,
  ShieldCheck,
  Banknote,
  CreditCard,
  ArrowLeft,
  Truck,
  Smartphone,
  AlertCircle,
  Loader2,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { useCart } from '../../../context/CartContext';
import { useAuth } from '../../auth/AuthContext';
import { checkoutApi } from '../api';
import { loadRazorpayCheckoutScript } from '../razorpayLoader';
import type {
  Address,
  CheckoutQuote,
  CreateAddressPayload,
  PaymentMethod,
} from '../types';
import { formatINR } from '../../../shared/utils/format';
import { ApiClientError } from '../../../shared/types/api';
import { Button, EmptyState, ErrorBanner, Loader, Modal } from '../../../shared/components';
import { useTranslatedList, useTranslation } from '../../../i18n';

function makeIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

const EMPTY_ADDRESS: CreateAddressPayload = {
  label: 'Home',
  recipient_name: '',
  phone: '',
  email: '',
  line1: '',
  line2: '',
  city: '',
  district: '',
  state: 'Telangana',
  pincode: '',
  landmark: '',
  is_default: true,
};

interface RazorpayInstance {
  open: () => void;
  on: (event: string, handler: (resp: { error?: { code?: string; description?: string; metadata?: { payment_id?: string } } }) => void) => void;
}

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useTranslation();
  const { items, subtotal, totalItems, hasUnavailableItems, isSyncing, refreshCart } = useCart();
  const tr = useTranslatedList([
    ...items.flatMap((i) => [i.name, i.packLabel, i.issue]),
    'Loading your cart...',
    'Your cart is empty',
    'Add pure honey, ghee, cold-pressed oils, or spices before checking out.',
    'Shop Products',
    'Continue Shopping',
    'Loading saved addresses...',
    'No saved delivery addresses yet. Add one to place your order.',
    'Add Delivery Address',
    'Default',
    'Near',
    'Preferred delivery time, landmark instructions, etc.',
    'Cancel',
    'Save Address',
    'Online Payment (Razorpay)',
    'UPI, Cards, Netbanking & Wallets',
    'Set as default delivery address',
    'By placing this order you agree to our',
    'Terms',
    'and',
    'Refund Policy',
  ]);

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [selectedCourierId, setSelectedCourierId] = useState<number | undefined>(undefined);
  const [customerNote, setCustomerNote] = useState('');

  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const [isLoadingAddresses, setIsLoadingAddresses] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPlacing, setIsPlacing] = useState(false);
  const [pendingRetryOrder, setPendingRetryOrder] = useState<{
    order_id: string;
    order_number: string;
  } | null>(null);

  const [addrModalOpen, setAddrModalOpen] = useState(false);
  const [addrForm, setAddrForm] = useState<CreateAddressPayload>({
    ...EMPTY_ADDRESS,
    recipient_name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
  });
  const [addrError, setAddrError] = useState<string | null>(null);
  const [isSavingAddr, setIsSavingAddr] = useState(false);

  const idempotencyKeyRef = useRef<string>(makeIdempotencyKey());
  const methodInitializedRef = useRef(false);

  useEffect(() => {
    let active = true;
    setIsLoadingAddresses(true);
    checkoutApi
      .listAddresses()
      .then((list) => {
        if (!active) return;
        setAddresses(list);
        const def = list.find((a) => a.is_default) || list[0];
        if (def) setSelectedAddressId(def.id);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Unable to load addresses.');
        }
      })
      .finally(() => {
        if (active) setIsLoadingAddresses(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshQuote = useCallback(
    async (addrId: string, method: PaymentMethod, courierId?: number) => {
      if (!addrId || items.length === 0) return;
      setQuoteLoading(true);
      setQuoteError(null);
      try {
        const q = await checkoutApi.validateCheckout({
          address_id: addrId,
          payment_method: method,
          courier_company_id: courierId,
        });
        setQuote(q);
        // Default to Razorpay on first load ONLY when server says Razorpay is configured & available
        if (!methodInitializedRef.current) {
          methodInitializedRef.current = true;
          if (q.payment_options.razorpay_available && method !== 'RAZORPAY') {
            setPaymentMethod('RAZORPAY');
          }
        }
      } catch (err) {
        setQuoteError(err instanceof ApiClientError ? err.message : 'Could not calculate checkout totals.');
      } finally {
        setQuoteLoading(false);
      }
    },
    [items.length]
  );

  useEffect(() => {
    if (selectedAddressId && items.length > 0) {
      void refreshQuote(selectedAddressId, paymentMethod, selectedCourierId);
    }
  }, [selectedAddressId, paymentMethod, selectedCourierId, items.length, refreshQuote]);

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddrError(null);
    setIsSavingAddr(true);
    try {
      const created = await checkoutApi.createAddress({
        ...addrForm,
        recipient_name: addrForm.recipient_name.trim(),
        phone: addrForm.phone.trim(),
        email: addrForm.email?.trim() || null,
        line1: addrForm.line1.trim(),
        line2: addrForm.line2?.trim() || null,
        city: addrForm.city.trim(),
        district: addrForm.district?.trim() || addrForm.city.trim(),
        state: addrForm.state.trim(),
        pincode: addrForm.pincode.trim(),
        landmark: addrForm.landmark?.trim() || null,
      });
      setAddresses((prev) => [
        created,
        ...prev.map((a) => (created.is_default ? { ...a, is_default: false } : a)),
      ]);
      setSelectedAddressId(created.id);
      setSelectedCourierId(undefined);
      setAddrModalOpen(false);
      setAddrForm({
        ...EMPTY_ADDRESS,
        recipient_name: user?.name || '',
        phone: user?.phone || '',
        email: user?.email || '',
      });
    } catch (err) {
      setAddrError(err instanceof ApiClientError ? err.message : 'Failed to save address.');
    } finally {
      setIsSavingAddr(false);
    }
  };

  const launchRazorpay = async (retryOrderId?: string) => {
    setError(null);
    setIsPlacing(true);
    try {
      const sdkLoaded = await loadRazorpayCheckoutScript();
      if (!sdkLoaded) {
        setError('Unable to load Razorpay Checkout script. Please check your connection and try again.');
        setIsPlacing(false);
        return;
      }

      const init = await checkoutApi.createRazorpayOrder(
        retryOrderId
          ? { order_id: retryOrderId }
          : {
              address_id: selectedAddressId,
              customer_note: customerNote.trim() || undefined,
              courier_company_id: selectedCourierId,
            },
        retryOrderId ? undefined : idempotencyKeyRef.current
      );
      setPendingRetryOrder({ order_id: init.order_id, order_number: init.order_number });

      const RazorpayCtor = (window as unknown as {
        Razorpay?: new (opts: Record<string, unknown>) => RazorpayInstance;
      }).Razorpay;
      if (!RazorpayCtor) {
        setError('Razorpay SDK unavailable. Please refresh and try again.');
        setIsPlacing(false);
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
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature,
            });
            idempotencyKeyRef.current = makeIdempotencyKey();
            setPendingRetryOrder(null);
            await refreshCart();
            navigate(`/orders/${encodeURIComponent(verified.order_number)}/success`, {
              replace: true,
            });
          } catch (err) {
            setError(
              err instanceof ApiClientError
                ? `${err.message} If money was debited, wait a moment — our webhook will auto-confirm your order.`
                : 'Payment verification failed. Please retry or check My Orders.'
            );
          } finally {
            setIsPlacing(false);
          }
        },
        modal: {
          ondismiss: async () => {
            await checkoutApi
              .markRazorpayFailed({
                order_id: init.order_id,
                razorpay_order_id: init.razorpay_order_id,
                error_code: 'CHECKOUT_DISMISSED',
                error_description: 'Customer closed the Razorpay checkout popup.',
              })
              .catch(() => {});
            setError(`Payment was not completed for ${init.order_number}. You can retry anytime below.`);
            setIsPlacing(false);
          },
        },
      });

      rzp.on('payment.failed', async (failResp) => {
        const desc = failResp.error?.description || 'Payment failed at gateway.';
        await checkoutApi
          .markRazorpayFailed({
            order_id: init.order_id,
            razorpay_order_id: init.razorpay_order_id,
            razorpay_payment_id: failResp.error?.metadata?.payment_id,
            error_code: failResp.error?.code || 'GATEWAY_FAILED',
            error_description: desc,
          })
          .catch(() => {});
        setError(`Payment failed: ${desc}. Please retry payment.`);
        setIsPlacing(false);
      });

      rzp.open();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to initialize Razorpay payment.'
      );
      setIsPlacing(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      setError('Please select or add a delivery address.');
      return;
    }
    if (hasUnavailableItems) {
      setError('Please review unavailable items in your cart first.');
      return;
    }
    if (quote?.serviceability.provider_configured && !quote.serviceability.serviceable) {
      setError(quote.serviceability.message || 'Delivery is not available to this PIN code.');
      return;
    }
    if (isPlacing) return;

    if (paymentMethod === 'RAZORPAY') {
      await launchRazorpay(pendingRetryOrder?.order_id);
      return;
    }

    setError(null);
    setIsPlacing(true);
    try {
      const order = await checkoutApi.placeOrder(
        {
          address_id: selectedAddressId,
          payment_method: paymentMethod,
          customer_note: customerNote.trim() || undefined,
          courier_company_id: selectedCourierId,
        },
        idempotencyKeyRef.current
      );
      idempotencyKeyRef.current = makeIdempotencyKey();
      await refreshCart();
      navigate(`/orders/${encodeURIComponent(order.order_number)}/success`, { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Could not place your order. Please try again.'
      );
    } finally {
      setIsPlacing(false);
    }
  };

  if (isSyncing && items.length === 0) {
    return <Loader fullPage label={tr('Loading your cart...')} />;
  }

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EmptyState
          title={tr('Your cart is empty')}
          description={tr('Add pure honey, ghee, cold-pressed oils, or spices before checking out.')}
          action={
            <Link to="/products">
              <Button size="sm">{tr('Shop Products')}</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const displayTotal = quote ? quote.total : subtotal;
  const gst = quote?.gst_breakdown;
  const isIntra = gst?.supply_type === 'INTRA_STATE';
  const rzpAvailable = quote?.payment_options.razorpay_available ?? false;
  const codEnabled = quote?.payment_options.cod_enabled ?? true;
  const manualEnabled = quote?.payment_options.manual_enabled ?? true;

  return (
    <div className="bg-[#FAF8EF] min-h-screen pb-24">
      <div className="bg-white border-b border-[#123F27]/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div>
            <Link
              to="/products"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4D8B38] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{tr('Continue Shopping')}</span>
            </Link>
            <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27] mt-1">
              {t('checkout.title')}
            </h1>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <div className="lg:col-span-7 space-y-5">
          {error && (
            <div className="space-y-2">
              <ErrorBanner message={error} />
              {pendingRetryOrder && paymentMethod === 'RAZORPAY' && (
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                  isLoading={isPlacing}
                  onClick={() => void launchRazorpay(pendingRetryOrder.order_id)}
                >
                  Retry Payment for {pendingRetryOrder.order_number}
                </Button>
              )}
            </div>
          )}

          {quoteError && <ErrorBanner message={quoteError} />}

          {/* 1. Delivery Address */}
          <section className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-[#123F27]/12 space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27] flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#4D8B38]" />
                <span>1. {t('checkout.deliveryAddress')}</span>
              </h2>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Plus className="w-3.5 h-3.5" />}
                onClick={() => {
                  setAddrError(null);
                  setAddrForm({
                    ...EMPTY_ADDRESS,
                    recipient_name: user?.name || '',
                    phone: user?.phone || '',
                    email: user?.email || '',
                  });
                  setAddrModalOpen(true);
                }}
              >
                {t('account.addAddress')}
              </Button>
            </div>

            {isLoadingAddresses ? (
              <Loader label={tr('Loading saved addresses...')} />
            ) : addresses.length === 0 ? (
              <div className="p-5 rounded-2xl bg-[#FAF8EF] border border-[#123F27]/10 text-xs sm:text-sm text-[#687269] text-center space-y-3">
                <p>{tr('No saved delivery addresses yet. Add one to place your order.')}</p>
                <Button size="sm" onClick={() => setAddrModalOpen(true)}>
                  {tr('Add Delivery Address')}
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {addresses.map((addr) => {
                  const selected = selectedAddressId === addr.id;
                  return (
                    <label
                      key={addr.id}
                      className={`block p-3.5 sm:p-4 rounded-2xl border cursor-pointer transition-all ${
                        selected
                          ? 'bg-[#EAF3DF]/60 border-[#123F27] shadow-2xs'
                          : 'bg-[#FAF8EF]/60 border-[#123F27]/12 hover:border-[#4D8B38]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="delivery_address"
                          checked={selected}
                          onChange={() => {
                            setSelectedAddressId(addr.id);
                            setSelectedCourierId(undefined);
                            setPendingRetryOrder(null);
                          }}
                          className="mt-1 accent-[#123F27]"
                        />
                        <div className="text-xs sm:text-sm space-y-0.5 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-[#123F27]">{addr.label}</span>
                            <span className="text-[#687269]">• {addr.recipient_name}</span>
                            {addr.is_default && (
                              <span className="px-2 py-0.5 rounded-full bg-white border border-[#4D8B38]/30 text-[10px] font-bold text-[#4D8B38]">
                                {tr('Default')}
                              </span>
                            )}
                          </div>
                          <div className="text-[#202820]">
                            {addr.line1}
                            {addr.line2 ? `, ${addr.line2}` : ''}
                            {addr.landmark ? ` (${tr('Near')} ${addr.landmark})` : ''}
                          </div>
                          <div className="text-[#687269]">
                            {addr.city}
                            {addr.district && addr.district !== addr.city ? `, ${addr.district}` : ''}
                            , {addr.state} — {addr.pincode} • {addr.phone}
                          </div>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}

            {/* Serviceability & Courier Options */}
            {quote && (
              <div
                className={`p-3.5 rounded-2xl border text-xs space-y-2.5 ${
                  quote.serviceability.serviceable
                    ? 'bg-[#EAF3DF]/45 border-[#4D8B38]/25 text-[#123F27]'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold">
                  {quote.serviceability.serviceable ? (
                    <CheckCircle2 className="w-4 h-4 text-[#4D8B38] shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span>{quote.serviceability.message}</span>
                </div>

                {quote.serviceability.couriers.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#4D8B38] flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5" />
                      <span>Available Couriers (Shiprocket)</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {quote.serviceability.couriers.slice(0, 4).map((c) => {
                        const active =
                          selectedCourierId === c.courier_company_id ||
                          (!selectedCourierId && c === quote.serviceability.couriers[0]);
                        return (
                          <button
                            key={c.courier_company_id}
                            type="button"
                            onClick={() => setSelectedCourierId(c.courier_company_id)}
                            className={`text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                              active
                                ? 'bg-white border-[#123F27] shadow-2xs'
                                : 'bg-white/70 border-[#123F27]/12 hover:border-[#4D8B38]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 font-bold text-[#123F27]">
                              <span className="truncate">{c.courier_name}</span>
                              <span>
                                {quote.serviceability.free_shipping_applied
                                  ? 'FREE'
                                  : formatINR(c.rate)}
                              </span>
                            </div>
                            <div className="text-[10px] text-[#687269]">
                              {c.etd || `${c.estimated_delivery_days} days`}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 2. Payment Method */}
          <section className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-[#123F27]/12 space-y-4">
            <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
              2. {t('checkout.paymentMethod')}
            </h2>

            <div className="space-y-2.5">
              {/* Razorpay */}
              <label
                className={`block p-3.5 sm:p-4 rounded-2xl border transition-all ${
                  !rzpAvailable
                    ? 'opacity-65 bg-[#FAF8EF]/40 border-[#123F27]/10 cursor-not-allowed'
                    : paymentMethod === 'RAZORPAY'
                      ? 'bg-[#EAF3DF]/60 border-[#123F27] cursor-pointer'
                      : 'bg-[#FAF8EF]/60 border-[#123F27]/12 hover:border-[#4D8B38] cursor-pointer'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="payment_method"
                    disabled={!rzpAvailable}
                    checked={paymentMethod === 'RAZORPAY'}
                    onChange={() => setPaymentMethod('RAZORPAY')}
                    className="mt-1 accent-[#123F27]"
                  />
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-sm font-bold text-[#123F27] flex items-center gap-1.5 flex-wrap">
                      <Smartphone className="w-4 h-4 text-[#4D8B38]" />
                      <span>{tr('Online Payment (Razorpay)')}</span>
                      {rzpAvailable ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#4D8B38] text-white text-[10px] font-bold">
                          Instant GST Invoice
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                          Configure Keys in Server
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#687269]">{tr('UPI, Cards, Netbanking & Wallets')}</p>
                  </div>
                </div>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {codEnabled && (
                  <label
                    className={`p-3.5 sm:p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 ${
                      paymentMethod === 'COD'
                        ? 'bg-[#EAF3DF]/60 border-[#123F27]'
                        : 'bg-[#FAF8EF]/60 border-[#123F27]/12 hover:border-[#4D8B38]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      checked={paymentMethod === 'COD'}
                      onChange={() => setPaymentMethod('COD')}
                      className="mt-1 accent-[#123F27]"
                    />
                    <div className="space-y-0.5">
                      <div className="text-sm font-bold text-[#123F27] flex items-center gap-1.5">
                        <Banknote className="w-4 h-4 text-[#4D8B38]" />
                        <span>{t('checkout.cod')}</span>
                      </div>
                      {quote && quote.payment_options.cod_fee > 0 && (
                        <div className="text-[11px] text-[#687269]">
                          +{formatINR(quote.payment_options.cod_fee)} COD fee
                        </div>
                      )}
                    </div>
                  </label>
                )}

                {manualEnabled && (
                  <label
                    className={`p-3.5 sm:p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 ${
                      paymentMethod === 'MANUAL'
                        ? 'bg-[#EAF3DF]/60 border-[#123F27]'
                        : 'bg-[#FAF8EF]/60 border-[#123F27]/12 hover:border-[#4D8B38]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      checked={paymentMethod === 'MANUAL'}
                      onChange={() => setPaymentMethod('MANUAL')}
                      className="mt-1 accent-[#123F27]"
                    />
                    <div className="text-sm font-bold text-[#123F27] flex items-center gap-1.5">
                      <CreditCard className="w-4 h-4 text-[#4D8B38]" />
                      <span>{t('checkout.manual')}</span>
                    </div>
                  </label>
                )}
              </div>
            </div>
          </section>

          {/* 3. Order Note */}
          <section className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-[#123F27]/12 space-y-2.5">
            <label htmlFor="checkout-note" className="block font-serif-display text-lg font-bold text-[#123F27]">
              3. {t('checkout.orderNotes')}
            </label>
            <textarea
              id="checkout-note"
              rows={2}
              value={customerNote}
              onChange={(e) => setCustomerNote(e.target.value)}
              placeholder={tr('Preferred delivery time, landmark instructions, etc.')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
            />
          </section>
        </div>

        {/* Right: Server-Authoritative Pricing & GST Breakdown */}
        <aside className="lg:col-span-5 bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-[#123F27]/12 space-y-4 lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
              {t('checkout.orderSummary')} ({totalItems})
            </h2>
            {quoteLoading && <Loader2 className="w-4 h-4 text-[#4D8B38] animate-spin" />}
          </div>

          <div className="divide-y divide-[#123F27]/10 max-h-64 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item.itemKey} className="py-2.5 flex items-center gap-3 text-xs">
                {item.image && (
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-12 h-12 rounded-xl object-cover bg-[#FAF8EF] shrink-0"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-[#123F27] truncate">{tr(item.name)}</div>
                  <div className="text-[#687269]">
                    {tr(item.packLabel)} × {item.quantity} • {formatINR(item.unitPrice)} ea
                  </div>
                  {item.issue && <div className="text-rose-700 font-bold">{tr(item.issue)}</div>}
                </div>
                <div className="font-bold text-[#123F27] shrink-0">
                  {formatINR(item.unitPrice * item.quantity)}
                </div>
              </div>
            ))}
          </div>

          {/* Authoritative Breakdown */}
          <div className="space-y-1.5 pt-3 border-t border-[#123F27]/10 text-xs sm:text-sm">
            <div className="flex justify-between text-[#687269]">
              <span>Product Subtotal</span>
              <span className="font-semibold text-[#202820]">
                {formatINR(quote ? quote.subtotal : subtotal)}
              </span>
            </div>

            {quote && quote.discount_amount > 0 && (
              <div className="flex justify-between text-[#4D8B38]">
                <span>Discount</span>
                <span>- {formatINR(quote.discount_amount)}</span>
              </div>
            )}

            {gst && (
              <div className="p-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/10 text-[11px] space-y-1">
                <div className="flex justify-between font-bold text-[#123F27]">
                  <span>
                    GST Breakdown ({isIntra ? 'Intra-State' : 'Inter-State'})
                  </span>
                  <span>{formatINR(gst.total_gst)}</span>
                </div>
                <div className="flex justify-between text-[#687269]">
                  <span>Taxable Value</span>
                  <span>{formatINR(gst.items_taxable_value)}</span>
                </div>
                {isIntra ? (
                  <>
                    <div className="flex justify-between text-[#687269]">
                      <span>CGST</span>
                      <span>{formatINR(gst.total_cgst)}</span>
                    </div>
                    <div className="flex justify-between text-[#687269]">
                      <span>SGST</span>
                      <span>{formatINR(gst.total_sgst)}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between text-[#687269]">
                    <span>IGST</span>
                    <span>{formatINR(gst.total_igst)}</span>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-between text-[#687269]">
              <span>Shipping Charges</span>
              <span className="font-medium text-[#123F27]">
                {quote
                  ? quote.shipping_determined
                    ? quote.shipping_charge === 0
                      ? 'FREE'
                      : formatINR(quote.shipping_charge)
                    : t('cart.confirmedByDorReach')
                  : '—'}
              </span>
            </div>

            {quote && quote.payment_charge > 0 && (
              <div className="flex justify-between text-[#687269]">
                <span>Payment Processing Charge</span>
                <span className="font-medium text-[#123F27]">{formatINR(quote.payment_charge)}</span>
              </div>
            )}

            <div className="pt-2 border-t border-[#123F27]/10 flex justify-between text-base sm:text-lg font-bold text-[#123F27]">
              <span>Final Payable</span>
              <span>{formatINR(displayTotal)}</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#EAF3DF]/70 text-[11px] text-[#123F27] flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-[#4D8B38] shrink-0 mt-0.5" />
            <span>
              All prices, GST, shipping, and payment charges are calculated and verified on the DorReach server.
              {paymentMethod === 'RAZORPAY'
                ? ' Orders confirm only after verified server-side payment confirmation.'
                : ''}
            </span>
          </div>

          <p className="text-[11px] sm:text-xs text-[#687269] text-center leading-relaxed">
            {tr('By placing this order you agree to our')}{' '}
            <Link
              to="/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#123F27] underline underline-offset-2 hover:text-[#4D8B38]"
            >
              {tr('Terms')}
            </Link>{' '}
            {tr('and')}{' '}
            <Link
              to="/refund-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#123F27] underline underline-offset-2 hover:text-[#4D8B38]"
            >
              {tr('Refund Policy')}
            </Link>
            .
          </p>

          <Button
            id="place-order-btn"
            size="lg"
            isLoading={isPlacing}
            disabled={
              !selectedAddressId ||
              hasUnavailableItems ||
              isSyncing ||
              quoteLoading ||
              (quote?.serviceability.provider_configured === true && !quote.serviceability.serviceable)
            }
            onClick={() => void handlePlaceOrder()}
            className="w-full"
          >
            {paymentMethod === 'RAZORPAY'
              ? `Pay Securely (${formatINR(displayTotal)})`
              : `${t('checkout.placeOrder')} (${formatINR(displayTotal)})`}
          </Button>
        </aside>
      </div>

      {/* Add Address Modal */}
      <Modal
        isOpen={addrModalOpen}
        onClose={() => setAddrModalOpen(false)}
        title={tr('Add Delivery Address')}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setAddrModalOpen(false)}>
              {tr('Cancel')}
            </Button>
            <Button size="sm" type="submit" form="checkout-address-form" isLoading={isSavingAddr}>
              {tr('Save Address')}
            </Button>
          </>
        }
      >
        <form id="checkout-address-form" onSubmit={handleSaveAddress} className="space-y-3">
          {addrError && <ErrorBanner message={addrError} />}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#123F27]">Label *</label>
              <input
                type="text"
                required
                value={addrForm.label}
                onChange={(e) => setAddrForm((p) => ({ ...p, label: e.target.value }))}
                placeholder="Home / Office"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#123F27]">Full Name *</label>
              <input
                type="text"
                required
                value={addrForm.recipient_name}
                onChange={(e) => setAddrForm((p) => ({ ...p, recipient_name: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#123F27]">Mobile Number *</label>
              <input
                type="tel"
                required
                value={addrForm.phone}
                onChange={(e) => setAddrForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="9876543210"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#123F27]">Email</label>
              <input
                type="email"
                value={addrForm.email || ''}
                onChange={(e) => setAddrForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="you@example.com"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-[#123F27]">Address Line 1 *</label>
            <input
              type="text"
              required
              value={addrForm.line1}
              onChange={(e) => setAddrForm((p) => ({ ...p, line1: e.target.value }))}
              placeholder="House/Flat no., Street, Colony"
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#123F27]">Area / Line 2</label>
              <input
                type="text"
                value={addrForm.line2 || ''}
                onChange={(e) => setAddrForm((p) => ({ ...p, line2: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#123F27]">Landmark</label>
              <input
                type="text"
                value={addrForm.landmark || ''}
                onChange={(e) => setAddrForm((p) => ({ ...p, landmark: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#123F27]">City *</label>
              <input
                type="text"
                required
                value={addrForm.city}
                onChange={(e) => setAddrForm((p) => ({ ...p, city: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#123F27]">District *</label>
              <input
                type="text"
                required
                value={addrForm.district || ''}
                onChange={(e) => setAddrForm((p) => ({ ...p, district: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#123F27]">State *</label>
              <input
                type="text"
                required
                value={addrForm.state}
                onChange={(e) => setAddrForm((p) => ({ ...p, state: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#123F27]">PIN Code *</label>
              <input
                type="text"
                required
                maxLength={6}
                value={addrForm.pincode}
                onChange={(e) => setAddrForm((p) => ({ ...p, pincode: e.target.value.replace(/\D/g, '') }))}
                placeholder="500081"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#123F27] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(addrForm.is_default)}
              onChange={(e) => setAddrForm((p) => ({ ...p, is_default: e.target.checked }))}
              className="accent-[#123F27]"
            />
            <span>{tr('Set as default delivery address')}</span>
          </label>
        </form>
      </Modal>
    </div>
  );
};
