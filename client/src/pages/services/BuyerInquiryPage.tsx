import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  ShieldCheck,
  Truck,
  Scale,
  Boxes,
  Video,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import { http } from '../../shared/api/http';
import { ApiClientError } from '../../shared/types/api';
import { useTranslatedList, useTranslation } from '../../i18n';

const WHY_CHOOSE_BUYER = [
  {
    title: 'Direct Supply',
    desc: 'Source directly from verified individual farmers, FPOs, primary mills, and women SHGs.',
    icon: Truck,
  },
  {
    title: 'Transparent Pricing',
    desc: 'Clear lot specifications, weight breakdowns, and landed cost quotes without hidden commissions.',
    icon: Scale,
  },
  {
    title: 'Quality Verification',
    desc: 'Pre-dispatch moisture checks, broken grain percentages, and real sample photo/video walkthroughs.',
    icon: ShieldCheck,
  },
  {
    title: 'Bulk Availability',
    desc: 'Consistent ready stock and upcoming harvest schedules tailored for kitchens, wholesalers, and mills.',
    icon: Boxes,
  },
];

const FARMER_TO_BUYER_STEPS = [
  'Share your required crop, quantity, PIN code, and timeline.',
  'DorReach matches your need with verified farm or mill stock.',
  'Receive a transparent landed quote along with a real sample video.',
  'Confirm dispatch schedule directly with zero middleman confusion.',
];

function makeIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `enq-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function isValidIndianMobile(raw: string): boolean {
  let digits = raw.replace(/\D+/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits);
}

interface EnquiryReceipt {
  reference_number: string;
  source: 'catalog' | 'direct';
  listing_code: string | null;
  business_name: string;
  required_products: string;
  required_quantity: string;
  delivery_timeline: string;
  delivery_city: string;
  pin_code: string;
}

export const BuyerInquiryPage: React.FC = () => {
  const { t } = useTranslation();
  const tr = useTranslatedList([
    'B2B Bulk Sourcing • Direct Supply',
    'Buy Direct from Farmers',
    'Tell us what you need. DorReach will help you explore agricultural supply options.',
    'Farmer-to-Buyer Process',
    'Why Choose DorReach?',
    'Enquiry Submitted Successfully',
    'Request Bulk Supply Quote',
    'Share your bulk crop requirement and our sourcing desk will reach out with a quote.',
    'Reference Number:',
    'Our team will contact you shortly regarding your requirement.',
    'Buyer Name *',
    'Your Full Name',
    'Buyer name is required.',
    'Business Name *',
    'Company / Hotel / Store Name',
    'Business name is required.',
    'Buyer Type',
    'Hotel / Restaurant / Cloud Kitchen',
    'Retailer / Supermarket',
    'Wholesaler / Distributor',
    'Mill Owner / Food Processor',
    'Corporate Canteen / Institutional',
    'Export Packhouse',
    'Phone / WhatsApp *',
    'Enter a valid 10-digit Indian mobile number.',
    'Delivery City *',
    'e.g. Hyderabad',
    'Delivery city is required.',
    'PIN Code *',
    'Enter a valid 6-digit Indian PIN code.',
    'Required Products *',
    'e.g. Sona Masoori Steam Rice, Fresh Farm Tomatoes, Toor Dal',
    'Specify required agricultural products.',
    'Required Quantity *',
    'e.g. 2 Metric Tons / 500 kg',
    'Enter required quantity.',
    'Delivery Timeline',
    'Immediate (Within 48 Hours)',
    'Within 7 Days',
    'Within 2–3 Weeks',
    'Monthly Recurring Contract',
    'Additional Requirements',
    'Specify preferred moisture tolerance, broken %, bag weight, or sample video request...',
    'Get Landed Quote & Sample Video',
    'Submitting...',
    'Submit Another Requirement',
    'Back to Live Catalog',
    'Products:',
    'Quantity & Timeline:',
    'Destination:',
    'Listing:',
    'Unable to submit enquiry. Please try again.',
    ...FARMER_TO_BUYER_STEPS,
    ...WHY_CHOOSE_BUYER.flatMap((w) => [w.title, w.desc]),
  ]);

  const [searchParams] = useSearchParams();
  const listingParam = (searchParams.get('listing') || '').trim().toUpperCase();
  const cropParam = (searchParams.get('crop') || '').trim();

  const [form, setForm] = useState({
    buyerName: '',
    businessName: '',
    buyerType: 'Hotel / Restaurant / Cloud Kitchen',
    phone: '',
    deliveryCity: '',
    pinCode: '',
    requiredProducts: listingParam
      ? `${cropParam} (Listing ${listingParam})`
      : cropParam || '',
    requiredQuantity: '',
    deliveryTimeline: 'Within 7 Days',
    additionalRequirements: '',
    website: '', // honeypot
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<EnquiryReceipt | null>(null);
  const idempotencyKeyRef = useRef<string>(makeIdempotencyKey());

  useEffect(() => {
    if (listingParam || cropParam) {
      setForm((prev) => ({
        ...prev,
        requiredProducts: listingParam
          ? `${cropParam} (Listing ${listingParam})`
          : cropParam,
      }));
    }
  }, [listingParam, cropParam]);

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (form.buyerName.trim().length < 2) nextErrors.buyerName = 'Buyer name is required.';
    if (form.businessName.trim().length < 2) nextErrors.businessName = 'Business name is required.';
    if (!isValidIndianMobile(form.phone)) {
      nextErrors.phone = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (form.deliveryCity.trim().length < 2) nextErrors.deliveryCity = 'Delivery city is required.';
    if (!/^[1-9]\d{5}$/.test(form.pinCode.trim())) {
      nextErrors.pinCode = 'Enter a valid 6-digit Indian PIN code.';
    }
    if (form.requiredProducts.trim().length < 2) {
      nextErrors.requiredProducts = 'Specify required agricultural products.';
    }
    if (!form.requiredQuantity.trim()) {
      nextErrors.requiredQuantity = 'Enter required quantity.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setSubmitError(null);
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const res = await http.post<EnquiryReceipt>(
        '/enquiries',
        {
          buyer_name: form.buyerName.trim(),
          business_name: form.businessName.trim(),
          buyer_type: form.buyerType,
          phone: form.phone.trim(),
          delivery_city: form.deliveryCity.trim(),
          pin_code: form.pinCode.trim(),
          required_products: form.requiredProducts.trim(),
          required_quantity: form.requiredQuantity.trim(),
          delivery_timeline: form.deliveryTimeline,
          additional_requirements: form.additionalRequirements.trim() || undefined,
          source: listingParam ? 'catalog' : 'direct',
          listing_code: listingParam || undefined,
          website: form.website,
        },
        {
          idempotencyKey: idempotencyKeyRef.current,
          skipRefresh: true,
        }
      );
      setReceipt(res.data);
      idempotencyKeyRef.current = makeIdempotencyKey();
    } catch (err) {
      setSubmitError(
        err instanceof ApiClientError
          ? err.message
          : tr('Unable to submit enquiry. Please try again.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setReceipt(null);
    setSubmitError(null);
    setErrors({});
    setForm((prev) => ({
      ...prev,
      buyerName: '',
      businessName: '',
      phone: '',
      deliveryCity: '',
      pinCode: '',
      requiredQuantity: '',
      additionalRequirements: '',
      website: '',
      requiredProducts: listingParam
        ? `${cropParam} (Listing ${listingParam})`
        : '',
    }));
    idempotencyKeyRef.current = makeIdempotencyKey();
  };

  return (
    <div className="bg-[#FAF8EF] min-h-screen pb-20">
      {/* Page Hero */}
      <section className="bg-gradient-to-br from-[#EAF3DF] via-[#F4F8EC] to-[#FAF8EF] border-b border-[#123F27]/10 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <span className="inline-block px-3 py-1 rounded-full bg-white border border-[#4D8B38]/25 text-[#123F27] text-xs font-bold uppercase tracking-wider">
            {tr('B2B Bulk Sourcing • Direct Supply')}
          </span>
          <h1 className="font-serif-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#123F27]">
            {tr('Buy Direct from Farmers')}
          </h1>
          <p className="text-sm sm:text-base text-[#687269] max-w-2xl leading-relaxed">
            {tr('Tell us what you need. DorReach will help you explore agricultural supply options.')}
          </p>
        </div>
      </section>

      {/* Two-Column Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-[#123F27]/12 shadow-2xs space-y-4">
              <h2 className="font-serif-display text-2xl font-bold text-[#123F27]">
                {tr('Farmer-to-Buyer Process')}
              </h2>
              <ol className="space-y-3">
                {FARMER_TO_BUYER_STEPS.map((text, idx) => (
                  <li key={text} className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-[#EAF3DF] text-[#123F27] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="text-xs sm:text-sm text-[#202820] leading-relaxed">
                      {tr(text)}
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="bg-[#EAF3DF]/65 rounded-3xl p-6 border border-[#4D8B38]/25 space-y-4">
              <h2 className="font-serif-display text-2xl font-bold text-[#123F27]">
                {t('home.whyTitle')}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                {WHY_CHOOSE_BUYER.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="bg-white rounded-2xl p-4 border border-[#123F27]/10 flex items-start gap-3"
                    >
                      <span className="w-9 h-9 rounded-xl bg-[#EAF3DF] text-[#4D8B38] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </span>
                      <div>
                        <div className="text-sm font-bold text-[#123F27]">{tr(item.title)}</div>
                        <div className="text-xs text-[#687269] mt-0.5 leading-relaxed">
                          {tr(item.desc)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-[#123F27]/12 shadow-xs">
            {receipt ? (
              <div id="buyer-inquiry-confirmation" className="py-10 text-center space-y-5">
                <div className="w-16 h-16 rounded-full bg-[#EAF3DF] text-[#4D8B38] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <div className="space-y-2">
                  <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
                    {tr('Enquiry Submitted Successfully')}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#687269] max-w-md mx-auto">
                    {tr('Reference Number:')}{' '}
                    <span className="font-mono font-bold text-[#123F27]">
                      {receipt.reference_number}
                    </span>{' '}
                    — <strong>{receipt.business_name}</strong>
                  </p>
                  <p className="text-xs text-[#687269]">
                    {tr('Our team will contact you shortly regarding your requirement.')}
                  </p>
                </div>

                <div className="max-w-md mx-auto bg-[#FAF8EF] rounded-2xl p-4 border border-[#123F27]/12 text-left text-xs space-y-1.5">
                  {receipt.listing_code && (
                    <div>
                      <strong>{tr('Listing:')}</strong>{' '}
                      <span className="font-mono">{receipt.listing_code}</span>
                    </div>
                  )}
                  <div>
                    <strong>{tr('Products:')}</strong> {receipt.required_products}
                  </div>
                  <div>
                    <strong>{tr('Quantity & Timeline:')}</strong> {receipt.required_quantity} •{' '}
                    {tr(receipt.delivery_timeline)}
                  </div>
                  <div>
                    <strong>{tr('Destination:')}</strong> {receipt.delivery_city} ({receipt.pin_code})
                  </div>
                </div>

                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-5 py-2.5 rounded-full bg-[#123F27] text-white text-xs font-bold cursor-pointer"
                  >
                    {tr('Submit Another Requirement')}
                  </button>
                  <Link
                    to="/services/live-catalog"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#EAF3DF] text-[#123F27] text-xs font-bold"
                  >
                    <span>{tr('Back to Live Catalog')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="border-b border-[#123F27]/10 pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-serif-display text-2xl font-bold text-[#123F27]">
                      {tr('Request Bulk Supply Quote')}
                    </h2>
                    {listingParam && (
                      <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-full bg-[#EAF3DF] text-[#123F27]">
                        {listingParam}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#687269] mt-1">
                    {tr('Share your bulk crop requirement and our sourcing desk will reach out with a quote.')}
                  </p>
                </div>

                {submitError && (
                  <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs text-rose-800">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                {/* Honeypot anti-spam trap */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="buyer-website-hp">Website</label>
                  <input
                    id="buyer-website-hp"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.website}
                    onChange={(e) => setForm({ ...form, website: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#202820] mb-1">
                      {tr('Buyer Name *')}
                    </label>
                    <input
                      id="buyer-name-input"
                      type="text"
                      value={form.buyerName}
                      onChange={(e) => setForm({ ...form, buyerName: e.target.value })}
                      placeholder={tr('Your Full Name')}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                    />
                    {errors.buyerName && (
                      <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 shrink-0" /> {tr(errors.buyerName)}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#202820] mb-1">
                      {tr('Business Name *')}
                    </label>
                    <input
                      id="buyer-business-input"
                      type="text"
                      value={form.businessName}
                      onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                      placeholder={tr('Company / Hotel / Store Name')}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                    />
                    {errors.businessName && (
                      <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 shrink-0" /> {tr(errors.businessName)}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#202820] mb-1">
                      {tr('Buyer Type')}
                    </label>
                    <select
                      value={form.buyerType}
                      onChange={(e) => setForm({ ...form, buyerType: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                    >
                      <option value="Hotel / Restaurant / Cloud Kitchen">{tr('Hotel / Restaurant / Cloud Kitchen')}</option>
                      <option value="Retailer / Supermarket">{tr('Retailer / Supermarket')}</option>
                      <option value="Wholesaler / Distributor">{tr('Wholesaler / Distributor')}</option>
                      <option value="Mill Owner / Food Processor">{tr('Mill Owner / Food Processor')}</option>
                      <option value="Corporate Canteen / Institutional">{tr('Corporate Canteen / Institutional')}</option>
                      <option value="Export Packhouse">{tr('Export Packhouse')}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#202820] mb-1">
                      {tr('Phone / WhatsApp *')}
                    </label>
                    <input
                      id="buyer-phone-input"
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                    />
                    {errors.phone && (
                      <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 shrink-0" /> {tr(errors.phone)}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#202820] mb-1">
                      {tr('Delivery City *')}
                    </label>
                    <input
                      id="buyer-city-input"
                      type="text"
                      value={form.deliveryCity}
                      onChange={(e) => setForm({ ...form, deliveryCity: e.target.value })}
                      placeholder={tr('e.g. Hyderabad')}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                    />
                    {errors.deliveryCity && (
                      <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 shrink-0" /> {tr(errors.deliveryCity)}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#202820] mb-1">
                      {tr('PIN Code *')}
                    </label>
                    <input
                      id="buyer-pincode-input"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={form.pinCode}
                      onChange={(e) => {
                        if (/^\d{0,6}$/.test(e.target.value)) {
                          setForm({ ...form, pinCode: e.target.value });
                        }
                      }}
                      placeholder="500081"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                    />
                    {errors.pinCode && (
                      <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 shrink-0" /> {tr(errors.pinCode)}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202820] mb-1">
                    {tr('Required Products *')}
                  </label>
                  <input
                    id="buyer-products-input"
                    type="text"
                    value={form.requiredProducts}
                    onChange={(e) => setForm({ ...form, requiredProducts: e.target.value })}
                    placeholder={tr('e.g. Sona Masoori Steam Rice, Fresh Farm Tomatoes, Toor Dal')}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                  />
                  {errors.requiredProducts && (
                    <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" /> {tr(errors.requiredProducts)}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#202820] mb-1">
                      {tr('Required Quantity *')}
                    </label>
                    <input
                      id="buyer-quantity-input"
                      type="text"
                      value={form.requiredQuantity}
                      onChange={(e) => setForm({ ...form, requiredQuantity: e.target.value })}
                      placeholder={tr('e.g. 2 Metric Tons / 500 kg')}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                    />
                    {errors.requiredQuantity && (
                      <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 shrink-0" /> {tr(errors.requiredQuantity)}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#202820] mb-1">
                      {tr('Delivery Timeline')}
                    </label>
                    <select
                      value={form.deliveryTimeline}
                      onChange={(e) => setForm({ ...form, deliveryTimeline: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                    >
                      <option value="Immediate (Within 48 Hours)">{tr('Immediate (Within 48 Hours)')}</option>
                      <option value="Within 7 Days">{tr('Within 7 Days')}</option>
                      <option value="Within 2–3 Weeks">{tr('Within 2–3 Weeks')}</option>
                      <option value="Monthly Recurring Contract">{tr('Monthly Recurring Contract')}</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202820] mb-1">
                    {tr('Additional Requirements')}
                  </label>
                  <textarea
                    rows={3}
                    value={form.additionalRequirements}
                    onChange={(e) => setForm({ ...form, additionalRequirements: e.target.value })}
                    placeholder={tr('Specify preferred moisture tolerance, broken %, bag weight, or sample video request...')}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  id="buyer-inquiry-submit-btn"
                  disabled={isSubmitting}
                  className="w-full py-3.5 px-6 rounded-full bg-[#123F27] hover:bg-[#0B301D] disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Video className="w-4 h-4 text-[#D9B65D]" />
                  <span>{isSubmitting ? tr('Submitting...') : tr('Get Landed Quote & Sample Video')}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
