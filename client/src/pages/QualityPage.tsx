import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  SearchCheck,
  Droplets,
  Scale,
  SlidersHorizontal,
  PackageCheck,
  Warehouse,
  Camera,
  ArrowRight,
  Check,
} from 'lucide-react';
import { QUALITY_PROMISE_PILLARS } from '../data/siteContent';
import qualityInspectionImg from '../assets/generated/quality-inspection.jpg';
import produceLotBagsImg from '../assets/generated/produce-lot-bags.jpg';
import { useTranslatedList } from '../i18n';

const ICONS = [
  ShieldCheck,
  SearchCheck,
  Droplets,
  Scale,
  SlidersHorizontal,
  PackageCheck,
  Warehouse,
  Camera,
];

export const QualityPage: React.FC = () => {
  const tr = useTranslatedList([
    'Honest & Verifiable Practices',
    'Quality You Can Trust',
    'Quality starts in clean cultivation, accurate drying, honest grading, and hygienic packaging — without unsupported seals, artificial colourants, or inflated claims.',
    'Eight Pillars of Our Quality Promise',
    'Practical checks applied across farm produce verification and DorReach retail pantry batches.',
    ...QUALITY_PROMISE_PILLARS.flatMap((p) => [p.title, p.summary, p.details]),
    'Practical Inspection Standard',
    'Transparent Evidence Over Empty Claims',
    'Inspect Sample Photos & Lot Details Before You Order',
    'Instead of relying on generic marketing seals, DorReach emphasizes factual visual documentation: clear moisture numbers, broken percentages, bag weights, and real lot photos in our Live Catalog.',
    'Browse Verified Sample Lots',
    'Request Sample Video',
  ]);
  return (
    <div className="bg-[#FAF8EF] min-h-screen pb-20">
      {/* Page Hero */}
      <section className="bg-gradient-to-br from-[#EAF3DF] via-[#F4F8EC] to-[#FAF8EF] border-b border-[#123F27]/10 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#4D8B38]/25 text-[#123F27] text-xs font-bold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5 text-[#4D8B38]" />
              <span>{tr('Honest & Verifiable Practices')}</span>
            </span>
            <h1 className="font-serif-display text-3xl sm:text-5xl font-bold text-[#123F27] leading-tight">
              {tr('Quality You Can Trust')}
            </h1>
            <p className="text-sm sm:text-base text-[#687269] leading-relaxed max-w-2xl">
              {tr('Quality starts in clean cultivation, accurate drying, honest grading, and hygienic packaging — without unsupported seals, artificial colourants, or inflated claims.')}
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="rounded-3xl overflow-hidden border border-[#123F27]/15 shadow-md aspect-[4/3]">
              <img
                src={qualityInspectionImg}
                alt="Visual grain and moisture inspection using scoop and meter"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 8-Stage Quality Promise Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-14">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="section-heading-rule font-serif-display text-3xl sm:text-4xl font-bold text-[#123F27]">
            <span>{tr('Eight Pillars of Our Quality Promise')}</span>
          </h2>
          <p className="text-xs sm:text-sm text-[#687269]">
            {tr('Practical checks applied across farm produce verification and DorReach retail pantry batches.')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {QUALITY_PROMISE_PILLARS.map((pillar, idx) => {
            const Icon = ICONS[idx % ICONS.length];
            return (
              <article
                key={pillar.title}
                className="bg-white rounded-3xl p-6 border border-[#123F27]/12 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="w-11 h-11 rounded-2xl bg-[#EAF3DF] text-[#4D8B38] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#FAF8EF] text-[#123F27] border border-[#123F27]/10">
                      {pillar.step}
                    </span>
                  </div>
                  <h3 className="font-serif-display text-xl font-bold text-[#123F27]">
                    {tr(pillar.title)}
                  </h3>
                  <p className="text-xs font-semibold text-[#202820] leading-relaxed">
                    {tr(pillar.summary)}
                  </p>
                  <p className="text-xs text-[#687269] leading-relaxed">
                    {tr(pillar.details)}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#123F27]/8 flex items-center gap-1.5 text-[11px] font-bold text-[#4D8B38]">
                  <Check className="w-3.5 h-3.5" />
                  <span>{tr('Practical Inspection Standard')}</span>
                </div>
              </article>
            );
          })}
        </div>

        {/* Visual Warehouse & Sample Verification Callout */}
        <section className="bg-white rounded-3xl border border-[#123F27]/12 overflow-hidden shadow-xs grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5 h-64 lg:h-full">
            <img
              src={produceLotBagsImg}
              alt="Cleanly stacked agricultural bags with sample inspection tray"
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
          <div className="lg:col-span-7 p-8 sm:p-10 space-y-4">
            <span className="inline-block px-3 py-1 rounded-full bg-[#EAF3DF] text-[#123F27] text-xs font-bold uppercase tracking-wider">
              {tr('Transparent Evidence Over Empty Claims')}
            </span>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
              {tr('Inspect Sample Photos & Lot Details Before You Order')}
            </h2>
            <p className="text-xs sm:text-sm text-[#687269] leading-relaxed">
              {tr('Instead of relying on generic marketing seals, DorReach emphasizes factual visual documentation: clear moisture numbers, broken percentages, bag weights, and real lot photos in our Live Catalog.')}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/services/live-catalog"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#123F27] hover:bg-[#0B301D] text-white text-xs font-bold transition-colors"
              >
                <span>{tr('Browse Verified Sample Lots')}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/services/buyer-inquiry"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#EAF3DF] hover:bg-[#4D8B38] hover:text-white text-[#123F27] text-xs font-bold transition-colors"
              >
                <span>{tr('Request Sample Video')}</span>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
