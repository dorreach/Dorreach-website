import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Check, Leaf, Droplets, Sun, Sparkles, Send, MessageCircle, FileText, CheckCircle2, ShieldAlert } from 'lucide-react';
import { SmartFormParams } from '../types';
import { getWhatsAppUrl } from '../utils/whatsapp';

interface QualityPageProps {
  onOpenEnquiry: (params?: SmartFormParams) => void;
}

export const QualityPage: React.FC<QualityPageProps> = ({ onOpenEnquiry }) => {
  const factualPractices = [
    {
      title: 'Responsible Farm Origin',
      description: 'We source seasonal crops directly from genuine regional agricultural zones, prioritizing clean harvesting and optimal crop maturity.',
      icon: Leaf,
      badge: 'Direct Origin',
    },
    {
      title: 'Optimal Moisture Control',
      description: 'Proper drying and moisture measurement before packing to prevent spoilage, microbial growth, and preserve natural essential oils.',
      icon: Sun,
      badge: 'Moisture Tested',
    },
    {
      title: 'Zero Chemical Adulteration',
      description: 'Our products are free from artificial dyes, chemical bleach, mineral oil polish, synthetic aromas, and synthetic bulk fillers.',
      icon: Sparkles,
      badge: 'Uncompromised',
    },
    {
      title: 'Hygienic Sealed Handling',
      description: 'Packed under clean, regulated conditions using food-grade moisture-barrier packaging to preserve shelf life and natural aroma.',
      icon: Droplets,
      badge: 'Food-Grade',
    },
  ];

  const standardsList = [
    {
      title: 'Physical Purity & Cleaning',
      detail: 'Mechanical de-stoning, aspiration, and optical sorting to remove foreign matter, dust, and immature grains.',
    },
    {
      title: 'Moisture & Oil Content Benchmarks',
      detail: 'Strict humidity and moisture caps (e.g. <10% for whole spices, <6% for oilseeds) to maintain volatile oil integrity.',
    },
    {
      title: 'Unrefined Processing Methods',
      detail: 'Traditional wooden/cold-press extraction for edible oils and traditional Bilona churning for desi cow ghee without heat damage.',
    },
    {
      title: 'Batch Traceability & Retention',
      detail: 'Every dispatched lot is logged with internal batch references for quality verification and customer record-keeping.',
    },
  ];

  return (
    <div className="pt-24 pb-20 bg-stone-50 min-h-screen">
      {/* Page Header */}
      <div className="bg-stone-900 text-white py-14 border-b border-stone-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-amber-300 bg-stone-800 px-3 py-1 rounded">
              <span>Authenticity & Standards</span>
            </div>
            <h1 className="font-serif-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
              Quality Matters
            </h1>
            <p className="text-stone-300 text-base sm:text-lg leading-relaxed">
              Our focus is on quality, responsible practices and products that our customers can trust. Factual, verifiable, and free from misleading marketing claims.
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
        
        {/* Core Philosophy */}
        <div className="max-w-3xl">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100/80 px-3 py-1 rounded">
            Our Quality Manifesto
          </span>
          <h2 className="font-serif-display text-3xl sm:text-4xl font-bold text-stone-900 mt-3 tracking-tight">
            Factual Standards, Real Integrity
          </h2>
          <p className="text-stone-700 font-medium mt-4 text-base sm:text-lg leading-relaxed">
            In an industry often crowded with vague buzzwords, DorReach adheres strictly to factual, verifiable practices. We respect our customers too much to manufacture misleading labels or artificial claims.
          </p>
          <p className="text-stone-600 text-sm mt-2 leading-relaxed">
            Quality in agriculture is not an afterthought added in a packaging facility—it begins in the field with proper harvesting, clean threshing, controlled drying, and respectful handling throughout storage and logistics.
          </p>
        </div>

        {/* 4 Core Practices Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {factualPractices.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                id={`quality-card-${idx}`}
                className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm flex flex-col justify-between group hover:shadow-md transition-all"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100/60 px-2 py-0.5 rounded">
                      {item.badge}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-stone-900 mb-2">
                    {item.title}
                  </h3>
                  <p className="text-stone-600 text-xs leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="mt-6 pt-3 border-t border-stone-100 flex items-center space-x-1.5 text-xs text-emerald-800 font-semibold">
                  <Check className="w-4 h-4" />
                  <span>DorReach Standard</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Detailed Benchmark List */}
        <div className="bg-white rounded-2xl p-8 sm:p-10 border border-stone-200 shadow-sm space-y-6">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100/80 px-3 py-1 rounded">
              Verification Framework
            </span>
            <h3 className="font-serif-display text-2xl sm:text-3xl font-bold text-stone-900 mt-2">
              Every Consignment Verified
            </h3>
            <p className="text-stone-600 text-xs sm:text-sm mt-1">
              Whether supplying 500g pantry packs or multiple metric tons for manufacturing, we uphold uniform standards of inspection.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            {standardsList.map((std, i) => (
              <div key={i} className="flex items-start space-x-3.5 p-4 rounded-xl bg-stone-50 border border-stone-100">
                <div className="w-8 h-8 rounded-lg bg-emerald-100/70 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-stone-900">{std.title}</div>
                  <div className="text-xs text-stone-600 mt-1 leading-relaxed">{std.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Technical Spec Sheet & Lab Report Request Box */}
        <div className="bg-stone-900 text-white rounded-2xl p-8 border border-stone-800 flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-amber-300 font-bold text-xs uppercase tracking-wider">
              <FileText className="w-4 h-4" />
              <span>For Institutional Buyers & Export Partners</span>
            </div>
            <h3 className="font-serif-display text-2xl sm:text-3xl font-bold text-white">
              Need Batch Specifications & Sample Analysis?
            </h3>
            <p className="text-stone-300 text-xs sm:text-sm max-w-2xl leading-relaxed">
              We provide formal Certificate of Analysis (COA), moisture titration readings, mesh size breakdowns, and physical purity reports upon request for commercial buyers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              id="quality-page-enquire-btn"
              onClick={() => onOpenEnquiry({ enquiryType: 'Bulk Supply', source: 'Quality Page - Specs Request' })}
              className="px-5 py-3 bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-bold uppercase tracking-wider rounded-md transition-colors shadow-sm"
            >
              Request Specs & Samples
            </button>
            <a
              href={getWhatsAppUrl('Hello DorReach, I would like to request product quality specifications and batch certificates.')}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-3 bg-emerald-900 hover:bg-emerald-800 text-emerald-200 text-xs font-semibold rounded-md border border-emerald-700 transition-colors"
            >
              Chat on WhatsApp
            </a>
          </div>
        </div>

      </div>
    </div>
  );
};
