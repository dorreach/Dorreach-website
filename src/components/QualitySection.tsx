import React from 'react';
import { ShieldCheck, Check, Leaf, Droplets, Sun, Sparkles, Send, MessageCircle } from 'lucide-react';
import { getWhatsAppUrl } from '../utils/whatsapp';

interface QualitySectionProps {
  onOpenEnquiry: () => void;
}

export const QualitySection: React.FC<QualitySectionProps> = ({ onOpenEnquiry }) => {
  const factualPractices = [
    {
      title: 'Responsible Farm Origin',
      description: 'We source seasonal crops directly from genuine regional agricultural zones, prioritizing clean harvesting and crop maturity.',
      icon: Leaf,
    },
    {
      title: 'Optimal Moisture Control',
      description: 'Proper drying and moisture measurement before packing to prevent spoilage, mold development, and maintain authentic aroma.',
      icon: Sun,
    },
    {
      title: 'Zero Chemical Adulteration',
      description: 'Our products are free from artificial dyes, chemical bleach, synthetic fillers, or synthetic aroma enhancers.',
      icon: Sparkles,
    },
    {
      title: 'Hygienic Sealed Handling',
      description: 'Packed under clean, controlled conditions using food-grade moisture-barrier packaging to preserve shelf life and freshness.',
      icon: Droplets,
    },
  ];

  return (
    <section id="quality" className="py-20 bg-stone-100/60 border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="max-w-3xl mb-14">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100 px-3 py-1 rounded">
            Our Standard
          </span>
          <h2 className="font-serif-display text-3xl sm:text-4xl font-bold text-stone-900 mt-3 tracking-tight">
            Quality Matters
          </h2>
          <p className="text-stone-700 font-medium mt-3 text-base sm:text-lg">
            Our focus is on quality, responsible practices and products that our customers can trust.
          </p>
          <p className="text-stone-500 text-xs sm:text-sm mt-2">
            We adhere strictly to factual, verifiable practices. We respect our customers too much to manufacture misleading labels or artificial claims.
          </p>
        </div>

        {/* Factual Quality Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {factualPractices.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                id={`quality-practice-${idx}`}
                className="bg-white rounded-xl p-6 border border-stone-200 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-stone-900 mb-2">
                    {item.title}
                  </h3>
                  <p className="text-stone-600 text-xs leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-100 flex items-center space-x-1.5 text-[11px] text-emerald-800 font-semibold">
                  <Check className="w-3.5 h-3.5" />
                  <span>Verified Standard</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Responsible Statement Callout */}
        <div className="mt-12 bg-white rounded-xl p-6 sm:p-8 border border-stone-200 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-stone-900 font-bold text-base">
              <ShieldCheck className="w-5 h-5 text-emerald-700" />
              <span>Need Batch Inspection or Bulk Specifications?</span>
            </div>
            <p className="text-xs sm:text-sm text-stone-600 max-w-2xl">
              For corporate supply and export trade requirements, we provide detailed technical spec sheets, moisture readings, and physical grading reports upon request.
            </p>
          </div>

          <div className="flex items-center space-x-3 shrink-0">
            <button
              id="quality-enquire-btn"
              onClick={onOpenEnquiry}
              className="px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-bold uppercase tracking-wider rounded transition-colors"
            >
              Enquire for Specs
            </button>
            <a
              id="quality-wa-btn"
              href={getWhatsAppUrl('Hello DorReach, I am interested in batch quality specifications and product samples.')}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2.5 bg-emerald-950 text-emerald-300 hover:bg-emerald-900 border border-emerald-800 text-xs font-medium rounded transition-colors"
            >
              WhatsApp
            </a>
          </div>
        </div>

      </div>
    </section>
  );
};
