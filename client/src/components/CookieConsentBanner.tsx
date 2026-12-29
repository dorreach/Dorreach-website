import React from 'react';
import { Link } from 'react-router-dom';
import { Cookie, X } from 'lucide-react';
import { useCookieConsent } from '../shared/consent/CookieConsentContext';
import { useTranslatedList } from '../i18n';

export const CookieConsentBanner: React.FC = () => {
  const { consent, bannerVisible, acceptAll, acceptEssentialOnly, closeBanner } =
    useCookieConsent();
  const tr = useTranslatedList([
    'Cookies & Storage',
    'We use essential cookies and browser storage for sign-in, your cart, and language preference. Optional scripts stay off until you agree.',
    'Learn more',
    'Essential only',
    'Accept all',
    'Close cookie preferences',
  ]);

  if (!bannerVisible) return null;

  return (
    <div
      id="cookie-consent-banner"
      role="region"
      aria-label={tr('Cookies & Storage')}
      className="fixed inset-x-0 bottom-[76px] lg:bottom-4 z-[35] px-3 sm:px-4 pointer-events-none"
    >
      <div className="pointer-events-auto max-w-4xl mx-auto bg-[#FAF8EF]/98 backdrop-blur-md border border-[#123F27]/18 shadow-[0_12px_32px_rgba(11,48,29,0.22)] rounded-2xl p-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-full bg-[#EAF3DF] text-[#123F27] flex items-center justify-center shrink-0 mt-0.5">
            <Cookie className="w-4 h-4 text-[#4D8B38]" />
          </span>
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#123F27]">{tr('Cookies & Storage')}</span>
              {consent !== null && (
                <button
                  type="button"
                  onClick={closeBanner}
                  aria-label={tr('Close cookie preferences')}
                  className="sm:hidden p-1 rounded-full text-[#687269] hover:text-[#123F27] hover:bg-[#EAF3DF] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <p className="text-[11.5px] sm:text-xs text-[#4D5A4E] leading-relaxed">
              {tr(
                'We use essential cookies and browser storage for sign-in, your cart, and language preference. Optional scripts stay off until you agree.'
              )}{' '}
              <Link
                to="/cookie-policy"
                className="sm:hidden font-semibold text-[#123F27] underline underline-offset-2 hover:text-[#4D8B38] whitespace-nowrap"
              >
                {tr('Learn more')}
              </Link>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/cookie-policy"
            className="hidden sm:inline-flex items-center px-3 py-2 rounded-full text-xs font-semibold text-[#123F27] hover:bg-[#EAF3DF] transition-colors whitespace-nowrap"
          >
            {tr('Learn more')}
          </Link>
          <button
            type="button"
            id="cookie-essential-only-btn"
            onClick={acceptEssentialOnly}
            className="flex-1 sm:flex-initial px-3.5 py-2 rounded-full bg-white border border-[#123F27]/20 hover:border-[#123F27] text-[#123F27] text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
          >
            {tr('Essential only')}
          </button>
          <button
            type="button"
            id="cookie-accept-all-btn"
            onClick={acceptAll}
            className="flex-1 sm:flex-initial px-4 py-2 rounded-full bg-[#123F27] hover:bg-[#0B301D] text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer shadow-2xs"
          >
            {tr('Accept all')}
          </button>
          {consent !== null && (
            <button
              type="button"
              onClick={closeBanner}
              aria-label={tr('Close cookie preferences')}
              className="hidden sm:flex w-7 h-7 rounded-full items-center justify-center text-[#687269] hover:text-[#123F27] hover:bg-[#EAF3DF] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
