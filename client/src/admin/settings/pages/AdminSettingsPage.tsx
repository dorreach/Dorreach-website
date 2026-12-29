import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  FileSpreadsheet,
  Info,
  Plus,
  Settings,
  ShieldAlert,
  Trash2,
  Truck,
} from 'lucide-react';
import { adminSettingsApi } from '../api';
import type { GstSettings, PackagePreset, PaymentSettings, ShippingSettings } from '../types';
import { useStoreSettings } from '../../../shared/settings/SettingsContext';
import { ApiClientError } from '../../../shared/types/api';
import { Button, ErrorBanner, Loader } from '../../../shared/components';
import { useTranslatedList, useTranslation } from '../../../i18n';

type SettingsTab = 'store' | 'gst' | 'payment' | 'shipping';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir',
  'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Madhya Pradesh', 'Maharashtra',
  'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry',
  'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

const EnvStatusBadge: React.FC<{ configured: boolean; label: string }> = ({ configured, label }) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
      configured
        ? 'bg-[#EAF3DF] text-[#123F27] border-[#4D8B38]/30'
        : 'bg-amber-50 text-amber-800 border-amber-300'
    }`}
  >
    <span className={`w-1.5 h-1.5 rounded-full ${configured ? 'bg-[#4D8B38]' : 'bg-amber-500'}`} />
    {label}: {configured ? 'Configured' : 'Not Configured'}
  </span>
);

export const AdminSettingsPage: React.FC = () => {
  const { refreshSettings } = useStoreSettings();
  const { t } = useTranslation();
  const tr = useTranslatedList([
    'Farmer Helpline',
    'Store & Contact',
    'GST & Invoice',
    'Payments (Razorpay)',
    'Shipping (Shiprocket)',
    'GST Settings saved.',
    'Payment Settings saved.',
    'Shipping Settings saved.',
    'Save GST Settings',
    'Save Payment Settings',
    'Save Shipping Settings',
  ]);

  const [activeTab, setActiveTab] = useState<SettingsTab>('store');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Store settings
  const [brandName, setBrandName] = useState('DorReach');
  const [contactPhone, setContactPhone] = useState('');
  const [farmerHelpline, setFarmerHelpline] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [lowStockThreshold, setLowStockThreshold] = useState('10');
  const [manualInstructions, setManualInstructions] = useState('');

  // GST settings
  const [gst, setGst] = useState<GstSettings | null>(null);
  const [gstDefaultRate, setGstDefaultRate] = useState('');
  const [gstShippingRate, setGstShippingRate] = useState('');

  // Payment settings
  const [payment, setPayment] = useState<PaymentSettings | null>(null);
  const [rzpFeePct, setRzpFeePct] = useState('');
  const [rzpFeeFixed, setRzpFeeFixed] = useState('');
  const [codFee, setCodFee] = useState('');
  const [maxCodAmt, setMaxCodAmt] = useState('');

  // Shipping settings
  const [shipping, setShipping] = useState<ShippingSettings | null>(null);
  const [shipWeight, setShipWeight] = useState('');
  const [shipLength, setShipLength] = useState('');
  const [shipBreadth, setShipBreadth] = useState('');
  const [shipHeight, setShipHeight] = useState('');
  const [shipFallback, setShipFallback] = useState('');
  const [shipFreeThreshold, setShipFreeThreshold] = useState('');
  const [volDivisor, setVolDivisor] = useState('5000');
  const [fragileCushion, setFragileCushion] = useState('150');
  const [slabStepKg, setSlabStepKg] = useState('0.5');
  const [packagePresets, setPackagePresets] = useState<PackagePreset[]>([]);
  const [blockedIdsText, setBlockedIdsText] = useState('');
  const [blockedNamesText, setBlockedNamesText] = useState('');
  const [minRatingText, setMinRatingText] = useState('');
  const [maxCodFeeText, setMaxCodFeeText] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      adminSettingsApi.get(),
      adminSettingsApi.getGst(),
      adminSettingsApi.getPayment(),
      adminSettingsApi.getShipping(),
    ])
      .then(([s, g, p, sh]) => {
        if (!active) return;
        setBrandName(s.brand_name);
        setContactPhone(s.contact_phone);
        setFarmerHelpline(s.farmer_helpline || s.contact_phone);
        setWhatsappNumber(s.whatsapp_number);
        setContactEmail(s.contact_email);
        setBusinessAddress(s.business_address);
        setLowStockThreshold(String(s.low_stock_threshold));
        setManualInstructions(s.manual_payment_instructions || '');

        setGst(g);
        setGstDefaultRate(String(g.default_gst_rate));
        setGstShippingRate(String(g.shipping_gst_rate));

        setPayment(p);
        setRzpFeePct(String(p.razorpay_fee_percent));
        setRzpFeeFixed(String(p.razorpay_fee_fixed));
        setCodFee(String(p.cod_fee));
        setMaxCodAmt(String(p.max_cod_order_amount));

        setShipping(sh);
        setShipWeight(String(sh.default_weight_grams));
        setShipLength(String(sh.default_length_cm));
        setShipBreadth(String(sh.default_breadth_cm));
        setShipHeight(String(sh.default_height_cm));
        setShipFallback(String(sh.fallback_shipping_charge));
        setShipFreeThreshold(
          sh.free_shipping_threshold !== null && sh.free_shipping_threshold !== undefined
            ? String(sh.free_shipping_threshold)
            : ''
        );
        setVolDivisor(String(sh.volumetric_divisor || 5000));
        setFragileCushion(String(sh.fragile_cushioning_grams ?? 150));
        setSlabStepKg(String(sh.slab_step_kg || 0.5));
        setPackagePresets(Array.isArray(sh.package_presets) ? sh.package_presets : []);
        setBlockedIdsText((sh.blocked_courier_ids || []).join(', '));
        setBlockedNamesText((sh.blocked_courier_names || []).join(', '));
        setMinRatingText(sh.min_courier_rating ? String(sh.min_courier_rating) : '');
        setMaxCodFeeText(
          sh.max_cod_fee !== null && sh.max_cod_fee !== undefined ? String(sh.max_cod_fee) : ''
        );
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : t('common.somethingWentWrong'));
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [t]);

  const handleSaveStore = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSaving(true);
    try {
      const updated = await adminSettingsApi.update({
        brand_name: brandName.trim(),
        contact_phone: contactPhone.trim(),
        farmer_helpline: farmerHelpline.trim(),
        whatsapp_number: whatsappNumber.trim(),
        contact_email: contactEmail.trim(),
        business_address: businessAddress.trim(),
        low_stock_threshold: Math.max(0, Math.floor(Number(lowStockThreshold) || 0)),
        manual_payment_instructions: manualInstructions.trim() || null,
      });
      setFarmerHelpline(updated.farmer_helpline);
      setWhatsappNumber(updated.whatsapp_number);
      setLowStockThreshold(String(updated.low_stock_threshold));
      await refreshSettings();
      setSuccess(t('admin.settings.savedSuccess'));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t('common.somethingWentWrong'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveGst = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gst) return;
    setError(null);
    setSuccess(null);
    setIsSaving(true);
    try {
      const updated = await adminSettingsApi.updateGst({
        ...gst,
        default_gst_rate: Math.max(0, Math.min(28, Number(gstDefaultRate) || 0)),
        shipping_gst_rate: Math.max(0, Math.min(28, Number(gstShippingRate) || 0)),
      });
      setGst(updated);
      setGstDefaultRate(String(updated.default_gst_rate));
      setGstShippingRate(String(updated.shipping_gst_rate));
      setSuccess(tr('GST Settings saved.'));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to save GST settings.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payment) return;
    setError(null);
    setSuccess(null);
    setIsSaving(true);
    try {
      const updated = await adminSettingsApi.updatePayment({
        razorpay_enabled: payment.razorpay_enabled,
        cod_enabled: payment.cod_enabled,
        manual_enabled: payment.manual_enabled,
        enable_customer_payment_charge: payment.enable_customer_payment_charge,
        razorpay_fee_percent: Math.max(0, Math.min(10, Number(rzpFeePct) || 0)),
        razorpay_fee_fixed: Math.max(0, Number(rzpFeeFixed) || 0),
        cod_fee: Math.max(0, Number(codFee) || 0),
        max_cod_order_amount: Math.max(0, Number(maxCodAmt) || 0),
      });
      setPayment(updated);
      setRzpFeePct(String(updated.razorpay_fee_percent));
      setRzpFeeFixed(String(updated.razorpay_fee_fixed));
      setCodFee(String(updated.cod_fee));
      setMaxCodAmt(String(updated.max_cod_order_amount));
      setSuccess(tr('Payment Settings saved.'));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to save payment settings.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveShipping = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shipping) return;
    setError(null);
    setSuccess(null);
    setIsSaving(true);
    try {
      const updated = await adminSettingsApi.updateShipping({
        shiprocket_enabled: shipping.shiprocket_enabled,
        auto_create_shipment_on_confirm: shipping.auto_create_shipment_on_confirm,
        pickup_location: shipping.pickup_location.trim(),
        pickup_pincode: shipping.pickup_pincode.trim(),
        default_weight_grams: Math.max(50, Math.trunc(Number(shipWeight) || 500)),
        default_length_cm: Math.max(1, Number(shipLength) || 15),
        default_breadth_cm: Math.max(1, Number(shipBreadth) || 12),
        default_height_cm: Math.max(1, Number(shipHeight) || 10),
        volumetric_divisor: Math.max(100, Number(volDivisor) || 5000),
        fragile_cushioning_grams: Math.max(0, Math.trunc(Number(fragileCushion) || 0)),
        use_slab_rounding: shipping.use_slab_rounding,
        slab_step_kg: Math.max(0.1, Number(slabStepKg) || 0.5),
        package_presets: packagePresets
          .filter((p) => p.code.trim() && p.name.trim())
          .map((p) => ({
            ...p,
            code: p.code.trim().toUpperCase(),
            name: p.name.trim(),
            length_cm: Math.max(1, Number(p.length_cm) || 1),
            breadth_cm: Math.max(1, Number(p.breadth_cm) || 1),
            height_cm: Math.max(1, Number(p.height_cm) || 1),
            max_weight_grams: Math.max(50, Math.trunc(Number(p.max_weight_grams) || 500)),
            tare_weight_grams: Math.max(0, Math.trunc(Number(p.tare_weight_grams) || 0)),
          })),
        auto_select_courier: shipping.auto_select_courier,
        courier_selection_strategy: shipping.courier_selection_strategy,
        blocked_courier_ids: blockedIdsText
          .split(',')
          .map((s) => Math.trunc(Number(s.trim())))
          .filter((n) => Number.isFinite(n) && n > 0),
        blocked_courier_names: blockedNamesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        min_courier_rating:
          minRatingText.trim() !== '' ? Math.max(0, Math.min(5, Number(minRatingText))) : 0,
        max_cod_fee: maxCodFeeText.trim() !== '' ? Math.max(0, Number(maxCodFeeText)) : null,
        fallback_shipping_charge: Math.max(0, Number(shipFallback) || 0),
        free_shipping_threshold:
          shipFreeThreshold.trim() === '' ? null : Math.max(0, Number(shipFreeThreshold)),
      });
      setShipping(updated);
      setShipWeight(String(updated.default_weight_grams));
      setShipLength(String(updated.default_length_cm));
      setShipBreadth(String(updated.default_breadth_cm));
      setShipHeight(String(updated.default_height_cm));
      setShipFallback(String(updated.fallback_shipping_charge));
      setShipFreeThreshold(
        updated.free_shipping_threshold !== null && updated.free_shipping_threshold !== undefined
          ? String(updated.free_shipping_threshold)
          : ''
      );
      setVolDivisor(String(updated.volumetric_divisor || 5000));
      setFragileCushion(String(updated.fragile_cushioning_grams ?? 150));
      setSlabStepKg(String(updated.slab_step_kg || 0.5));
      setPackagePresets(Array.isArray(updated.package_presets) ? updated.package_presets : []);
      setBlockedIdsText((updated.blocked_courier_ids || []).join(', '));
      setBlockedNamesText((updated.blocked_courier_names || []).join(', '));
      setMinRatingText(updated.min_courier_rating ? String(updated.min_courier_rating) : '');
      setMaxCodFeeText(
        updated.max_cod_fee !== null && updated.max_cod_fee !== undefined
          ? String(updated.max_cod_fee)
          : ''
      );
      setSuccess(tr('Shipping Settings saved.'));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to save shipping settings.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <Loader label={t('common.loading')} />;

  const tabs: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
    { id: 'store', label: tr('Store & Contact'), icon: <Settings className="w-4 h-4" /> },
    { id: 'gst', label: tr('GST & Invoice'), icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'payment', label: tr('Payments (Razorpay)'), icon: <CreditCard className="w-4 h-4" /> },
    { id: 'shipping', label: tr('Shipping (Shiprocket)'), icon: <Truck className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27] flex items-center gap-2.5">
          <Settings className="w-6 h-6 text-[#4D8B38]" />
          <span>{t('admin.settings.title')}</span>
        </h1>
        <p className="text-xs sm:text-sm text-[#687269]">{t('admin.settings.subtitle')}</p>
      </div>

      {/* Responsive scrollable tab bar */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveTab(tab.id);
              setError(null);
              setSuccess(null);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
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

      {error && <ErrorBanner message={error} />}
      {success && (
        <div className="p-3 rounded-2xl bg-[#EAF3DF] text-[#123F27] text-xs sm:text-sm flex items-center gap-2 font-semibold">
          <CheckCircle2 className="w-4 h-4 text-[#4D8B38]" />
          <span>{success}</span>
        </div>
      )}

      {/* Tab 1: Store & Contact */}
      {activeTab === 'store' && (
        <form
          onSubmit={handleSaveStore}
          className="bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-8 space-y-5 shadow-2xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">{t('admin.settings.brandName')}</label>
              <input
                type="text"
                required
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">{t('admin.settings.contactEmail')}</label>
              <input
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">{t('admin.settings.displayPhone')}</label>
              <input
                type="text"
                required
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">{tr('Farmer Helpline')}</label>
              <input
                type="text"
                required
                value={farmerHelpline}
                onChange={(e) => setFarmerHelpline(e.target.value)}
                placeholder="+91 79954 39421"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="block text-xs font-bold text-[#123F27]">
                {t('admin.settings.whatsappNumber')}{' '}
                <span className="font-normal text-[#687269]">{t('admin.settings.whatsappHint')}</span>
              </label>
              <input
                type="text"
                required
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="917995439421"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm font-mono focus:border-[#4D8B38] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#123F27]">{t('admin.settings.businessAddress')}</label>
            <input
              type="text"
              required
              value={businessAddress}
              onChange={(e) => setBusinessAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
            />
          </div>

          <div className="space-y-1 max-w-xs">
            <label className="block text-xs font-bold text-[#123F27]">{t('admin.settings.lowStockLimit')}</label>
            <input
              type="text"
              inputMode="numeric"
              required
              value={lowStockThreshold}
              onChange={(e) => {
                if (/^\d*$/.test(e.target.value)) setLowStockThreshold(e.target.value);
              }}
              placeholder="e.g. 10"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
            />
            <p className="text-[11px] text-[#687269]">{t('admin.settings.lowStockHelp')}</p>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#123F27]">
              {t('admin.settings.manualInstructions')}
            </label>
            <textarea
              rows={3}
              value={manualInstructions}
              onChange={(e) => setManualInstructions(e.target.value)}
              placeholder={t('admin.settings.manualPlaceholder')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
            />
          </div>

          <Button type="submit" isLoading={isSaving}>
            {t('admin.settings.saveSettings')}
          </Button>
        </form>
      )}

      {/* Tab 2: GST & Invoice */}
      {activeTab === 'gst' && gst && (
        <form
          onSubmit={handleSaveGst}
          className="bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-8 space-y-5 shadow-2xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
                GST Tax & Invoice Configuration
              </h2>
              <p className="text-xs text-[#687269]">
                Intra-state orders split tax into CGST + SGST; inter-state orders apply IGST automatically based on seller state vs delivery state.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#123F27] cursor-pointer">
              <input
                type="checkbox"
                checked={gst.enabled}
                onChange={(e) => setGst({ ...gst, enabled: e.target.checked })}
                className="accent-[#123F27] w-4 h-4"
              />
              <span>Enable GST</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">Seller Business Name</label>
              <input
                type="text"
                value={gst.seller_business_name}
                onChange={(e) => setGst({ ...gst, seller_business_name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">Seller GSTIN</label>
              <input
                type="text"
                value={gst.seller_gstin}
                onChange={(e) => setGst({ ...gst, seller_gstin: e.target.value.toUpperCase() })}
                placeholder="e.g. 36ABCDE1234F1Z5"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm font-mono focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="block text-xs font-bold text-[#123F27]">Seller Registered Address</label>
              <input
                type="text"
                value={gst.seller_business_address}
                onChange={(e) => setGst({ ...gst, seller_business_address: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">Seller State</label>
              <select
                value={gst.seller_state}
                onChange={(e) => setGst({ ...gst, seller_state: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">Invoice Prefix</label>
              <input
                type="text"
                value={gst.invoice_prefix}
                onChange={(e) => setGst({ ...gst, invoice_prefix: e.target.value.toUpperCase() })}
                placeholder="DR"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm font-mono focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">Default Product GST Rate (%)</label>
              <input
                type="text"
                inputMode="decimal"
                value={gstDefaultRate}
                onChange={(e) => {
                  if (/^\d*(\.\d{0,2})?$/.test(e.target.value)) setGstDefaultRate(e.target.value);
                }}
                placeholder="e.g. 5"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">Shipping GST Rate (%)</label>
              <input
                type="text"
                inputMode="decimal"
                value={gstShippingRate}
                onChange={(e) => {
                  if (/^\d*(\.\d{0,2})?$/.test(e.target.value)) setGstShippingRate(e.target.value);
                }}
                placeholder="e.g. 18"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#123F27] cursor-pointer">
            <input
              type="checkbox"
              checked={gst.prices_include_gst_default}
              onChange={(e) => setGst({ ...gst, prices_include_gst_default: e.target.checked })}
              className="accent-[#123F27] w-4 h-4"
            />
            <span>Product catalog prices include GST by default (can be overridden per product)</span>
          </label>

          <div className="pt-2">
            <Button type="submit" isLoading={isSaving}>
              {tr('Save GST Settings')}
            </Button>
          </div>
        </form>
      )}

      {/* Tab 3: Payment Settings */}
      {activeTab === 'payment' && payment && (
        <form
          onSubmit={handleSavePayment}
          className="bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-8 space-y-5 shadow-2xs"
        >
          <div className="space-y-2">
            <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
              Payment Methods & Gateway Charges
            </h2>
            <div className="flex flex-wrap gap-2">
              <EnvStatusBadge configured={payment.razorpay_configured} label="Razorpay API Keys (.env)" />
              <EnvStatusBadge
                configured={payment.razorpay_webhook_configured}
                label="Razorpay Webhook Secret (.env)"
              />
            </div>
            <p className="text-[11px] text-[#687269] flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 shrink-0" />
              <span>
                API keys and webhook secrets live exclusively in <code>server/.env</code> and are never exposed to the browser.
              </span>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-[#FAF8EF] border border-[#123F27]/10">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#123F27] cursor-pointer">
              <input
                type="checkbox"
                checked={payment.razorpay_enabled}
                onChange={(e) => setPayment({ ...payment, razorpay_enabled: e.target.checked })}
                className="accent-[#123F27] w-4 h-4"
              />
              <span>Enable Razorpay Online</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#123F27] cursor-pointer">
              <input
                type="checkbox"
                checked={payment.cod_enabled}
                onChange={(e) => setPayment({ ...payment, cod_enabled: e.target.checked })}
                className="accent-[#123F27] w-4 h-4"
              />
              <span>Enable Cash on Delivery</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#123F27] cursor-pointer">
              <input
                type="checkbox"
                checked={payment.manual_enabled}
                onChange={(e) => setPayment({ ...payment, manual_enabled: e.target.checked })}
                className="accent-[#123F27] w-4 h-4"
              />
              <span>Enable Manual UPI / Bank</span>
            </label>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <div>
              <strong>Compliance Note:</strong> Do not pass Razorpay transaction fees to customers unless legally and contractually permitted (for example, MDR surcharges on UPI/RuPay debit are prohibited in India). Actual Razorpay settlement fees are tracked separately on every transaction.
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#123F27] cursor-pointer">
            <input
              type="checkbox"
              checked={payment.enable_customer_payment_charge}
              onChange={(e) =>
                setPayment({ ...payment, enable_customer_payment_charge: e.target.checked })
              }
              className="accent-[#123F27] w-4 h-4"
            />
            <span>Charge customer-facing payment handling fee at checkout (OFF by default)</span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">
                Razorpay Customer Fee (%)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={rzpFeePct}
                onChange={(e) => {
                  if (/^\d*(\.\d{0,2})?$/.test(e.target.value)) setRzpFeePct(e.target.value);
                }}
                disabled={!payment.enable_customer_payment_charge}
                placeholder="e.g. 2.0"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm disabled:opacity-50 focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">
                Razorpay Fixed Fee (₹)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={rzpFeeFixed}
                onChange={(e) => {
                  if (/^\d*(\.\d{0,2})?$/.test(e.target.value)) setRzpFeeFixed(e.target.value);
                }}
                disabled={!payment.enable_customer_payment_charge}
                placeholder="e.g. 0"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm disabled:opacity-50 focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">
                COD Handling Fee (₹)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={codFee}
                onChange={(e) => {
                  if (/^\d*(\.\d{0,2})?$/.test(e.target.value)) setCodFee(e.target.value);
                }}
                disabled={!payment.enable_customer_payment_charge}
                placeholder="e.g. 0"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm disabled:opacity-50 focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">
                Max COD Order Value (₹)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={maxCodAmt}
                onChange={(e) => {
                  if (/^\d*(\.\d{0,2})?$/.test(e.target.value)) setMaxCodAmt(e.target.value);
                }}
                placeholder="e.g. 25000"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>
          </div>

          <Button type="submit" isLoading={isSaving}>
            {tr('Save Payment Settings')}
          </Button>
        </form>
      )}

      {/* Tab 4: Shipping Settings */}
      {activeTab === 'shipping' && shipping && (
        <form
          onSubmit={handleSaveShipping}
          className="bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-8 space-y-5 shadow-2xs"
        >
          <div className="space-y-2">
            <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
              Shipping & Shiprocket Integration
            </h2>
            <div className="flex flex-wrap gap-2">
              <EnvStatusBadge
                configured={shipping.shiprocket_configured}
                label="Shiprocket Credentials (.env)"
              />
              <EnvStatusBadge
                configured={shipping.shiprocket_webhook_configured}
                label="Shiprocket Webhook Secret (.env)"
              />
            </div>
            <p className="text-[11px] text-[#687269] flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 shrink-0" />
              <span>
                All Shiprocket API calls and token renewals run securely inside the FastAPI backend.
              </span>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-[#FAF8EF] border border-[#123F27]/10">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#123F27] cursor-pointer">
              <input
                type="checkbox"
                checked={shipping.shiprocket_enabled}
                onChange={(e) => setShipping({ ...shipping, shiprocket_enabled: e.target.checked })}
                className="accent-[#123F27] w-4 h-4"
              />
              <span>Enable Shiprocket Serviceability & Dispatch</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#123F27] cursor-pointer">
              <input
                type="checkbox"
                checked={shipping.auto_create_shipment_on_confirm}
                onChange={(e) =>
                  setShipping({ ...shipping, auto_create_shipment_on_confirm: e.target.checked })
                }
                className="accent-[#123F27] w-4 h-4"
              />
              <span>Auto-create shipment on order confirmation</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">
                Shiprocket Pickup Location Name
              </label>
              <input
                type="text"
                value={shipping.pickup_location}
                onChange={(e) => setShipping({ ...shipping, pickup_location: e.target.value })}
                placeholder="Primary"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">Pickup PIN Code</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={shipping.pickup_pincode}
                onChange={(e) => {
                  if (/^\d{0,6}$/.test(e.target.value)) {
                    setShipping({ ...shipping, pickup_pincode: e.target.value });
                  }
                }}
                placeholder="500081"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm font-mono focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">
                Fallback Shipping Charge (₹)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={shipFallback}
                onChange={(e) => {
                  if (/^\d*(\.\d{0,2})?$/.test(e.target.value)) setShipFallback(e.target.value);
                }}
                placeholder="0 (admin sets at confirm when unconfigured)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">
                Free Shipping Threshold (₹, optional)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={shipFreeThreshold}
                onChange={(e) => {
                  if (/^\d*(\.\d{0,2})?$/.test(e.target.value)) setShipFreeThreshold(e.target.value);
                }}
                placeholder="Leave blank to disable"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
              Default Parcel Weight & Dimensions (fallback if product values omitted)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#687269]">Weight (g)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={shipWeight}
                  onChange={(e) => {
                    if (/^\d*$/.test(e.target.value)) setShipWeight(e.target.value);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#687269]">Length (cm)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={shipLength}
                  onChange={(e) => {
                    if (/^\d*(\.\d{0,1})?$/.test(e.target.value)) setShipLength(e.target.value);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#687269]">Breadth (cm)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={shipBreadth}
                  onChange={(e) => {
                    if (/^\d*(\.\d{0,1})?$/.test(e.target.value)) setShipBreadth(e.target.value);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#687269]">Height (cm)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={shipHeight}
                  onChange={(e) => {
                    if (/^\d*(\.\d{0,1})?$/.test(e.target.value)) setShipHeight(e.target.value);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#123F27]/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
                  Automatic Courier Selection &amp; Exclusion Rules
                </h3>
                <p className="text-[11px] text-[#687269]">
                  DorReach compares all Shiprocket couriers automatically on shipment creation. No manual selection required for normal orders.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#123F27] cursor-pointer">
                <input
                  type="checkbox"
                  checked={shipping.auto_select_courier}
                  onChange={(e) => setShipping({ ...shipping, auto_select_courier: e.target.checked })}
                  className="accent-[#123F27] w-4 h-4"
                />
                <span>Auto-select courier</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#687269]">Default Strategy</label>
                <select
                  value={shipping.courier_selection_strategy}
                  onChange={(e) =>
                    setShipping({
                      ...shipping,
                      courier_selection_strategy: e.target.value as ShippingSettings['courier_selection_strategy'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm font-semibold text-[#123F27]"
                >
                  <option value="CHEAPEST">Cheapest Courier (Default)</option>
                  <option value="BALANCED">Best Price / Performance Balance</option>
                  <option value="FASTEST">Fastest Delivery</option>
                  <option value="SHIPROCKET_RECOMMENDED">Shiprocket Recommended (fallback: Balanced)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#687269]">Min Courier Rating (0–5)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={minRatingText}
                  onChange={(e) => {
                    if (/^\d*(\.\d{0,1})?$/.test(e.target.value)) setMinRatingText(e.target.value);
                  }}
                  placeholder="e.g. 3.5 (blank = any)"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#687269]">Max Allowed COD Fee (₹)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={maxCodFeeText}
                  onChange={(e) => {
                    if (/^\d*(\.\d{0,2})?$/.test(e.target.value)) setMaxCodFeeText(e.target.value);
                  }}
                  placeholder="Optional cap"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="block text-[11px] font-bold text-[#687269]">
                  Blocked Courier Names (comma-separated)
                </label>
                <input
                  type="text"
                  value={blockedNamesText}
                  onChange={(e) => setBlockedNamesText(e.target.value)}
                  placeholder="e.g. Shadowfax Surface, SlowCourier"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#687269]">
                  Blocked Courier IDs (comma-separated)
                </label>
                <input
                  type="text"
                  value={blockedIdsText}
                  onChange={(e) => setBlockedIdsText(e.target.value)}
                  placeholder="e.g. 44, 58"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs font-mono"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#123F27]/10">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
              Volumetric Billing &amp; Fragile Packing Rules (Shiprocket)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#687269]">Volumetric Divisor</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={volDivisor}
                  onChange={(e) => {
                    if (/^\d*$/.test(e.target.value)) setVolDivisor(e.target.value);
                  }}
                  placeholder="5000"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#687269]">Fragile Cushioning (g)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={fragileCushion}
                  onChange={(e) => {
                    if (/^\d*$/.test(e.target.value)) setFragileCushion(e.target.value);
                  }}
                  placeholder="150"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#687269]">Billing Slab (kg)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={slabStepKg}
                  onChange={(e) => {
                    if (/^\d*(\.\d{0,2})?$/.test(e.target.value)) setSlabStepKg(e.target.value);
                  }}
                  placeholder="0.5"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#123F27] pb-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={shipping.use_slab_rounding}
                  onChange={(e) => setShipping({ ...shipping, use_slab_rounding: e.target.checked })}
                  className="accent-[#123F27] w-4 h-4"
                />
                <span>Round up to slab</span>
              </label>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#123F27]/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
                  Predefined Combined Package Presets
                </h3>
                <p className="text-[11px] text-[#687269]">
                  Used automatically for multi-product orders to pick the smallest outer box and add its tare weight.
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                leftIcon={<Plus className="w-3.5 h-3.5" />}
                onClick={() =>
                  setPackagePresets((prev) => [
                    ...prev,
                    {
                      code: `BOX_${prev.length + 1}`,
                      name: 'New Box Preset',
                      length_cm: 20,
                      breadth_cm: 16,
                      height_cm: 12,
                      max_weight_grams: 2500,
                      tare_weight_grams: 150,
                      active: true,
                    },
                  ])
                }
              >
                Add Box Preset
              </Button>
            </div>

            <div className="space-y-2.5">
              {packagePresets.map((preset, idx) => (
                <div
                  key={`${preset.code}-${idx}`}
                  className="p-3 rounded-2xl bg-[#FAF8EF] border border-[#123F27]/12 space-y-2"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={preset.code}
                      onChange={(e) =>
                        setPackagePresets((prev) =>
                          prev.map((p, i) =>
                            i === idx ? { ...p, code: e.target.value.toUpperCase() } : p
                          )
                        )
                      }
                      placeholder="CODE"
                      className="sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-white border border-[#123F27]/15 text-xs font-mono"
                    />
                    <input
                      type="text"
                      value={preset.name}
                      onChange={(e) =>
                        setPackagePresets((prev) =>
                          prev.map((p, i) => (i === idx ? { ...p, name: e.target.value } : p))
                        )
                      }
                      placeholder="Box Name"
                      className="sm:col-span-6 px-2.5 py-1.5 rounded-lg bg-white border border-[#123F27]/15 text-xs"
                    />
                    <label className="sm:col-span-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#123F27]">
                      <input
                        type="checkbox"
                        checked={preset.active}
                        onChange={(e) =>
                          setPackagePresets((prev) =>
                            prev.map((p, i) => (i === idx ? { ...p, active: e.target.checked } : p))
                          )
                        }
                        className="accent-[#123F27]"
                      />
                      <span>Active</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setPackagePresets((prev) => prev.filter((_, i) => i !== idx))}
                      className="sm:col-span-1 text-rose-700 hover:bg-rose-50 p-1.5 rounded-lg flex justify-center cursor-pointer"
                      aria-label="Remove preset"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
                    <div>
                      <span className="text-[#687269] block">L (cm)</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={preset.length_cm}
                        onChange={(e) =>
                          setPackagePresets((prev) =>
                            prev.map((p, i) =>
                              i === idx ? { ...p, length_cm: Number(e.target.value) || 0 } : p
                            )
                          )
                        }
                        className="w-full px-2 py-1 rounded-lg bg-white border border-[#123F27]/15 text-xs"
                      />
                    </div>
                    <div>
                      <span className="text-[#687269] block">W (cm)</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={preset.breadth_cm}
                        onChange={(e) =>
                          setPackagePresets((prev) =>
                            prev.map((p, i) =>
                              i === idx ? { ...p, breadth_cm: Number(e.target.value) || 0 } : p
                            )
                          )
                        }
                        className="w-full px-2 py-1 rounded-lg bg-white border border-[#123F27]/15 text-xs"
                      />
                    </div>
                    <div>
                      <span className="text-[#687269] block">H (cm)</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={preset.height_cm}
                        onChange={(e) =>
                          setPackagePresets((prev) =>
                            prev.map((p, i) =>
                              i === idx ? { ...p, height_cm: Number(e.target.value) || 0 } : p
                            )
                          )
                        }
                        className="w-full px-2 py-1 rounded-lg bg-white border border-[#123F27]/15 text-xs"
                      />
                    </div>
                    <div>
                      <span className="text-[#687269] block">Max (g)</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={preset.max_weight_grams}
                        onChange={(e) =>
                          setPackagePresets((prev) =>
                            prev.map((p, i) =>
                              i === idx ? { ...p, max_weight_grams: Math.trunc(Number(e.target.value) || 0) } : p
                            )
                          )
                        }
                        className="w-full px-2 py-1 rounded-lg bg-white border border-[#123F27]/15 text-xs"
                      />
                    </div>
                    <div>
                      <span className="text-[#687269] block">Tare (g)</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={preset.tare_weight_grams}
                        onChange={(e) =>
                          setPackagePresets((prev) =>
                            prev.map((p, i) =>
                              i === idx ? { ...p, tare_weight_grams: Math.trunc(Number(e.target.value) || 0) } : p
                            )
                          )
                        }
                        className="w-full px-2 py-1 rounded-lg bg-white border border-[#123F27]/15 text-xs"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Button type="submit" isLoading={isSaving}>
            {tr('Save Shipping Settings')}
          </Button>
        </form>
      )}
    </div>
  );
};
