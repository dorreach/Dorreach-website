import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Upload,
  Phone,
  ArrowRight,
  ArrowLeft,
  ShieldAlert,
  Camera,
  Sprout,
  Loader2,
} from 'lucide-react';
import { SUPPLIER_TYPES } from '../../data/siteContent';
import { SupplierType } from '../../types/frontend';
import { http } from '../../shared/api/http';
import { ApiClientError } from '../../shared/types/api';
import { useStoreSettings } from '../../shared/settings/SettingsContext';
import { useTranslatedList } from '../../i18n';

const ONBOARDING_STEPS = [
  'Choose supplier type',
  'Add crop information',
  'Select stock availability',
  'Add quality specifications',
  'Upload two sample photos',
  'Submit for verification',
];

function makeIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sup-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function isValidIndianMobile(raw: string): boolean {
  let digits = raw.replace(/\D+/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits);
}

interface ProduceReceipt {
  reference_number: string;
  supplier_name: string;
  supplier_type: string;
  crop: string;
  variety: string;
  quantity: string;
  moq: string;
  moisture: string;
  processing_details: string;
  village: string;
  mandal: string;
  district: string;
  state: string;
}

export const ListYourProducePage: React.FC = () => {
  const { settings } = useStoreSettings();
  const tr = useTranslatedList([
    ...ONBOARDING_STEPS,
    ...SUPPLIER_TYPES.flatMap((s) => [s.type, s.tagline, s.description]),
    'Onboarding Process',
    'Need Help Listing Your Produce?',
    'Our farmer support coordinator can help record crop weights, variety names, and sample details over phone.',
    'Farmer Helpline',
    'Selected',
    'Select Supplier Type',
    'Farmer & Producer Onboarding',
    'List Your Produce on DorReach',
    'Connect your agricultural produce with genuine businesses and bulk buyers.',
    'Mandi Commission Agents are not accepted.',
    'Who Can List Produce?',
    'Select your producer category below to start your listing.',
    'Previous',
    'Continue',
    'Submit for Verification',
    'Submitting...',
    'Listing Submitted for Verification',
    'Create Another Produce Listing',
    'Supplier:',
    'Location:',
    'Crop & Stock:',
    'Quality:',
    'Reference Number:',
    'Our verification team will review your photos and contact you shortly.',
    'Supplier Type *',
    'Supplier / Farm / Organization Name *',
    'e.g. Sri Sai FPO / Srinivas Rao Farm',
    'Contact Person',
    'Full Name',
    'Phone / WhatsApp *',
    'State *',
    'District *',
    'e.g. Nalgonda',
    'Mandal',
    'Mandal / Taluk',
    'Village',
    'Village Name',
    'Crop *',
    'e.g. Rice, Tomatoes, Groundnut, Red Chilli',
    'Variety *',
    'e.g. BPT 5204 Sona Masoori / Teja S17 / Kadiri-6',
    'Stock Status',
    'Fresh / Ready Stock',
    'Upcoming Harvest',
    'Availability Date',
    'Total Quantity Available *',
    'e.g. 12 Metric Tons',
    'Bag / Crate Size',
    'e.g. 25 kg / 50 kg PP Bag',
    'Minimum Order Quantity (MOQ) *',
    'e.g. 500 kg or 1 Metric Ton',
    'Moisture (%) *',
    'e.g. 12.5% or Fresh Harvest',
    'Broken Percentage / Kernel Count',
    'e.g. Under 3% Broken / 70-80 Count',
    'Processing Details',
    'Mention Sortex cleaning, sun drying, grading, or storage method...',
    'Attach two clear photos (JPEG, PNG, or WebP, max 5 MB each): (1) close-up sample tray and (2) stacked lot/bag overview.',
    'Close-up grain / produce tray',
    'Full lot or stacked bags',
    'Uploading photo...',
    'Click to replace photo',
    'Produce Listing Preview',
    'Supplier Type:',
    'Name & Phone:',
    'Crop & Variety:',
    'Quantity & MOQ:',
    'Photos are kept private for our verification team only and are never displayed publicly without approval.',
    'Please enter supplier/farm name, valid 10-digit Indian mobile number, state, and district.',
    'Please specify crop name and variety.',
    'Please provide total available quantity and minimum order quantity (MOQ).',
    'Please provide an approximate moisture reading or harvest condition.',
    'Please upload both sample photos of the produce lot.',
    'Only JPEG, PNG, and WebP images up to 5 MB are allowed.',
    'Photo upload failed. Please try again.',
    'Unable to submit listing. Please try again.',
    'Step',
    'of',
    'Upload Sample Photo',
  ]);

  const [step, setStep] = useState(1);
  const [receipt, setReceipt] = useState<ProduceReceipt | null>(null);
  const [stepError, setStepError] = useState<string | null>(null);
  const [uploadingSlot, setUploadingSlot] = useState<1 | 2 | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const idempotencyKeyRef = useRef<string>(makeIdempotencyKey());

  const [form, setForm] = useState({
    supplierType: 'Individual Farmer' as SupplierType,
    supplierName: '',
    contactPerson: '',
    phone: '',
    state: 'Telangana',
    district: '',
    mandal: '',
    village: '',
    crop: '',
    variety: '',
    stockStatus: 'Fresh / Ready Stock',
    availabilityDate: '',
    quantity: '',
    bagSize: '50 kg PP Bag',
    moq: '',
    moisture: '',
    brokenOrKernel: '',
    processingDetails: 'Farm Graded / Cleaned',
    photo1Id: '',
    photo1Preview: '',
    photo1Name: '',
    photo2Id: '',
    photo2Preview: '',
    photo2Name: '',
    website: '', // honeypot
  });

  const handlePhotoUpload = async (slot: 1 | 2, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type) || file.size > 5 * 1024 * 1024) {
      setStepError('Only JPEG, PNG, and WebP images up to 5 MB are allowed.');
      return;
    }

    setStepError(null);
    setUploadingSlot(slot);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await http.post<{ file_id: string; mime_type: string; size_bytes: number }>(
        '/produce-listings/upload-photo',
        fd,
        { skipRefresh: true }
      );
      const localPreview = URL.createObjectURL(file);
      if (slot === 1) {
        setForm((prev) => ({
          ...prev,
          photo1Id: res.data.file_id,
          photo1Preview: localPreview,
          photo1Name: file.name,
        }));
      } else {
        setForm((prev) => ({
          ...prev,
          photo2Id: res.data.file_id,
          photo2Preview: localPreview,
          photo2Name: file.name,
        }));
      }
    } catch (err) {
      setStepError(
        err instanceof ApiClientError ? err.message : tr('Photo upload failed. Please try again.')
      );
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleSelectSupplierCard = (type: SupplierType) => {
    setForm((prev) => ({ ...prev, supplierType: type }));
    setStep(1);
    document.getElementById('supplier-onboarding-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  const validateStep = (targetStep: number): boolean => {
    setStepError(null);
    if (targetStep === 2) {
      if (
        form.supplierName.trim().length < 2 ||
        !isValidIndianMobile(form.phone) ||
        form.state.trim().length < 2 ||
        form.district.trim().length < 2
      ) {
        setStepError(
          'Please enter supplier/farm name, valid 10-digit Indian mobile number, state, and district.'
        );
        return false;
      }
      if (form.crop.trim().length < 2 || form.variety.trim().length < 2) {
        setStepError('Please specify crop name and variety.');
        return false;
      }
    }
    if (targetStep === 3) {
      if (!form.quantity.trim() || !form.moq.trim()) {
        setStepError('Please provide total available quantity and minimum order quantity (MOQ).');
        return false;
      }
    }
    if (targetStep === 4) {
      if (!form.moisture.trim()) {
        setStepError('Please provide an approximate moisture reading or harvest condition.');
        return false;
      }
    }
    if (targetStep === 5) {
      if (!form.photo1Id || !form.photo2Id) {
        setStepError('Please upload both sample photos of the produce lot.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (uploadingSlot !== null) return;
    if (validateStep(step)) {
      setStep((s) => Math.min(6, s + 1));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || uploadingSlot !== null) return;
    if (!form.photo1Id || !form.photo2Id) {
      setStepError('Please upload both sample photos of the produce lot.');
      return;
    }

    setStepError(null);
    setIsSubmitting(true);
    try {
      const res = await http.post<ProduceReceipt>(
        '/produce-listings',
        {
          supplier_type: form.supplierType,
          supplier_name: form.supplierName.trim(),
          contact_person: form.contactPerson.trim() || undefined,
          phone: form.phone.trim(),
          state: form.state.trim(),
          district: form.district.trim(),
          mandal: form.mandal.trim() || undefined,
          village: form.village.trim() || undefined,
          crop: form.crop.trim(),
          variety: form.variety.trim(),
          stock_status: form.stockStatus,
          availability_date: form.availabilityDate || undefined,
          quantity: form.quantity.trim(),
          bag_size: form.bagSize.trim() || undefined,
          moq: form.moq.trim(),
          moisture: form.moisture.trim(),
          broken_or_kernel: form.brokenOrKernel.trim() || undefined,
          processing_details: form.processingDetails.trim() || undefined,
          photo_1_id: form.photo1Id,
          photo_2_id: form.photo2Id,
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
      setStepError(
        err instanceof ApiClientError ? err.message : tr('Unable to submit listing. Please try again.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetAll = () => {
    setReceipt(null);
    setStep(1);
    setStepError(null);
    setForm({
      supplierType: 'Individual Farmer',
      supplierName: '',
      contactPerson: '',
      phone: '',
      state: 'Telangana',
      district: '',
      mandal: '',
      village: '',
      crop: '',
      variety: '',
      stockStatus: 'Fresh / Ready Stock',
      availabilityDate: '',
      quantity: '',
      bagSize: '50 kg PP Bag',
      moq: '',
      moisture: '',
      brokenOrKernel: '',
      processingDetails: 'Farm Graded / Cleaned',
      photo1Id: '',
      photo1Preview: '',
      photo1Name: '',
      photo2Id: '',
      photo2Preview: '',
      photo2Name: '',
      website: '',
    });
    idempotencyKeyRef.current = makeIdempotencyKey();
  };

  return (
    <div className="bg-[#FAF8EF] min-h-screen pb-20">
      {/* Page Hero */}
      <section className="bg-gradient-to-br from-[#EAF3DF] via-[#F4F8EC] to-[#FAF8EF] border-b border-[#123F27]/10 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div className="max-w-3xl space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#4D8B38]/25 text-[#123F27] text-xs font-bold uppercase tracking-wider">
              <Sprout className="w-3.5 h-3.5 text-[#4D8B38]" />
              <span>{tr('Farmer & Producer Onboarding')}</span>
            </span>
            <h1 className="font-serif-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#123F27]">
              {tr('List Your Produce on DorReach')}
            </h1>
            <p className="text-sm sm:text-base text-[#687269] leading-relaxed">
              {tr('Connect your agricultural produce with genuine businesses and bulk buyers.')}
            </p>
          </div>

          <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-[#123F27] text-white text-xs sm:text-sm font-semibold shadow-xs">
            <ShieldAlert className="w-4 h-4 text-[#D9B65D] shrink-0" />
            <span>{tr('Mandi Commission Agents are not accepted.')}</span>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
        {/* Eight Supplier Types Grid */}
        <section className="space-y-6">
          <div>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
              {tr('Who Can List Produce?')}
            </h2>
            <p className="text-xs sm:text-sm text-[#687269] mt-1">
              {tr('Select your producer category below to start your listing.')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {SUPPLIER_TYPES.map((item, idx) => {
              const selected = form.supplierType === item.type;
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => handleSelectSupplierCard(item.type)}
                  className={`text-left p-5 rounded-3xl border transition-all flex flex-col justify-between gap-3 cursor-pointer ${
                    selected
                      ? 'bg-[#EAF3DF] border-[#123F27] shadow-sm'
                      : 'bg-white border-[#123F27]/12 hover:border-[#4D8B38]/50 hover:shadow-xs'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FAF8EF] text-[#123F27] border border-[#123F27]/10">
                        0{idx + 1}
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#4D8B38]">
                        {tr(item.tagline)}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-[#123F27]">{tr(item.type)}</h3>
                    <p className="text-xs text-[#687269] mt-1.5 leading-relaxed">
                      {tr(item.description)}
                    </p>
                  </div>
                  <div className="text-xs font-bold text-[#123F27] flex items-center gap-1 pt-1">
                    <span>{selected ? tr('Selected') : tr('Select Supplier Type')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 6-Step Onboarding Progress & Multi-Step Form */}
        <section id="supplier-onboarding-form" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-[#123F27]/12 shadow-2xs space-y-5">
              <h2 className="font-serif-display text-2xl font-bold text-[#123F27]">
                {tr('Onboarding Process')}
              </h2>
              <ol className="space-y-3">
                {ONBOARDING_STEPS.map((label, idx) => {
                  const stepNum = idx + 1;
                  const active = step === stepNum;
                  const done = step > stepNum || Boolean(receipt);
                  return (
                    <li
                      key={label}
                      className={`flex items-center gap-3 p-2.5 rounded-xl transition-colors ${
                        active ? 'bg-[#EAF3DF] font-semibold text-[#123F27]' : 'text-[#687269]'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                          done
                            ? 'bg-[#4D8B38] text-white'
                            : active
                              ? 'bg-[#123F27] text-white'
                              : 'bg-[#FAF8EF] border border-[#123F27]/15 text-[#123F27]'
                        }`}
                      >
                        {done ? '✓' : stepNum}
                      </span>
                      <span className="text-xs sm:text-sm">{tr(label)}</span>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="bg-[#123F27] text-white rounded-3xl p-6 space-y-3 shadow-sm">
              <h3 className="font-serif-display text-xl font-bold">
                {tr('Need Help Listing Your Produce?')}
              </h3>
              <p className="text-xs text-[#EAF3DF]/85 leading-relaxed">
                {tr('Our farmer support coordinator can help record crop weights, variety names, and sample details over phone.')}
              </p>
              <a
                href={`tel:${settings.farmer_helpline.replace(/[^+\d]/g, '')}`}
                className="p-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 flex items-center gap-3 transition-colors"
              >
                <Phone className="w-5 h-5 text-[#D9B65D] shrink-0" />
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#EAF3DF]/75">
                    {tr('Farmer Helpline')}
                  </div>
                  <div className="text-sm font-bold text-white">{settings.farmer_helpline}</div>
                </div>
              </a>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-8 bg-white rounded-3xl p-6 sm:p-8 border border-[#123F27]/12 shadow-xs">
            {receipt ? (
              <div className="py-10 text-center space-y-5">
                <div className="w-16 h-16 rounded-full bg-[#EAF3DF] text-[#4D8B38] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
                    {tr('Listing Submitted for Verification')}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#687269] max-w-lg mx-auto">
                    {tr('Reference Number:')}{' '}
                    <span className="font-mono font-bold text-[#123F27]">
                      {receipt.reference_number}
                    </span>{' '}
                    — <strong>{receipt.crop}</strong> ({tr(receipt.supplier_type)})
                  </p>
                  <p className="text-xs text-[#687269]">
                    {tr('Our verification team will review your photos and contact you shortly.')}
                  </p>
                </div>

                <div className="max-w-md mx-auto bg-[#FAF8EF] rounded-2xl p-4 border border-[#123F27]/12 text-left text-xs space-y-1.5">
                  <div>
                    <strong>{tr('Supplier:')}</strong> {receipt.supplier_name} ({tr(receipt.supplier_type)})
                  </div>
                  <div>
                    <strong>{tr('Location:')}</strong> {receipt.village || '—'}, {receipt.mandal || '—'},{' '}
                    {receipt.district}, {receipt.state}
                  </div>
                  <div>
                    <strong>{tr('Crop & Stock:')}</strong> {receipt.crop} ({receipt.variety}) —{' '}
                    {receipt.quantity} (MOQ: {receipt.moq})
                  </div>
                  <div>
                    <strong>{tr('Quality:')}</strong> {receipt.moisture} • {receipt.processing_details}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={resetAll}
                  className="px-6 py-3 rounded-full bg-[#123F27] text-white text-xs font-bold hover:bg-[#0B301D] transition-colors cursor-pointer"
                >
                  {tr('Create Another Produce Listing')}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-[#123F27]/10">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
                      {tr('Step')} {step} {tr('of')} 6
                    </div>
                    <h3 className="font-serif-display text-xl sm:text-2xl font-bold text-[#123F27]">
                      {tr(ONBOARDING_STEPS[step - 1])}
                    </h3>
                  </div>
                </div>

                {/* Honeypot anti-spam trap */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="produce-website-hp">Website</label>
                  <input
                    id="produce-website-hp"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.website}
                    onChange={(e) => setForm({ ...form, website: e.target.value })}
                  />
                </div>

                {stepError && (
                  <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs text-rose-800">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{tr(stepError)}</span>
                  </div>
                )}

                {/* Step 1: Supplier Type */}
                {step === 1 && (
                  <div className="space-y-4">
                    <label className="block text-xs font-bold text-[#123F27]">
                      {tr('Supplier Type *')}
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {SUPPLIER_TYPES.map((s) => (
                        <button
                          key={s.type}
                          type="button"
                          onClick={() => setForm((p) => ({ ...p, supplierType: s.type }))}
                          className={`p-3.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                            form.supplierType === s.type
                              ? 'bg-[#EAF3DF] border-[#123F27] text-[#123F27]'
                              : 'bg-[#FAF8EF] border-[#123F27]/12 text-[#202820] hover:bg-[#EAF3DF]/40'
                          }`}
                        >
                          <div className="text-xs font-bold">{tr(s.type)}</div>
                          <div className="text-[11px] text-[#687269]">{tr(s.tagline)}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Step 2: Supplier & Crop Information */}
                {step === 2 && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#202820] mb-1">
                          {tr('Supplier / Farm / Organization Name *')}
                        </label>
                        <input
                          type="text"
                          value={form.supplierName}
                          onChange={(e) => setForm({ ...form, supplierName: e.target.value })}
                          placeholder={tr('e.g. Sri Sai FPO / Srinivas Rao Farm')}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#202820] mb-1">
                          {tr('Contact Person')}
                        </label>
                        <input
                          type="text"
                          value={form.contactPerson}
                          onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                          placeholder={tr('Full Name')}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#202820] mb-1">
                          {tr('Phone / WhatsApp *')}
                        </label>
                        <input
                          type="tel"
                          value={form.phone}
                          onChange={(e) => setForm({ ...form, phone: e.target.value })}
                          placeholder="+91 98765 43210"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#202820] mb-1">
                          {tr('State *')}
                        </label>
                        <input
                          type="text"
                          value={form.state}
                          onChange={(e) => setForm({ ...form, state: e.target.value })}
                          placeholder="Telangana"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#202820] mb-1">
                          {tr('District *')}
                        </label>
                        <input
                          type="text"
                          value={form.district}
                          onChange={(e) => setForm({ ...form, district: e.target.value })}
                          placeholder={tr('e.g. Nalgonda')}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#202820] mb-1">
                          {tr('Mandal')}
                        </label>
                        <input
                          type="text"
                          value={form.mandal}
                          onChange={(e) => setForm({ ...form, mandal: e.target.value })}
                          placeholder={tr('Mandal / Taluk')}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#202820] mb-1">
                          {tr('Village')}
                        </label>
                        <input
                          type="text"
                          value={form.village}
                          onChange={(e) => setForm({ ...form, village: e.target.value })}
                          placeholder={tr('Village Name')}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#202820] mb-1">
                          {tr('Crop *')}
                        </label>
                        <input
                          type="text"
                          value={form.crop}
                          onChange={(e) => setForm({ ...form, crop: e.target.value })}
                          placeholder={tr('e.g. Rice, Tomatoes, Groundnut, Red Chilli')}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#202820] mb-1">
                        {tr('Variety *')}
                      </label>
                      <input
                        type="text"
                        value={form.variety}
                        onChange={(e) => setForm({ ...form, variety: e.target.value })}
                        placeholder={tr('e.g. BPT 5204 Sona Masoori / Teja S17 / Kadiri-6')}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* Step 3: Stock Availability */}
                {step === 3 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#202820] mb-1">
                        {tr('Stock Status')}
                      </label>
                      <select
                        value={form.stockStatus}
                        onChange={(e) => setForm({ ...form, stockStatus: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                      >
                        <option value="Fresh / Ready Stock">{tr('Fresh / Ready Stock')}</option>
                        <option value="Upcoming Harvest">{tr('Upcoming Harvest')}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#202820] mb-1">
                        {tr('Availability Date')}
                      </label>
                      <input
                        type="date"
                        value={form.availabilityDate}
                        onChange={(e) => setForm({ ...form, availabilityDate: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#202820] mb-1">
                        {tr('Total Quantity Available *')}
                      </label>
                      <input
                        type="text"
                        value={form.quantity}
                        onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                        placeholder={tr('e.g. 12 Metric Tons')}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#202820] mb-1">
                        {tr('Bag / Crate Size')}
                      </label>
                      <input
                        type="text"
                        value={form.bagSize}
                        onChange={(e) => setForm({ ...form, bagSize: e.target.value })}
                        placeholder={tr('e.g. 25 kg / 50 kg PP Bag')}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[#202820] mb-1">
                        {tr('Minimum Order Quantity (MOQ) *')}
                      </label>
                      <input
                        type="text"
                        value={form.moq}
                        onChange={(e) => setForm({ ...form, moq: e.target.value })}
                        placeholder={tr('e.g. 500 kg or 1 Metric Ton')}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* Step 4: Quality Specifications */}
                {step === 4 && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#202820] mb-1">
                          {tr('Moisture (%) *')}
                        </label>
                        <input
                          type="text"
                          value={form.moisture}
                          onChange={(e) => setForm({ ...form, moisture: e.target.value })}
                          placeholder={tr('e.g. 12.5% or Fresh Harvest')}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#202820] mb-1">
                          {tr('Broken Percentage / Kernel Count')}
                        </label>
                        <input
                          type="text"
                          value={form.brokenOrKernel}
                          onChange={(e) => setForm({ ...form, brokenOrKernel: e.target.value })}
                          placeholder={tr('e.g. Under 3% Broken / 70-80 Count')}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#202820] mb-1">
                        {tr('Processing Details')}
                      </label>
                      <textarea
                        rows={3}
                        value={form.processingDetails}
                        onChange={(e) => setForm({ ...form, processingDetails: e.target.value })}
                        placeholder={tr('Mention Sortex cleaning, sun drying, grading, or storage method...')}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* Step 5: Upload Two Private Sample Photos */}
                {step === 5 && (
                  <div className="space-y-4">
                    <p className="text-xs text-[#687269]">
                      {tr('Attach two clear photos (JPEG, PNG, or WebP, max 5 MB each): (1) close-up sample tray and (2) stacked lot/bag overview.')}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {([1, 2] as const).map((slot) => {
                        const preview = slot === 1 ? form.photo1Preview : form.photo2Preview;
                        const fileName = slot === 1 ? form.photo1Name : form.photo2Name;
                        const isUploading = uploadingSlot === slot;
                        return (
                          <label
                            key={slot}
                            className={`relative rounded-2xl border-2 border-dashed border-[#4D8B38]/40 bg-[#FAF8EF] p-4 flex flex-col items-center justify-center text-center min-h-[180px] transition-colors overflow-hidden ${
                              isUploading ? 'opacity-70 pointer-events-none' : 'cursor-pointer hover:bg-[#EAF3DF]/40'
                            }`}
                          >
                            {isUploading ? (
                              <div className="space-y-2 flex flex-col items-center">
                                <Loader2 className="w-7 h-7 text-[#4D8B38] animate-spin" />
                                <span className="text-xs font-bold text-[#123F27]">
                                  {tr('Uploading photo...')}
                                </span>
                              </div>
                            ) : preview ? (
                              <>
                                <img
                                  src={preview}
                                  alt={`Sample photo ${slot}`}
                                  className="w-full h-32 object-cover rounded-xl mb-2"
                                />
                                <span className="text-[11px] font-semibold text-[#123F27] truncate max-w-full">
                                  {fileName}
                                </span>
                                <span className="text-[10px] text-[#4D8B38] mt-0.5">
                                  {tr('Click to replace photo')}
                                </span>
                              </>
                            ) : (
                              <div className="space-y-2">
                                <div className="w-10 h-10 rounded-full bg-white text-[#4D8B38] flex items-center justify-center mx-auto shadow-2xs">
                                  {slot === 1 ? <Camera className="w-5 h-5" /> : <Upload className="w-5 h-5" />}
                                </div>
                                <div className="text-xs font-bold text-[#123F27]">
                                  {tr('Upload Sample Photo')} {slot}
                                </div>
                                <div className="text-[11px] text-[#687269]">
                                  {slot === 1 ? tr('Close-up grain / produce tray') : tr('Full lot or stacked bags')}
                                </div>
                              </div>
                            )}
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              onChange={(e) => void handlePhotoUpload(slot, e)}
                              className="sr-only"
                              disabled={uploadingSlot !== null}
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Step 6: Review & Submit */}
                {step === 6 && (
                  <div className="space-y-4">
                    <div className="p-5 rounded-2xl bg-[#FAF8EF] border border-[#123F27]/12 space-y-2.5 text-xs">
                      <div className="font-bold text-sm text-[#123F27] border-b border-[#123F27]/10 pb-2">
                        {tr('Produce Listing Preview')}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <span className="text-[#687269]">{tr('Supplier Type:')}</span>{' '}
                          <strong className="text-[#123F27]">{tr(form.supplierType)}</strong>
                        </div>
                        <div>
                          <span className="text-[#687269]">{tr('Name & Phone:')}</span>{' '}
                          <strong className="text-[#123F27]">
                            {form.supplierName} ({form.phone})
                          </strong>
                        </div>
                        <div>
                          <span className="text-[#687269]">{tr('Location:')}</span>{' '}
                          <strong className="text-[#123F27]">
                            {form.village || '—'}, {form.mandal || '—'}, {form.district}, {form.state}
                          </strong>
                        </div>
                        <div>
                          <span className="text-[#687269]">{tr('Crop & Variety:')}</span>{' '}
                          <strong className="text-[#123F27]">
                            {form.crop} ({form.variety})
                          </strong>
                        </div>
                        <div>
                          <span className="text-[#687269]">{tr('Quantity & MOQ:')}</span>{' '}
                          <strong className="text-[#123F27]">
                            {form.quantity} • MOQ {form.moq}
                          </strong>
                        </div>
                        <div>
                          <span className="text-[#687269]">{tr('Quality:')}</span>{' '}
                          <strong className="text-[#123F27]">
                            {form.moisture} • {form.brokenOrKernel || form.processingDetails}
                          </strong>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3 pt-2">
                        {form.photo1Preview && (
                          <img
                            src={form.photo1Preview}
                            alt="Sample 1"
                            className="w-full h-24 object-cover rounded-xl border border-[#123F27]/10"
                          />
                        )}
                        {form.photo2Preview && (
                          <img
                            src={form.photo2Preview}
                            alt="Sample 2"
                            className="w-full h-24 object-cover rounded-xl border border-[#123F27]/10"
                          />
                        )}
                      </div>
                    </div>
                    <p className="text-[11px] text-[#687269]">
                      {tr('Photos are kept private for our verification team only and are never displayed publicly without approval.')}
                    </p>
                  </div>
                )}

                {/* Step Footer Buttons */}
                <div className="pt-4 border-t border-[#123F27]/10 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={step === 1 || isSubmitting}
                    onClick={() => {
                      setStepError(null);
                      setStep((s) => Math.max(1, s - 1));
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#123F27]/20 text-xs font-semibold text-[#123F27] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{tr('Previous')}</span>
                  </button>

                  {step < 6 ? (
                    <button
                      type="button"
                      id="list-produce-next-btn"
                      disabled={uploadingSlot !== null}
                      onClick={handleNext}
                      className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#123F27] hover:bg-[#0B301D] disabled:opacity-50 text-white text-xs font-bold shadow-xs cursor-pointer"
                    >
                      <span>{tr('Continue')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      id="list-produce-submit-btn"
                      disabled={isSubmitting || uploadingSlot !== null}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#4D8B38] hover:bg-[#3f752d] disabled:opacity-60 text-white text-xs font-bold shadow-sm cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{isSubmitting ? tr('Submitting...') : tr('Submit for Verification')}</span>
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
