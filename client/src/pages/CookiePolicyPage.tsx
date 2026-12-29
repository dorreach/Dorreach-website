import React from 'react';
import { Settings2 } from 'lucide-react';
import { LegalPageLayout } from '../components/legal/LegalPageLayout';
import { useCookieConsent } from '../shared/consent/CookieConsentContext';
import { useTranslatedList } from '../i18n';

const STORAGE_ROWS = [
  {
    name: 'dorreach_refresh_token',
    type: 'HTTP-only Cookie',
    category: 'Essential',
    duration: 'Up to 7 days',
    purpose: 'Keeps signed-in users authenticated via rotating refresh tokens. Not readable by JavaScript.',
  },
  {
    name: 'dorreach_retail_cart_v1',
    type: 'localStorage',
    category: 'Essential',
    duration: 'Until cleared / merged on login',
    purpose: 'Stores your guest shopping cart items before you sign in.',
  },
  {
    name: 'dorreach_language',
    type: 'localStorage',
    category: 'Essential',
    duration: 'Persistent',
    purpose: 'Remembers your selected display language (English, Hindi, Telugu, Malayalam, Tamil, or Kannada).',
  },
  {
    name: 'dorreach_translation_cache_v1',
    type: 'localStorage',
    category: 'Essential',
    duration: 'Persistent (max 800 entries)',
    purpose: 'Caches translated dynamic product/page phrases locally so pages load faster without repeat requests.',
  },
  {
    name: 'dorreach_cookie_consent_v1',
    type: 'localStorage',
    category: 'Essential',
    duration: 'Persistent',
    purpose: 'Saves your cookie consent choice (essential only or accept all) and the timestamp.',
  },
] as const;

export const CookiePolicyPage: React.FC = () => {
  const { consent, openPreferences } = useCookieConsent();
  const tr = useTranslatedList([
    'Cookie Policy',
    'How DorReach Farms uses cookies, browser storage, and third-party resources.',
    '1. What Are Cookies & Browser Storage?',
    'Cookies are small text files stored by your browser when you visit a website. Local storage lets a site save small pieces of non-sensitive preference data directly in your browser so features like your shopping cart and language selection continue working between visits.',
    '2. Cookies & Storage Keys We Actually Use',
    'The login refresh cookie (dorreach_refresh_token) and functional storage keys below are strictly necessary for the site to operate. We do not currently run any advertising or analytics tracking cookies.',
    'Key / Name',
    'Type',
    'Category',
    'Duration',
    'Purpose',
    '3. Third-Party Runtime Requests',
    'Razorpay Checkout (https://checkout.razorpay.com/v1/checkout.js): Loaded only when you initiate online payment on the Checkout page. Razorpay may set its own technical cookies or fraud-prevention identifiers as governed by Razorpay’s own policies.',
    'Google Fonts (fonts.googleapis.com / fonts.gstatic.com): Loaded to display our English and Indian-language scripts (Devanagari, Telugu, Malayalam, Tamil, and Kannada) cleanly and legibly across devices.',
    'Outbound links (WhatsApp, Instagram, YouTube, LinkedIn): We use plain links rather than embedded tracking widgets or pixels. Those external services apply their own policies only if you click them.',
    '4. Non-Essential Scripts & Your Consent',
    'Optional analytics or marketing scripts are not currently active on DorReach Farms. If any optional scripts are introduced in the future, they will only load after you choose "Accept all".',
    '5. Manage Your Preferences',
    'Current selection:',
    'Accept all',
    'Essential only',
    'Not selected yet',
    'Change Cookie Preferences',
    'You can also clear or block cookies in your browser settings at any time. Blocking the essential login cookie will prevent account sign-in from staying active.',
    ...STORAGE_ROWS.flatMap((r) => [r.type, r.category, r.duration, r.purpose]),
  ]);

  const currentLabel =
    consent?.choice === 'all'
      ? tr('Accept all')
      : consent?.choice === 'essential'
        ? tr('Essential only')
        : tr('Not selected yet');

  return (
    <LegalPageLayout
      title="Cookie Policy"
      subtitle="How DorReach Farms uses cookies, browser storage, and third-party resources."
      currentPath="/cookie-policy"
    >
      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('1. What Are Cookies & Browser Storage?')}
        </h2>
        <p className="text-[#4D5A4E]">
          {tr(
            'Cookies are small text files stored by your browser when you visit a website. Local storage lets a site save small pieces of non-sensitive preference data directly in your browser so features like your shopping cart and language selection continue working between visits.'
          )}
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('2. Cookies & Storage Keys We Actually Use')}
        </h2>
        <p className="text-[#4D5A4E]">
          {tr(
            'The login refresh cookie (dorreach_refresh_token) and functional storage keys below are strictly necessary for the site to operate. We do not currently run any advertising or analytics tracking cookies.'
          )}
        </p>

        <div className="overflow-x-auto rounded-2xl border border-[#123F27]/12">
          <table className="w-full text-left text-xs border-collapse min-w-[560px]">
            <thead className="bg-[#EAF3DF]/70 text-[#123F27]">
              <tr>
                <th className="px-3.5 py-2.5 font-bold">{tr('Key / Name')}</th>
                <th className="px-3.5 py-2.5 font-bold">{tr('Type')}</th>
                <th className="px-3.5 py-2.5 font-bold">{tr('Category')}</th>
                <th className="px-3.5 py-2.5 font-bold">{tr('Duration')}</th>
                <th className="px-3.5 py-2.5 font-bold">{tr('Purpose')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#123F27]/10 bg-white">
              {STORAGE_ROWS.map((row) => (
                <tr key={row.name} className="align-top">
                  <td className="px-3.5 py-2.5 font-mono text-[11px] font-semibold text-[#123F27] whitespace-nowrap">
                    {row.name}
                  </td>
                  <td className="px-3.5 py-2.5 text-[#4D5A4E] whitespace-nowrap">
                    {tr(row.type)}
                  </td>
                  <td className="px-3.5 py-2.5">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-[#EAF3DF] text-[#123F27] text-[10px] font-bold">
                      {tr(row.category)}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 text-[#4D5A4E] whitespace-nowrap">
                    {tr(row.duration)}
                  </td>
                  <td className="px-3.5 py-2.5 text-[#4D5A4E] leading-relaxed">
                    {tr(row.purpose)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('3. Third-Party Runtime Requests')}
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-[#4D5A4E]">
          <li>
            {tr(
              'Razorpay Checkout (https://checkout.razorpay.com/v1/checkout.js): Loaded only when you initiate online payment on the Checkout page. Razorpay may set its own technical cookies or fraud-prevention identifiers as governed by Razorpay’s own policies.'
            )}
          </li>
          <li>
            {tr(
              'Google Fonts (fonts.googleapis.com / fonts.gstatic.com): Loaded to display our English and Indian-language scripts (Devanagari, Telugu, Malayalam, Tamil, and Kannada) cleanly and legibly across devices.'
            )}
          </li>
          <li>
            {tr(
              'Outbound links (WhatsApp, Instagram, YouTube, LinkedIn): We use plain links rather than embedded tracking widgets or pixels. Those external services apply their own policies only if you click them.'
            )}
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('4. Non-Essential Scripts & Your Consent')}
        </h2>
        <p className="text-[#4D5A4E]">
          {tr(
            'Optional analytics or marketing scripts are not currently active on DorReach Farms. If any optional scripts are introduced in the future, they will only load after you choose "Accept all".'
          )}
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('5. Manage Your Preferences')}
        </h2>
        <div className="p-4 rounded-2xl bg-[#EAF3DF]/60 border border-[#4D8B38]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-[#123F27]">
            <span className="font-bold">{tr('Current selection:')} </span>
            <span className="font-semibold text-[#4D8B38]">{currentLabel}</span>
          </div>
          <button
            type="button"
            onClick={openPreferences}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#123F27] hover:bg-[#0B301D] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <Settings2 className="w-3.5 h-3.5 text-[#D9B65D]" />
            <span>{tr('Change Cookie Preferences')}</span>
          </button>
        </div>
        <p className="text-xs text-[#687269]">
          {tr(
            'You can also clear or block cookies in your browser settings at any time. Blocking the essential login cookie will prevent account sign-in from staying active.'
          )}
        </p>
      </section>
    </LegalPageLayout>
  );
};
