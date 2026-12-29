import React, { useRef, useState } from 'react';
import {
  MessageSquare,
  Sprout,
  Building2,
  ShoppingBag,
  Phone,
  Mail,
  MapPin,
  MessageCircle,
  CheckCircle2,
  AlertCircle,
  Send,
} from 'lucide-react';
import { getWhatsAppUrl } from '../utils/whatsapp';
import {
  BUSINESS_ADDRESS,
  BUSINESS_EMAIL,
  BUSINESS_LEGAL_NAME,
  BUSINESS_PHONES,
  BUSINESS_SUPPORT_HOURS,
} from '../components/legal/LegalPageLayout';
import { useStoreSettings } from '../shared/settings/SettingsContext';
import { http } from '../shared/api/http';
import { ApiClientError } from '../shared/types/api';
import { useTranslatedList, useTranslation } from '../i18n';

type ContactCategory =
  | 'General Enquiries'
  | 'Farmer Support'
  | 'Bulk Buyer Enquiries'
  | 'Own Product Enquiries';

const CONTACT_CATEGORIES: {
  title: ContactCategory;
  desc: string;
  placeholderContact: string;
  icon: typeof MessageSquare;
}[] = [
  {
    title: 'General Enquiries',
    desc: 'Brand collaborations, media queries, and partnership conversations.',
    placeholderContact: 'General Desk • Direct Support',
    icon: MessageSquare,
  },
  {
    title: 'Farmer Support',
    desc: 'Help listing harvests, uploading sample photos, or updating availability.',
    placeholderContact: 'Farmer Helpline • Sun–Sat, 6 AM – 12 PM IST',
    icon: Sprout,
  },
  {
    title: 'Bulk Buyer Enquiries',
    desc: 'Wholesale grain, vegetable, fruit, pulse, and spice procurement inquiries.',
    placeholderContact: 'Bulk Sourcing Desk • Direct Quotes',
    icon: Building2,
  },
  {
    title: 'Own Product Enquiries',
    desc: 'Questions on Honey, Desi Cow Ghee, Red Chilli, Turmeric, and Natural Oils.',
    placeholderContact: 'Retail Care • Pantry Packs & Gifting',
    icon: ShoppingBag,
  },
];

function makeIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `cnt-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function isValidIndianMobile(raw: string): boolean {
  let digits = raw.replace(/\D+/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits);
}

interface ContactReceipt {
  reference_number: string;
  category: string;
  name: string;
}

export const ContactPage: React.FC = () => {
  const { settings } = useStoreSettings();
  const { t } = useTranslation();
  const tr = useTranslatedList([
    'Official Contact Desk',
    'Get in Touch with DorReach',
    'Reach the right DorReach desk for farmer onboarding, bulk procurement, DorReach own retail products, or general enquiries.',
    ...CONTACT_CATEGORIES.flatMap((c) => [c.title, c.desc, c.placeholderContact]),
    'WhatsApp Quick Connect',
    'Chat Directly on WhatsApp',
    'Need fast answers about stock availability, sample videos, or DorReach retail jars? Start a direct WhatsApp conversation.',
    'Open WhatsApp Chat',
    'Phone, Email & Business Location',
    'Farmer Helpline',
    'Business Location',
    'Support Hours',
    'Sun–Sat, 6 AM – 12 PM IST',
    'Send Us a Message',
    'Full Name *',
    'Phone / WhatsApp *',
    'Email Address',
    'City / District',
    'Message *',
    'Category',
    'Your Full Name',
    'How can our team assist you today?',
    'Please enter your name.',
    'Please enter a valid 10-digit Indian mobile number.',
    'Please enter a valid email address.',
    'Please enter a short message (at least 5 characters).',
    'Message Received',
    'Our team will get back to you soon.',
    'Send Another Message',
    'Submitting...',
    'Reference Number:',
    'under',
    'e.g. Hyderabad, Telangana',
    'Unable to send message. Please try again.',
  ]);

  const [selectedCategory, setSelectedCategory] =
    useState<ContactCategory>('General Enquiries');
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    city: '',
    message: '',
    website: '', // honeypot
  });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<ContactReceipt | null>(null);
  const idempotencyKeyRef = useRef<string>(makeIdempotencyKey());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (form.name.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (!isValidIndianMobile(form.phone)) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (form.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.message.trim().length < 5) {
      setError('Please enter a short message (at least 5 characters).');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const res = await http.post<ContactReceipt>(
        '/contact',
        {
          category: selectedCategory,
          name: form.name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim() || undefined,
          city: form.city.trim() || undefined,
          message: form.message.trim(),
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
      setError(
        err instanceof ApiClientError ? err.message : tr('Unable to send message. Please try again.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FAF8EF] min-h-screen pb-20">
      {/* Page Hero */}
      <section className="bg-gradient-to-br from-[#EAF3DF] via-[#F4F8EC] to-[#FAF8EF] border-b border-[#123F27]/10 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <span className="inline-block px-3 py-1 rounded-full bg-white border border-[#4D8B38]/25 text-[#123F27] text-xs font-bold uppercase tracking-wider">
            {tr('Official Contact Desk')}
          </span>
          <h1 className="font-serif-display text-3xl sm:text-5xl font-bold text-[#123F27]">
            {tr('Get in Touch with DorReach')}
          </h1>
          <p className="text-sm sm:text-base text-[#687269] max-w-2xl leading-relaxed">
            {tr('Reach the right DorReach desk for farmer onboarding, bulk procurement, DorReach own retail products, or general enquiries.')}
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        {/* Four Contact Category Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CONTACT_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = selectedCategory === cat.title;
            return (
              <button
                key={cat.title}
                type="button"
                onClick={() => setSelectedCategory(cat.title)}
                className={`text-left p-6 rounded-3xl border transition-all flex flex-col justify-between gap-4 cursor-pointer ${
                  active
                    ? 'bg-[#EAF3DF] border-[#123F27] shadow-sm'
                    : 'bg-white border-[#123F27]/12 hover:border-[#4D8B38]/50'
                }`}
              >
                <div className="space-y-3">
                  <span className="w-11 h-11 rounded-2xl bg-white text-[#4D8B38] border border-[#4D8B38]/25 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </span>
                  <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
                    {tr(cat.title)}
                  </h2>
                  <p className="text-xs text-[#687269] leading-relaxed">{tr(cat.desc)}</p>
                </div>
                <div className="pt-3 border-t border-[#123F27]/10 text-[11px] font-bold text-[#123F27]">
                  {tr(cat.placeholderContact)}
                </div>
              </button>
            );
          })}
        </section>

        {/* Contact Form + WhatsApp & Business Location */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-[#123F27] text-white rounded-3xl p-6 sm:p-7 space-y-4 shadow-sm">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#D9B65D] text-xs font-bold">
                <MessageCircle className="w-4 h-4" />
                <span>{tr('WhatsApp Quick Connect')}</span>
              </div>
              <h3 className="font-serif-display text-2xl font-bold">
                {tr('Chat Directly on WhatsApp')}
              </h3>
              <p className="text-xs sm:text-sm text-[#EAF3DF]/85 leading-relaxed">
                {tr('Need fast answers about stock availability, sample videos, or DorReach retail jars? Start a direct WhatsApp conversation.')}
              </p>
              <a
                href={getWhatsAppUrl(
                  `Hello DorReach (${selectedCategory}), I would like to connect with your team.`,
                  settings.whatsapp_number
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full bg-[#4D8B38] hover:bg-[#3f752d] text-white text-xs sm:text-sm font-bold transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{tr('Open WhatsApp Chat')}</span>
              </a>
            </div>

            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#123F27]/12 space-y-5">
              <div className="space-y-0.5">
                <h3 className="font-serif-display text-xl font-bold text-[#123F27]">
                  {tr('Phone, Email & Business Location')}
                </h3>
                <p className="text-xs font-semibold text-[#4D8B38]">{BUSINESS_LEGAL_NAME}</p>
              </div>

              <div className="space-y-4 text-xs sm:text-sm">
                <div className="flex items-start gap-3">
                  <span className="w-9 h-9 rounded-xl bg-[#EAF3DF] text-[#4D8B38] flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="font-bold text-[#123F27]">{t('contact.phone')}</div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      {BUSINESS_PHONES.map((p, idx) => (
                        <React.Fragment key={p.display}>
                          <a
                            href={p.href}
                            className="text-[#4D8B38] font-medium hover:underline whitespace-nowrap"
                          >
                            {p.display}
                          </a>
                          {idx < BUSINESS_PHONES.length - 1 && (
                            <span className="text-[#687269]">/</span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="w-9 h-9 rounded-xl bg-[#EAF3DF] text-[#4D8B38] flex items-center justify-center shrink-0">
                    <Sprout className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="font-bold text-[#123F27]">{tr('Farmer Helpline')}</div>
                    <a
                      href={BUSINESS_PHONES[0].href}
                      className="text-[#4D8B38] font-medium hover:underline"
                    >
                      {BUSINESS_PHONES[0].display}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="w-9 h-9 rounded-xl bg-[#EAF3DF] text-[#4D8B38] flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="font-bold text-[#123F27]">{t('contact.email')}</div>
                    <a
                      href={`mailto:${BUSINESS_EMAIL}`}
                      className="text-[#4D8B38] font-medium hover:underline break-all"
                    >
                      {BUSINESS_EMAIL}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="w-9 h-9 rounded-xl bg-[#EAF3DF] text-[#4D8B38] flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="font-bold text-[#123F27]">{tr('Business Location')}</div>
                    <div className="text-[#687269]">{BUSINESS_ADDRESS}</div>
                    <div className="text-[11px] text-[#4D8B38] mt-1 font-medium">
                      {tr(BUSINESS_SUPPORT_HOURS)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-[#123F27]/12 shadow-xs">
            {receipt ? (
              <div className="py-10 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-[#EAF3DF] text-[#4D8B38] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <h3 className="font-serif-display text-2xl font-bold text-[#123F27]">
                  {tr('Message Received')}
                </h3>
                <p className="text-xs sm:text-sm text-[#687269] max-w-md mx-auto">
                  {tr('Reference Number:')}{' '}
                  <span className="font-mono font-bold text-[#123F27]">
                    {receipt.reference_number}
                  </span>{' '}
                  {tr('under')} <strong>{tr(receipt.category)}</strong>.
                </p>
                <p className="text-xs text-[#687269]">
                  {tr('Our team will get back to you soon.')}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setReceipt(null);
                    setError(null);
                    setForm({ name: '', phone: '', email: '', city: '', message: '', website: '' });
                    idempotencyKeyRef.current = makeIdempotencyKey();
                  }}
                  className="px-6 py-2.5 rounded-full bg-[#123F27] text-white text-xs font-bold cursor-pointer"
                >
                  {tr('Send Another Message')}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="border-b border-[#123F27]/10 pb-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
                    {tr(selectedCategory)}
                  </div>
                  <h2 className="font-serif-display text-2xl font-bold text-[#123F27] mt-1">
                    {tr('Send Us a Message')}
                  </h2>
                </div>

                {error && (
                  <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs text-rose-800">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{tr(error)}</span>
                  </div>
                )}

                {/* Honeypot anti-spam trap */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="contact-website-hp">Website</label>
                  <input
                    id="contact-website-hp"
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
                      {tr('Category')}
                    </label>
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value as ContactCategory)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                    >
                      {CONTACT_CATEGORIES.map((c) => (
                        <option key={c.title} value={c.title}>
                          {tr(c.title)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#202820] mb-1">
                      {tr('Full Name *')}
                    </label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder={tr('Your Full Name')}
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
                      {tr('Email Address')}
                    </label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202820] mb-1">
                    {tr('City / District')}
                  </label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder={tr('e.g. Hyderabad, Telangana')}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202820] mb-1">
                    {tr('Message *')}
                  </label>
                  <textarea
                    rows={4}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder={tr('How can our team assist you today?')}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  id="contact-form-submit-btn"
                  disabled={isSubmitting}
                  className="w-full py-3.5 px-6 rounded-full bg-[#123F27] hover:bg-[#0B301D] disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4 text-[#D9B65D]" />
                  <span>{isSubmitting ? tr('Submitting...') : t('contact.sendMessage')}</span>
                </button>
              </form>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
