import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { DORREACH_DISPLAY_PHONE, DORREACH_EMAIL, DORREACH_ADDRESS } from '../utils/whatsapp';
import { useTranslatedList, useTranslation } from '../i18n';

export const PrivacyPolicyPage: React.FC = () => {
  const { t } = useTranslation();
  const tr = useTranslatedList([
    'Back to Home',
    '1. Overview & Brand Commitment',
    'DorReach respects the privacy of farmers, producer collectives, commercial buyers, and retail pantry customers. Information is handled safely for order fulfillment and transparent communication.',
    '2. Commercial Confidentiality',
    'Information shared regarding produce lots, origin locations, commercial procurement needs, and customer delivery details is handled confidentially for direct agricultural coordination.',
    '3. Contact Desk',
    'Email:',
    'Phone:',
    'Location:',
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
            {t('pages.privacyTitle')}
          </h1>
          <p className="text-xs sm:text-sm text-[#687269]">
            DorReach • {t('brand.tagline')}
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#123F27]/12 shadow-2xs space-y-6 text-sm text-[#202820] leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
              {tr('1. Overview & Brand Commitment')}
            </h2>
            <p className="text-[#687269]">
              {tr('DorReach respects the privacy of farmers, producer collectives, commercial buyers, and retail pantry customers. Information is handled safely for order fulfillment and transparent communication.')}
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
              {tr('2. Commercial Confidentiality')}
            </h2>
            <p className="text-[#687269]">
              {tr('Information shared regarding produce lots, origin locations, commercial procurement needs, and customer delivery details is handled confidentially for direct agricultural coordination.')}
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
              {tr('3. Contact Desk')}
            </h2>
            <div className="p-4 rounded-2xl bg-[#FAF8EF] border border-[#123F27]/12 text-xs text-[#202820] space-y-1">
              <div>
                <strong>{tr('Email:')}</strong> {DORREACH_EMAIL}
              </div>
              <div>
                <strong>{tr('Phone:')}</strong> {DORREACH_DISPLAY_PHONE}
              </div>
              <div>
                <strong>{tr('Location:')}</strong> {DORREACH_ADDRESS}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
