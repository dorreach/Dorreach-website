import React from 'react';
import { Globe2, Briefcase, Building2, PackageCheck, ArrowRight, Send, MessageCircle } from 'lucide-react';
import { EnquiryType } from '../types';
import { getServiceWhatsAppUrl } from '../utils/whatsapp';

interface WhatWeDoProps {
  onOpenEnquiry: (params: { enquiryType?: EnquiryType; source: string; product?: string }) => void;
  onExploreProducts: () => void;
}

export const WhatWeDo: React.FC<WhatWeDoProps> = ({ onOpenEnquiry, onExploreProducts }) => {
  const pillars = [
    {
      id: 'export-trade',
      title: 'Export & Trade',
      description: 'Exploring agricultural trade and export opportunities.',
      details: 'Assisting international and cross-border buyers with premium Indian spices, oilseeds, and agro-commodities with dependable quality grading and seamless shipping coordination.',
      icon: Globe2,
      ctaLabel: 'Enquire Now',
      action: () => onOpenEnquiry({ enquiryType: 'Export / Trade', source: 'What We Do - Export & Trade' }),
      whatsappService: 'Export & Trade',
      badge: 'Global Markets'
    },
    {
      id: 'agribusiness-consultancy',
      title: 'Agribusiness Consultancy',
      description: 'Professional guidance across different aspects of agribusiness.',
      details: 'Strategic advisory for agricultural value chain development, product positioning, supply viability, and post-harvest market readiness.',
      icon: Briefcase,
      ctaLabel: 'Enquire Now',
      action: () => onOpenEnquiry({ enquiryType: 'Agribusiness Consultancy', source: 'What We Do - Agribusiness Consultancy' }),
      whatsappService: 'Agribusiness Consultancy',
      badge: 'Advisory'
    },
    {
      id: 'supply-to-companies',
      title: 'Supply to Companies',
      description: 'Agricultural products and supply solutions for business requirements.',
      details: 'Tailored institutional supply for food processors, manufacturers, hospitality chains, and retail brands requiring consistent bulk produce and reliable schedules.',
      icon: Building2,
      ctaLabel: 'Enquire Now',
      action: () => onOpenEnquiry({ enquiryType: 'Bulk Supply', source: 'What We Do - Supply to Companies' }),
      whatsappService: 'Supply to Companies (B2B)',
      badge: 'Institutional & Bulk'
    },
    {
      id: 'agricultural-products',
      title: 'Agricultural Products',
      description: 'Quality agricultural products brought closer to families and businesses.',
      details: 'Handpicked farm-sourced spices, cold-pressed oils, pure desi ghee, natural honey, and commodities packed with care and uncompromised purity.',
      icon: PackageCheck,
      ctaLabel: 'Explore Products',
      action: onExploreProducts,
      whatsappService: 'Agricultural Products',
      badge: 'Farm to Family'
    }
  ];

  return (
    <section id="what-we-do" className="py-20 bg-stone-100/70 border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mb-14">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100/70 px-3 py-1 rounded">
            Our Core Pillars
          </span>
          <h2 className="font-serif-display text-3xl sm:text-4xl font-bold text-stone-900 mt-3 tracking-tight">
            What We Do
          </h2>
          <p className="text-stone-600 mt-3 text-base leading-relaxed">
            DorReach operates across vital segments of the agricultural ecosystem, bridging the gap between farm origins, enterprise demand, and household tables.
          </p>
        </div>

        {/* 4 Pillars Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            const isExplore = pillar.ctaLabel === 'Explore Products';

            return (
              <div
                key={pillar.id}
                id={`pillar-card-${pillar.id}`}
                className="bg-white rounded-xl p-6 border border-stone-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group"
              >
                <div>
                  {/* Icon & Badge */}
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-12 h-12 rounded-lg bg-stone-100 group-hover:bg-amber-50 group-hover:text-amber-800 text-stone-800 flex items-center justify-center transition-colors">
                      <Icon className="w-6 h-6 text-emerald-800" />
                    </div>
                    <span className="text-[11px] font-semibold text-stone-500 bg-stone-100 px-2 py-0.5 rounded">
                      {pillar.badge}
                    </span>
                  </div>

                  {/* Title & Description */}
                  <h3 className="text-xl font-bold text-stone-900 mb-2 group-hover:text-emerald-900 transition-colors">
                    {pillar.title}
                  </h3>
                  <p className="text-stone-700 font-medium text-sm mb-3">
                    {pillar.description}
                  </p>
                  <p className="text-stone-500 text-xs leading-relaxed mb-6">
                    {pillar.details}
                  </p>
                </div>

                {/* Card Actions */}
                <div className="pt-4 border-t border-stone-100 space-y-2">
                  <button
                    id={`pillar-cta-${pillar.id}`}
                    onClick={pillar.action}
                    className={`w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-md text-xs font-bold uppercase tracking-wider transition-all ${
                      isExplore
                        ? 'bg-stone-900 hover:bg-stone-800 text-white shadow-sm'
                        : 'bg-amber-400 hover:bg-amber-300 text-stone-950 shadow-sm'
                    }`}
                  >
                    {isExplore ? (
                      <>
                        <span>{pillar.ctaLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>{pillar.ctaLabel}</span>
                      </>
                    )}
                  </button>

                  <a
                    id={`pillar-wa-${pillar.id}`}
                    href={getServiceWhatsAppUrl(pillar.whatsappService)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center space-x-1.5 py-1.5 text-xs text-stone-600 hover:text-emerald-800 font-medium transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span>WhatsApp Inquiry</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
