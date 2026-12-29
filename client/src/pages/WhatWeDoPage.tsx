import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingBasket, Warehouse, Sprout } from 'lucide-react';
import { HOME_SERVICES } from '../data/siteContent';
import { useTranslatedList } from '../i18n';

export const WhatWeDoPage: React.FC = () => {
  const tr = useTranslatedList([
    'DorReach Services Overview',
    'Our Agricultural Services',
    'Empowering Farmers. Supporting Businesses. Explore our Live Catalog, List Your Produce, or submit a Buyer Inquiry.',
    ...HOME_SERVICES.flatMap((s) => [s.title, s.description, s.ctaLabel]),
  ]);

  return (
    <div className="bg-[#FAF8EF] min-h-screen pb-20">
      <section className="bg-gradient-to-br from-[#EAF3DF] via-[#F4F8EC] to-[#FAF8EF] border-b border-[#123F27]/10 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <span className="inline-block px-3 py-1 rounded-full bg-white border border-[#4D8B38]/25 text-[#123F27] text-xs font-bold uppercase tracking-wider">
            {tr('DorReach Services Overview')}
          </span>
          <h1 className="font-serif-display text-3xl sm:text-5xl font-bold text-[#123F27]">
            {tr('Our Agricultural Services')}
          </h1>
          <p className="text-sm sm:text-base text-[#687269] max-w-2xl">
            {tr('Empowering Farmers. Supporting Businesses. Explore our Live Catalog, List Your Produce, or submit a Buyer Inquiry.')}
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-6">
        {HOME_SERVICES.map((service) => {
          const Icon =
            service.iconName === 'basket'
              ? ShoppingBasket
              : service.iconName === 'warehouse'
                ? Warehouse
                : Sprout;

          return (
            <div
              key={service.id}
              className="bg-white rounded-3xl overflow-hidden border border-[#123F27]/12 shadow-xs flex flex-col justify-between"
            >
              <div className="relative h-52">
                <img
                  src={service.image}
                  alt={service.title}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-4 left-4 w-10 h-10 rounded-full bg-white text-[#4D8B38] flex items-center justify-center shadow-sm">
                  <Icon className="w-5 h-5" />
                </span>
              </div>
              <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <h2 className="font-serif-display text-2xl font-bold text-[#123F27]">
                    {tr(service.title)}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#687269] leading-relaxed">
                    {tr(service.description)}
                  </p>
                </div>
                <Link
                  to={service.to}
                  className="inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full bg-[#123F27] hover:bg-[#0B301D] text-white text-xs font-bold transition-colors"
                >
                  <span>{tr(service.ctaLabel)}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
