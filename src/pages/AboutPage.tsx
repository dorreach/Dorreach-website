import React from 'react';
import { Link } from 'react-router-dom';
import { Send, MessageCircle, Sprout, HeartHandshake, ShieldCheck, Target, Eye, Compass, ArrowRight } from 'lucide-react';
import { SmartFormParams } from '../types';
import { getWhatsAppUrl, DORREACH_DISPLAY_PHONE, DORREACH_EMAIL } from '../utils/whatsapp';
import aboutImage from '../assets/About Us Page  Image.png';

interface AboutPageProps {
  onOpenEnquiry: (params?: SmartFormParams) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onOpenEnquiry }) => {
  return (
    <div className="pt-24 pb-20 bg-stone-50 min-h-screen">
      {/* Page Header */}
      <div className="bg-stone-900 text-white py-14 border-b border-stone-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-amber-300 bg-stone-800 px-3 py-1 rounded">
              <span>Our Story & Mission</span>
            </div>
            <h1 className="font-serif-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
              About DorReach
            </h1>
            <p className="text-stone-300 text-base sm:text-lg leading-relaxed">
              From Farm to Family. We Reach Your Doorstep. Creating real value across the agricultural value chain.
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
        
        {/* Intro Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100/80 px-3 py-1 rounded">
              Who We Are
            </span>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-bold text-stone-900 tracking-tight">
              Bridging the Agriculture Ecosystem
            </h2>

            <blockquote className="p-5 rounded-xl bg-stone-100 border-l-4 border-amber-500 text-stone-800 text-base sm:text-lg font-medium leading-relaxed italic">
              &ldquo;DorReach is an agribusiness-focused company working to create value across agriculture while bringing quality agricultural products closer to people.&rdquo;
            </blockquote>

            <p className="text-stone-700 text-sm sm:text-base leading-relaxed">
              We believe better knowledge, opportunities and quality products can contribute to a stronger agricultural ecosystem. Too often, distance, fragmentation, and speculative trading distort quality and fairness. DorReach operates with direct coordination, factual communication, and strict authenticity.
            </p>

            <div className="pt-2">
              <div className="font-serif-display text-xl sm:text-2xl font-bold text-stone-900">
                From Farm to Family
              </div>
              <p className="text-stone-600 text-sm mt-1 leading-relaxed">
                Whether supplying cold-pressed edible oils for household cooking, coordinating spices for hospitality chains, or advising agribusinesses on post-harvest infrastructure, our purpose remains grounded in tangible impact.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-4">
              <button
                id="about-page-enquire-btn"
                onClick={() => onOpenEnquiry({ source: 'About Page - Main CTA' })}
                className="inline-flex items-center space-x-2 px-6 py-3 bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold uppercase tracking-wider text-xs rounded-md transition-colors shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Enquire Now</span>
              </button>

              <Link
                to="/products"
                className="inline-flex items-center space-x-2 px-5 py-3 bg-stone-900 hover:bg-stone-800 text-white font-semibold text-xs uppercase tracking-wider rounded-md transition-colors"
              >
                <span>View Catalogue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden border border-stone-300 shadow-md bg-white">
              <img
                src={aboutImage}
                alt="Agricultural fields and fresh produce harvesting"
                className="w-full aspect-[4/3] object-cover"
                loading="lazy"
              />
              <div className="p-5 bg-stone-900 text-stone-200">
                <div className="text-xs font-semibold text-amber-300 uppercase tracking-wider">
                  DorReach Core Mission
                </div>
                <div className="text-xs text-stone-300 mt-1 leading-relaxed">
                  Connecting agriculture, businesses and families through quality products and better opportunities.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Vision & Mission Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white p-8 rounded-2xl border border-stone-200 shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center">
              <Target className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-stone-900">Our Purpose</h3>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              To build a reliable bridge between primary agricultural regions and the consumers and institutions who depend upon them every day.
            </p>
          </div>

          <div className="bg-white p-8 rounded-2xl border border-stone-200 shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center">
              <Compass className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-stone-900">Our Approach</h3>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              We replace speculative middlemanship with verified batch quality, honest grading, transparent pricing, and punctual doorstep fulfillment.
            </p>
          </div>

          <div className="bg-white p-8 rounded-2xl border border-stone-200 shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-xl bg-stone-100 text-stone-800 flex items-center justify-center">
              <Eye className="w-6 h-6 text-emerald-700" />
            </div>
            <h3 className="text-xl font-bold text-stone-900">Our Vision</h3>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              To emerge as a benchmark agribusiness brand recognized for integrity, customer trust, and responsible trade across domestic and global markets.
            </p>
          </div>
        </div>

        {/* Core Values Strip */}
        <div className="bg-white rounded-2xl p-8 sm:p-10 border border-stone-200 shadow-sm space-y-6">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100/80 px-3 py-1 rounded">
              Core Principles
            </span>
            <h3 className="font-serif-display text-2xl sm:text-3xl font-bold text-stone-900 mt-2">
              What Guides Every Batch & Relationship
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-4">
            <div className="space-y-2 p-4 rounded-xl bg-stone-50 border border-stone-100">
              <div className="w-8 h-8 rounded-lg bg-stone-200 flex items-center justify-center text-stone-800">
                <Sprout className="w-4 h-4 text-emerald-800" />
              </div>
              <div className="font-bold text-stone-900 text-sm">Origin Integrity</div>
              <p className="text-xs text-stone-600 leading-relaxed">
                Respecting the natural characteristics, aroma, and nutrients of unadulterated farm produce.
              </p>
            </div>

            <div className="space-y-2 p-4 rounded-xl bg-stone-50 border border-stone-100">
              <div className="w-8 h-8 rounded-lg bg-stone-200 flex items-center justify-center text-stone-800">
                <HeartHandshake className="w-4 h-4 text-emerald-800" />
              </div>
              <div className="font-bold text-stone-900 text-sm">Customer Trust</div>
              <p className="text-xs text-stone-600 leading-relaxed">
                Communicating exact specs, pack sizes, and prices before sharing payment links.
              </p>
            </div>

            <div className="space-y-2 p-4 rounded-xl bg-stone-50 border border-stone-100">
              <div className="w-8 h-8 rounded-lg bg-stone-200 flex items-center justify-center text-stone-800">
                <ShieldCheck className="w-4 h-4 text-emerald-800" />
              </div>
              <div className="font-bold text-stone-900 text-sm">Confidential Operations</div>
              <p className="text-xs text-stone-600 leading-relaxed">
                Protecting institutional sourcing structures, agreements, and client records with complete privacy.
              </p>
            </div>

            <div className="space-y-2 p-4 rounded-xl bg-stone-50 border border-stone-100">
              <div className="w-8 h-8 rounded-lg bg-stone-200 flex items-center justify-center text-stone-800">
                <MessageCircle className="w-4 h-4 text-emerald-800" />
              </div>
              <div className="font-bold text-stone-900 text-sm">Direct Accessibility</div>
              <p className="text-xs text-stone-600 leading-relaxed">
                Dedicated WhatsApp and phone support with prompt human follow-up on every single enquiry.
              </p>
            </div>
          </div>
        </div>

        {/* Quick Contact Desk Callout */}
        <div className="bg-stone-900 text-white rounded-2xl p-8 border border-stone-800 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2">
            <h3 className="font-serif-display text-2xl font-bold text-white">
              Connect Directly with DorReach
            </h3>
            <p className="text-stone-300 text-xs sm:text-sm max-w-xl">
              Have questions about our sourcing, consultancy services, or want to discuss institutional supply?
            </p>
          </div>
          <div className="flex items-center space-x-3 shrink-0">
            <Link
              to="/contact"
              className="px-5 py-3 bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-bold uppercase tracking-wider rounded-md transition-colors"
            >
              Go to Contact Desk
            </Link>
            <a
              href={getWhatsAppUrl('Hello DorReach, I am interested in learning more about your company and agribusiness services.')}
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
