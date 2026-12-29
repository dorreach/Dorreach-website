import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, MapPin, Clock } from 'lucide-react';
import { useTranslatedList } from '../../i18n';

export const BUSINESS_LEGAL_NAME = 'DorReach Farms';
export const BUSINESS_BRAND_NAME = 'DorReach Farms';
export const BUSINESS_ADDRESS = 'Madhapur, Hyderabad, Telangana 500081, India';
export const BUSINESS_EMAIL = 'contact@dorreachfarms.com';
export const BUSINESS_PHONES = [
  { display: '7995439421', href: 'tel:+917995439421' },
  { display: '9182986717', href: 'tel:+919182986717' },
] as const;
export const BUSINESS_SUPPORT_HOURS = 'Sun–Sat, 6 AM – 12 PM IST';
export const LEGAL_LAST_UPDATED = '30 December 2026';

export const LEGAL_NAV_LINKS = [
  { label: 'Privacy Policy', to: '/privacy-policy' },
  { label: 'Terms of Service', to: '/terms' },
  { label: 'Refund Policy', to: '/refund-policy' },
  { label: 'Shipping Policy', to: '/shipping-policy' },
  { label: 'Cookie Policy', to: '/cookie-policy' },
] as const;

interface LegalPageLayoutProps {
  title: string;
  subtitle?: string;
  lastUpdated?: string;
  currentPath?: string;
  children: React.ReactNode;
}

export const LegalPageLayout: React.FC<LegalPageLayoutProps> = ({
  title,
  subtitle,
  lastUpdated = LEGAL_LAST_UPDATED,
  currentPath,
  children,
}) => {
  const tr = useTranslatedList([
    'Back to Home',
    'Last updated:',
    'From Farm. For You.',
    'Questions or Requests',
    'Email:',
    'Phone:',
    'Address:',
    'Support Hours:',
    ...LEGAL_NAV_LINKS.map((l) => l.label),
    title,
    subtitle,
  ]);

  return (
    <div className="bg-[#FAF8EF] min-h-screen pb-24 lg:pb-20">
      {/* Header Band */}
      <section className="bg-gradient-to-br from-[#EAF3DF] via-[#F4F8EC] to-[#FAF8EF] border-b border-[#123F27]/10 py-10 sm:py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123F27] hover:text-[#4D8B38]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{tr('Back to Home')}</span>
          </Link>

          <h1 className="font-serif-display text-2xl sm:text-4xl font-bold text-[#123F27] leading-tight">
            {tr(title)}
          </h1>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[#687269]">
            <span className="font-semibold text-[#123F27]">{BUSINESS_LEGAL_NAME}</span>
            <span aria-hidden="true">•</span>
            <span>{tr('From Farm. For You.')}</span>
            <span aria-hidden="true">•</span>
            <span>
              {tr('Last updated:')} {lastUpdated}
            </span>
          </div>

          {subtitle && (
            <p className="text-xs sm:text-sm text-[#4D5A4E] max-w-2xl leading-relaxed pt-1">
              {tr(subtitle)}
            </p>
          )}

          {/* Cross-policy pill navigation */}
          <nav
            aria-label="Policy Navigation"
            className="flex flex-wrap items-center gap-1.5 pt-3"
          >
            {LEGAL_NAV_LINKS.map((link) => {
              const active = currentPath === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#123F27] text-white'
                      : 'bg-white border border-[#123F27]/12 text-[#123F27] hover:bg-[#EAF3DF]'
                  }`}
                >
                  {tr(link.label)}
                </Link>
              );
            })}
          </nav>
        </div>
      </section>

      {/* Main Readable Card */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 space-y-6">
        <article className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-10 border border-[#123F27]/12 shadow-2xs space-y-7 text-[13.5px] sm:text-sm text-[#202820] leading-relaxed break-words">
          {children}

          {/* Shared Official Contact Block */}
          <section className="pt-4 border-t border-[#123F27]/10 space-y-3">
            <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
              {tr('Questions or Requests')}
            </h2>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF8EF] border border-[#123F27]/12 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-[13px] text-[#202820]">
              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#4D8B38] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="font-bold text-[#123F27]">{tr('Email:')}</div>
                  <a
                    href={`mailto:${BUSINESS_EMAIL}`}
                    className="text-[#4D8B38] font-medium hover:underline break-all"
                  >
                    {BUSINESS_EMAIL}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#4D8B38] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="font-bold text-[#123F27]">{tr('Phone:')}</div>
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

              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#4D8B38] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="font-bold text-[#123F27]">{tr('Address:')}</div>
                  <div className="text-[#4D5A4E]">
                    {BUSINESS_LEGAL_NAME}, {BUSINESS_ADDRESS}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#4D8B38] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="font-bold text-[#123F27]">{tr('Support Hours:')}</div>
                  <div className="text-[#4D5A4E]">{BUSINESS_SUPPORT_HOURS}</div>
                </div>
              </div>
            </div>
          </section>
        </article>
      </div>
    </div>
  );
};
