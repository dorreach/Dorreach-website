import React from 'react';
import { ArrowRight, Send, MessageCircle, ShieldCheck, Truck, Sprout } from 'lucide-react';
import { getWhatsAppUrl } from '../utils/whatsapp';
import heroBackground from '../assets/Hero backgorund image.png';

interface HeroProps {
  onExploreProducts: () => void;
  onOpenEnquiry: (params?: { source?: string }) => void;
}

export const Hero: React.FC<HeroProps> = ({ onExploreProducts, onOpenEnquiry }) => {
  return (
    <section
      id="hero-section"
      className="relative pt-28 pb-16 md:pt-36 md:pb-24 text-white overflow-hidden border-b border-stone-800 bg-cover bg-center"
      style={{ backgroundImage: `url(${heroBackground})` }}
    >
      <div className="absolute inset-0 bg-stone-950/45 pointer-events-none"></div>
      <div className="absolute inset-0 bg-gradient-to-r from-stone-950/70 via-stone-950/35 to-transparent pointer-events-none"></div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center min-h-[480px]">
          
          {/* Main Hero Content */}
          <div className="lg:col-span-7 space-y-8">
            
            {/* Tagline Badge */}
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-stone-800/90 border border-stone-700/80 text-amber-300 text-xs sm:text-sm font-medium tracking-wide">
              <Sprout className="w-4 h-4 text-emerald-400" />
              <span>Agribusiness & Agricultural Products</span>
            </div>

            {/* Main Headings */}
            <div className="space-y-3">
              <h1 className="font-serif-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-tight">
                From Farm <span className="text-amber-300 italic font-normal">to</span> Family
              </h1>
              <p className="text-2xl sm:text-3xl text-stone-300 font-light tracking-wide">
                We Reach Your Doorstep
              </p>
            </div>

            {/* Short Description */}
            <p className="text-base sm:text-lg text-stone-300 max-w-2xl leading-relaxed font-normal">
              Connecting agriculture, businesses and families through quality products and better opportunities.
            </p>

            {/* Three Primary CTA Buttons */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                id="hero-explore-products-btn"
                onClick={onExploreProducts}
                className="inline-flex items-center justify-center space-x-2 px-6 py-3.5 rounded-md bg-stone-100 hover:bg-white text-stone-900 font-semibold text-sm transition-all shadow-md hover:shadow-lg active:scale-[0.98]"
              >
                <span>Explore Products</span>
                <ArrowRight className="w-4 h-4 text-emerald-800" />
              </button>

              <button
                id="hero-enquire-now-btn"
                onClick={() => onOpenEnquiry({ source: 'Hero Enquire Now' })}
                className="inline-flex items-center justify-center space-x-2 px-6 py-3.5 rounded-md bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold uppercase tracking-wider text-xs transition-all shadow-md active:scale-[0.98]"
              >
                <Send className="w-4 h-4 text-stone-950" />
                <span>Enquire Now</span>
              </button>

              <a
                id="hero-whatsapp-btn"
                href={getWhatsAppUrl('Hello DorReach, I am reaching out from your website homepage. I would like to know more about your agricultural products and supply services.')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center space-x-2 px-5 py-3.5 rounded-md bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-800/80 font-medium text-sm transition-all active:scale-[0.98]"
              >
                <MessageCircle className="w-4 h-4 text-emerald-400" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>

            {/* Trust Markers */}
            <div className="pt-6 border-t border-stone-800/80 grid grid-cols-3 gap-4 text-left">
              <div className="space-y-1">
                <div className="text-amber-300 font-semibold text-xs uppercase tracking-wider">Direct Origin</div>
                <div className="text-stone-400 text-xs">Authentic farm produce</div>
              </div>
              <div className="space-y-1">
                <div className="text-amber-300 font-semibold text-xs uppercase tracking-wider">Flexible Supply</div>
                <div className="text-stone-400 text-xs">Retail & bulk company orders</div>
              </div>
              <div className="space-y-1">
                <div className="text-amber-300 font-semibold text-xs uppercase tracking-wider">Trade & Consult</div>
                <div className="text-stone-400 text-xs">Export guidance & expertise</div>
              </div>
            </div>

          </div>

        </div>
      </div>
    </section>
  );
};
