import React from 'react';
import { Send, MessageCircle, Sprout, HeartHandshake, ShieldCheck } from 'lucide-react';
import { getWhatsAppUrl } from '../utils/whatsapp';
import aboutImage from '../assets/About Us Page  Image.png';

interface AboutSectionProps {
  onOpenEnquiry: () => void;
}

export const AboutSection: React.FC<AboutSectionProps> = ({ onOpenEnquiry }) => {
  return (
    <section id="about" className="py-20 bg-stone-50 border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Column: Story & Philosophy */}
          <div className="lg:col-span-7 space-y-6">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100/70 px-3 py-1 rounded">
              About DorReach
            </span>

            <h2 className="font-serif-display text-3xl sm:text-4xl font-bold text-stone-900 tracking-tight">
              Bridging the Agriculture Ecosystem
            </h2>

            {/* Core exact quote from Prompt */}
            <blockquote className="p-4 rounded-xl bg-stone-100 border-l-4 border-amber-500 text-stone-800 text-base sm:text-lg font-medium leading-relaxed italic">
              &ldquo;DorReach is an agribusiness-focused company working to create value across agriculture while bringing quality agricultural products closer to people.&rdquo;
            </blockquote>

            <p className="text-stone-600 text-sm sm:text-base leading-relaxed">
              We believe better knowledge, opportunities and quality products can contribute to a stronger agricultural ecosystem.
            </p>

            <div className="pt-2">
              <div className="font-serif-display text-xl sm:text-2xl font-bold text-stone-900">
                From Farm to Family.
              </div>
              <p className="text-stone-500 text-xs mt-1">
                We Reach Your Doorstep with verified authenticity, direct coordination, and professional integrity.
              </p>
            </div>

            {/* Values summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-stone-200">
              <div className="space-y-1">
                <div className="w-8 h-8 rounded-md bg-stone-200 flex items-center justify-center text-stone-800">
                  <Sprout className="w-4 h-4 text-emerald-800" />
                </div>
                <div className="font-bold text-stone-900 text-xs">Origin Integrity</div>
                <div className="text-[11px] text-stone-500">Natural, uncompromised farm produce</div>
              </div>

              <div className="space-y-1">
                <div className="w-8 h-8 rounded-md bg-stone-200 flex items-center justify-center text-stone-800">
                  <HeartHandshake className="w-4 h-4 text-emerald-800" />
                </div>
                <div className="font-bold text-stone-900 text-xs">Trust & Reliability</div>
                <div className="text-[11px] text-stone-500">Transparent batch communication</div>
              </div>

              <div className="space-y-1">
                <div className="w-8 h-8 rounded-md bg-stone-200 flex items-center justify-center text-stone-800">
                  <ShieldCheck className="w-4 h-4 text-emerald-800" />
                </div>
                <div className="font-bold text-stone-900 text-xs">Comprehensive Scope</div>
                <div className="text-[11px] text-stone-500">Retail pantry to corporate bulk & export</div>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-4">
              <button
                id="about-enquire-btn"
                onClick={onOpenEnquiry}
                className="inline-flex items-center space-x-2 px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold uppercase tracking-wider text-xs rounded transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Enquire Now</span>
              </button>

              <a
                id="about-wa-btn"
                href={getWhatsAppUrl('Hello DorReach team, I would like to learn more about your company and agribusiness activities.')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-2 px-4 py-2.5 bg-emerald-900 hover:bg-emerald-800 text-emerald-100 text-xs font-semibold rounded transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>

          </div>

          {/* Right Column: Visual Photo */}
          <div className="lg:col-span-5">
            <div className="relative rounded-2xl overflow-hidden border border-stone-300 shadow-md">
              <img
                src={aboutImage}
                alt="Agricultural fields and fresh produce harvesting"
                className="w-full aspect-[4/3] object-cover"
                loading="lazy"
              />
              <div className="p-4 bg-stone-900 text-stone-200">
                <div className="text-xs font-semibold text-amber-300 uppercase tracking-wider">DorReach Purpose</div>
                <div className="text-xs text-stone-300 mt-1">
                  Empowering households and businesses with pure, authentic agricultural products without unnecessary intermediaries.
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};
