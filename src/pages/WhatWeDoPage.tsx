import React from 'react';
import { Link } from 'react-router-dom';
import { Globe2, Briefcase, Building2, PackageCheck, Send, MessageCircle, ArrowRight, Shield, CheckCircle2, Lock } from 'lucide-react';
import { SmartFormParams, EnquiryType } from '../types';
import { getServiceWhatsAppUrl, getWhatsAppUrl } from '../utils/whatsapp';

interface WhatWeDoPageProps {
  onOpenEnquiry: (params?: SmartFormParams) => void;
}

export const WhatWeDoPage: React.FC<WhatWeDoPageProps> = ({ onOpenEnquiry }) => {
  const areas = [
    {
      id: 'export-trade',
      title: 'Export & Trade',
      subtitle: 'Exploring agricultural trade and export opportunities',
      description:
        'Connecting authentic Indian agricultural produce with international markets, specialty importers, and regional distribution partners with uncompromised quality grading.',
      icon: Globe2,
      badge: 'International Reach',
      enquiryType: 'Export / Trade' as EnquiryType,
      features: [
        'Premium single-origin spices, oilseeds, and grains grading',
        'Phytosanitary & export standard documentation support',
        'Custom packing sizes tailored to destination regulatory norms',
        'Transparent batch inspection and pre-dispatch quality verification',
      ],
      whatsappTopic: 'Export & Trade',
    },
    {
      id: 'agribusiness-consultancy',
      title: 'Agribusiness Consultancy',
      subtitle: 'Professional guidance across different aspects of agribusiness',
      description:
        'Practical advisory for growers, aggregators, and agro-enterprises seeking market readiness, post-harvest stabilization, and supply chain viability.',
      icon: Briefcase,
      badge: 'Strategic Advisory',
      enquiryType: 'Agribusiness Consultancy' as EnquiryType,
      features: [
        'Agricultural value chain assessment and gap analysis',
        'Post-harvest preservation and moisture control advisory',
        'Product positioning for retail and institutional markets',
        'Feasibility evaluation for agro-processing initiatives',
      ],
      whatsappTopic: 'Agribusiness Consultancy',
    },
    {
      id: 'supply-to-companies',
      title: 'Supply to Companies',
      subtitle: 'Agricultural products and supply solutions for business requirements',
      description:
        'Dependable institutional supply for food processing units, restaurant chains, catering enterprises, and corporate canteens needing scheduled bulk agricultural commodities.',
      icon: Building2,
      badge: 'B2B & Institutional',
      enquiryType: 'Bulk Supply' as EnquiryType,
      features: [
        'Contractual batch supply schedules (monthly or quarterly)',
        'Custom bulk sack and drum packaging',
        'Consistent moisture and purity metrics across consignments',
        'GST compliant institutional billing and logistical coordination',
      ],
      whatsappTopic: 'Supply to Companies (B2B)',
    },
    {
      id: 'agricultural-products',
      title: 'Agricultural Products',
      subtitle: 'Quality agricultural products brought closer to families and businesses',
      description:
        'Handpicked culinary essentials and farm staples sourced directly from primary agricultural zones, packed with authentic flavor and natural goodness.',
      icon: PackageCheck,
      badge: 'Farm to Family',
      enquiryType: 'Agricultural Products' as EnquiryType,
      features: [
        'Pure cold-pressed mustard, sesame, and groundnut oils',
        'Single-origin whole and ground aromatic spices',
        'Traditional Bilona cow ghee and unprocessed wild honey',
        'Cleaned, sorted grains, pulses, and nutrient-dense seeds',
      ],
      whatsappTopic: 'Agricultural Products',
      isProductLink: true,
    },
  ];

  return (
    <div className="pt-24 pb-20 bg-stone-50 min-h-screen">
      {/* Page Header */}
      <div className="bg-stone-900 text-white py-14 border-b border-stone-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-amber-300 bg-stone-800 px-3 py-1 rounded">
              <span>DorReach Focus Areas</span>
            </div>
            <h1 className="font-serif-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
              What We Do
            </h1>
            <p className="text-stone-300 text-base sm:text-lg leading-relaxed">
              DorReach bridges the gap between agricultural producers, corporate enterprise demand, and household tables through four key operational domains.
            </p>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {areas.map((area) => {
            const Icon = area.icon;
            return (
              <div
                key={area.id}
                id={`what-we-do-${area.id}`}
                className="bg-white rounded-2xl p-8 border border-stone-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-14 h-14 rounded-xl bg-stone-100 flex items-center justify-center text-emerald-800">
                      <Icon className="w-7 h-7" />
                    </div>
                    <span className="text-xs font-semibold text-emerald-900 bg-emerald-100/80 px-3 py-1 rounded-full">
                      {area.badge}
                    </span>
                  </div>

                  <h2 className="text-2xl font-bold text-stone-900 mb-2">
                    {area.title}
                  </h2>
                  <p className="text-stone-700 font-medium text-sm mb-3">
                    {area.subtitle}
                  </p>
                  <p className="text-stone-600 text-sm leading-relaxed mb-6">
                    {area.description}
                  </p>

                  <div className="space-y-2 mb-8 bg-stone-50 rounded-xl p-4 border border-stone-100">
                    <div className="text-xs font-bold uppercase tracking-wider text-stone-700 mb-2">
                      Key Highlights:
                    </div>
                    {area.features.map((feat, i) => (
                      <div key={i} className="flex items-start space-x-2 text-xs text-stone-600">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-stone-100 flex flex-col sm:flex-row gap-3">
                  <button
                    id={`btn-enquire-${area.id}`}
                    onClick={() =>
                      onOpenEnquiry({
                        enquiryType: area.enquiryType,
                        source: `What We Do Page - ${area.title}`,
                      })
                    }
                    className="flex-1 inline-flex items-center justify-center space-x-2 py-3 px-4 rounded-md text-xs font-bold uppercase tracking-wider bg-amber-400 hover:bg-amber-300 text-stone-950 transition-colors shadow-sm"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Enquire Now</span>
                  </button>

                  {area.isProductLink ? (
                    <Link
                      to="/products"
                      className="inline-flex items-center justify-center space-x-2 py-3 px-4 rounded-md text-xs font-bold uppercase tracking-wider bg-stone-900 hover:bg-stone-800 text-white transition-colors"
                    >
                      <span>View Products</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  ) : (
                    <a
                      href={getServiceWhatsAppUrl(area.whatsappTopic)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center space-x-2 py-3 px-4 rounded-md text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Confidentiality Notice Box */}
        <div className="bg-stone-900 text-stone-300 rounded-2xl p-6 sm:p-8 border border-stone-800 flex flex-col md:flex-row items-center gap-6">
          <div className="w-12 h-12 rounded-xl bg-stone-800 flex items-center justify-center text-amber-300 shrink-0">
            <Lock className="w-6 h-6" />
          </div>
          <div className="flex-1 space-y-1 text-center md:text-left">
            <div className="text-white font-bold text-base">
              Commercial Confidentiality Protocol
            </div>
            <p className="text-xs text-stone-400 leading-relaxed max-w-3xl">
              DorReach maintains strict confidentiality regarding supply network architecture, sourcing origin agreements, buyer client rosters, and financial margins. All bilateral agreements are safeguarded by mutual non-disclosure commitments.
            </p>
          </div>
          <button
            onClick={() => onOpenEnquiry({ source: 'What We Do Page - Confidentiality CTA' })}
            className="shrink-0 px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-bold uppercase tracking-wider rounded transition-colors"
          >
            Initiate Consultation
          </button>
        </div>
      </div>
    </div>
  );
};
