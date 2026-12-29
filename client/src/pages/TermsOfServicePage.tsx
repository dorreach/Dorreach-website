import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { DORREACH_DISPLAY_PHONE, DORREACH_EMAIL, DORREACH_ADDRESS } from '../utils/whatsapp';
import { useTranslatedList, useTranslation } from '../i18n';

export const TermsOfServicePage: React.FC = () => {
  const { t } = useTranslation();
  const tr = useTranslatedList([
    'Back to Home',
    '1. Direct Agricultural Facilitation & Own Products',
    "DorReach clearly distinguishes between direct farmer/FPO bulk produce facilitation (Live Catalog, List Your Produce, Buyer Inquiry) and DorReach's own retail food collection (Honey, Ghee, Red Chilli, Natural Oils, Turmeric, Spices).",
    '2. No Commission Agents Policy',
    'Supplier onboarding is dedicated strictly to farmers, FPOs/FPCs, village aggregators, primary mills, sortex units, regional wholesalers holding direct origin stock, contract farming collectives, and women SHGs. Mandi commission agents are not accepted.',
    '3. Official Correspondence',
    'Email:',
    'Phone:',
    'Address:',
  ]);
  return (
    <div className="bg-[#FAF8EF] min-h-screen pb-20">
      <div className="bg-gradient-to-br from-[#EAF3DF] via-[#F4F8EC] to-[#FAF8EF] border-b border-[#123F27]/10 py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123F27] hover:text-[#4D8B38]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{tr('Back to Home')}</span>
          </Link>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#123F27]">
            {t('pages.termsTitle')}
          </h1>
          <p className="text-xs sm:text-sm text-[#687269]">
            DorReach • {t('brand.tagline')}
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#123F27]/12 shadow-2xs space-y-6 text-sm text-[#202820] leading-relaxed">
          <div className="p-4 rounded-2xl bg-[#EAF3DF]/70 border border-[#4D8B38]/25 flex items-start gap-3 text-xs sm:text-sm text-[#123F27]">
            <ShieldCheck className="w-5 h-5 text-[#4D8B38] shrink-0 mt-0.5" />
            <div>
              <strong>{tr('1. Direct Agricultural Facilitation & Own Products')}</strong>
            </div>
          </div>

          <section className="space-y-2">
            <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
              {tr('1. Direct Agricultural Facilitation & Own Products')}
            </h2>
            <p className="text-[#687269]">
              {tr("DorReach clearly distinguishes between direct farmer/FPO bulk produce facilitation (Live Catalog, List Your Produce, Buyer Inquiry) and DorReach's own retail food collection (Honey, Ghee, Red Chilli, Natural Oils, Turmeric, Spices).")}
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
              {tr('2. No Commission Agents Policy')}
            </h2>
            <p className="text-[#687269]">
              {tr('Supplier onboarding is dedicated strictly to farmers, FPOs/FPCs, village aggregators, primary mills, sortex units, regional wholesalers holding direct origin stock, contract farming collectives, and women SHGs. Mandi commission agents are not accepted.')}
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
              {tr('3. Official Correspondence')}
            </h2>
            <div className="p-4 rounded-2xl bg-[#FAF8EF] border border-[#123F27]/12 text-xs text-[#202820] space-y-1">
              <div>
                <strong>{tr('Email:')}</strong> {DORREACH_EMAIL}
              </div>
              <div>
                <strong>{tr('Phone:')}</strong> {DORREACH_DISPLAY_PHONE}
              </div>
              <div>
                <strong>{tr('Address:')}</strong> {DORREACH_ADDRESS}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
