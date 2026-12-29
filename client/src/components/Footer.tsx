import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Instagram,
  Youtube,
  Linkedin,
  MessageCircle,
  Mail,
  Phone,
  MapPin,
  CheckCircle2,
  Leaf,
} from 'lucide-react';
import { DorReachLogo } from './DorReachLogo';
import { getWhatsAppUrl } from '../utils/whatsapp';
import {
  BUSINESS_ADDRESS,
  BUSINESS_EMAIL,
  BUSINESS_LEGAL_NAME,
  BUSINESS_PHONES,
} from './legal/LegalPageLayout';
import { useCookieConsent } from '../shared/consent/CookieConsentContext';
import { useStoreSettings } from '../shared/settings/SettingsContext';
import { useTranslatedList, useTranslation } from '../i18n';

export const Footer: React.FC = () => {
  const { settings } = useStoreSettings();
  const { openPreferences } = useCookieConsent();
  const { t } = useTranslation();
  const tr = useTranslatedList([
    'Refund Policy',
    'Shipping Policy',
    'Cookie Policy',
    'Cookie Preferences',
  ]);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'error' | 'subscribed'>('idle');

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newsletterEmail.trim();
    if (!cleaned || !cleaned.includes('@') || !cleaned.includes('.')) {
      setNewsletterStatus('error');
      return;
    }
    setNewsletterStatus('subscribed');
    setNewsletterEmail('');
  };

  return (
    <footer
      id="main-footer"
      className="bg-gradient-to-b from-[#123F27] to-[#0B301D] text-[#FAF8EF] border-t border-[#123F27]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-36 sm:pt-16 lg:pb-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Col 1: Brand & Contact Placeholders */}
          <div className="lg:col-span-4 space-y-5">
            <Link to="/" className="inline-block">
              <DorReachLogo variant="dark" size="lg" showTagline />
            </Link>
            <p className="text-xs sm:text-sm text-[#EAF3DF]/85 leading-relaxed max-w-sm">
              {t('footer.aboutBlurb')}
            </p>
            <div className="space-y-2 text-xs text-[#EAF3DF]/85 pt-1">
              <div className="flex items-center gap-2 flex-wrap">
                <Phone className="w-3.5 h-3.5 text-[#D9B65D] shrink-0" />
                {BUSINESS_PHONES.map((p, idx) => (
                  <React.Fragment key={p.display}>
                    <a href={p.href} className="hover:text-[#D9B65D] transition-colors">
                      {p.display}
                    </a>
                    {idx < BUSINESS_PHONES.length - 1 && <span className="text-white/40">/</span>}
                  </React.Fragment>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#D9B65D] shrink-0" />
                <a
                  href={`mailto:${BUSINESS_EMAIL}`}
                  className="hover:text-[#D9B65D] transition-colors break-all"
                >
                  {BUSINESS_EMAIL}
                </a>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#D9B65D] shrink-0 mt-0.5" />
                <span>{BUSINESS_ADDRESS}</span>
              </div>
            </div>
          </div>

          {/* Col 2: Quick Links */}
          <div className="lg:col-span-2 space-y-3.5">
            <h3 className="text-sm font-bold text-white tracking-wide">{t('footer.quickLinks')}</h3>
            <ul className="space-y-2.5 text-xs text-[#EAF3DF]/85">
              <li>
                <Link to="/" className="hover:text-[#D9B65D] transition-colors">
                  {t('navbar.home')}
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#D9B65D] transition-colors">
                  {t('navbar.aboutUs')}
                </Link>
              </li>
              <li>
                <Link to="/quality-promise" className="hover:text-[#D9B65D] transition-colors">
                  {t('navbar.qualityPromise')}
                </Link>
              </li>
              <li>
                <Link to="/blog" className="hover:text-[#D9B65D] transition-colors">
                  {t('navbar.blog')}
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#D9B65D] transition-colors">
                  {t('navbar.contact')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Services & Products */}
          <div className="lg:col-span-3 grid grid-cols-2 gap-6">
            <div className="space-y-3.5">
              <h3 className="text-sm font-bold text-white tracking-wide">{t('footer.ourServices')}</h3>
              <ul className="space-y-2.5 text-xs text-[#EAF3DF]/85">
                <li>
                  <Link
                    to="/services/live-catalog"
                    className="hover:text-[#D9B65D] transition-colors"
                  >
                    {t('navbar.services.liveCatalog')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/services/list-your-produce"
                    className="hover:text-[#D9B65D] transition-colors"
                  >
                    {t('navbar.services.listProduce')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/services/buyer-inquiry"
                    className="hover:text-[#D9B65D] transition-colors"
                  >
                    {t('navbar.services.buyerInquiry')}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3.5">
              <h3 className="text-sm font-bold text-white tracking-wide">{t('footer.ourProducts')}</h3>
              <ul className="space-y-2.5 text-xs text-[#EAF3DF]/85">
                <li>
                  <Link to="/products/honey" className="hover:text-[#D9B65D] transition-colors">
                    {t('navbar.productItems.honey')}
                  </Link>
                </li>
                <li>
                  <Link to="/products/ghee" className="hover:text-[#D9B65D] transition-colors">
                    {t('navbar.productItems.ghee')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/products/red-chilli"
                    className="hover:text-[#D9B65D] transition-colors"
                  >
                    {t('navbar.productItems.redChilli')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/products/natural-oils"
                    className="hover:text-[#D9B65D] transition-colors"
                  >
                    {t('footer.oilsAndMore')}
                  </Link>
                </li>
                <li>
                  <Link to="/products" className="hover:text-[#D9B65D] transition-colors">
                    {t('footer.viewAll')}
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Col 4: Follow Us & Newsletter */}
          <div className="lg:col-span-3 space-y-5">
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white tracking-wide">{t('footer.followUs')}</h3>
              <div className="flex items-center gap-2.5">
                <a
                  href={getWhatsAppUrl(undefined, settings.whatsapp_number)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="DorReach WhatsApp"
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-[#4D8B38] flex items-center justify-center text-white transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
                <a
                  href="https://www.instagram.com/dorreach_farms"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="DorReach Instagram"
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-[#4D8B38] flex items-center justify-center text-white transition-colors"
                >
                  <Instagram className="w-4 h-4" />
                </a>
                <a
                  href="https://www.youtube.com/@dorReach"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="DorReach YouTube"
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-[#4D8B38] flex items-center justify-center text-white transition-colors"
                >
                  <Youtube className="w-4 h-4" />
                </a>
                <a
                  href="https://www.linkedin.com/in/dorreach"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="DorReach LinkedIn"
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-[#4D8B38] flex items-center justify-center text-white transition-colors"
                >
                  <Linkedin className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Stay Connected Newsletter UI */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-bold text-white tracking-wide">{t('footer.stayConnected')}</h3>
              <p className="text-xs text-[#EAF3DF]/80">
                {t('footer.newsletterBlurb')}
              </p>
              <form onSubmit={handleSubscribe} className="flex items-stretch rounded-lg overflow-hidden bg-white p-1">
                <input
                  id="footer-newsletter-email"
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => {
                    setNewsletterEmail(e.target.value);
                    if (newsletterStatus !== 'idle') setNewsletterStatus('idle');
                  }}
                  placeholder={t('footer.newsletterPlaceholder')}
                  aria-label={t('footer.newsletterPlaceholder')}
                  className="flex-1 min-w-0 px-3 py-2 text-xs text-[#202820] placeholder:text-[#687269] bg-transparent focus:outline-none"
                />
                <button
                  type="submit"
                  id="footer-newsletter-submit"
                  className="px-4 py-2 rounded-md bg-[#4D8B38] hover:bg-[#3f752d] text-white text-xs font-bold transition-colors shrink-0 cursor-pointer"
                >
                  {t('footer.subscribe')}
                </button>
              </form>
              {newsletterStatus === 'error' && (
                <p className="text-[11px] text-[#D9B65D]">
                  {t('footer.newsletterError')}
                </p>
              )}
              {newsletterStatus === 'subscribed' && (
                <p className="text-[11px] text-[#EAF3DF] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#8CCB66]" />
                  <span>{t('footer.newsletterSuccess')}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Copyright & All 7 Required Legal / Info Links */}
        <div className="mt-12 pt-6 border-t border-white/15 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs text-[#EAF3DF]/80">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-3 gap-y-1.5">
              <Link to="/about" className="hover:text-[#D9B65D] transition-colors whitespace-nowrap">
                {t('navbar.aboutUs')}
              </Link>
              <span className="text-white/30">|</span>
              <Link to="/contact" className="hover:text-[#D9B65D] transition-colors whitespace-nowrap">
                {t('navbar.contact')}
              </Link>
              <span className="text-white/30">|</span>
              <Link
                to="/privacy-policy"
                className="hover:text-[#D9B65D] transition-colors whitespace-nowrap"
              >
                {t('footer.privacyPolicy')}
              </Link>
              <span className="text-white/30">|</span>
              <Link to="/terms" className="hover:text-[#D9B65D] transition-colors whitespace-nowrap">
                {t('footer.termsConditions')}
              </Link>
              <span className="text-white/30">|</span>
              <Link
                to="/refund-policy"
                className="hover:text-[#D9B65D] transition-colors whitespace-nowrap"
              >
                {tr('Refund Policy')}
              </Link>
              <span className="text-white/30">|</span>
              <Link
                to="/shipping-policy"
                className="hover:text-[#D9B65D] transition-colors whitespace-nowrap"
              >
                {tr('Shipping Policy')}
              </Link>
              <span className="text-white/30">|</span>
              <Link
                to="/cookie-policy"
                className="hover:text-[#D9B65D] transition-colors whitespace-nowrap"
              >
                {tr('Cookie Policy')}
              </Link>
              <span className="text-white/30">|</span>
              <button
                type="button"
                id="footer-cookie-preferences-btn"
                onClick={openPreferences}
                className="underline underline-offset-2 hover:text-[#D9B65D] transition-colors whitespace-nowrap cursor-pointer"
              >
                {tr('Cookie Preferences')}
              </button>
            </div>
            <div className="text-center lg:text-left text-[#EAF3DF]/70">
              © {new Date().getFullYear()} {BUSINESS_LEGAL_NAME}. All rights reserved.
            </div>
          </div>
          <div className="inline-flex items-center justify-center lg:justify-end gap-1.5 text-xs font-medium text-[#EAF3DF]/90 shrink-0">
            <span>{t('brand.tagline')}</span>
            <Leaf className="w-3.5 h-3.5 text-[#8CCB66]" />
          </div>
        </div>
      </div>
    </footer>
  );
};
