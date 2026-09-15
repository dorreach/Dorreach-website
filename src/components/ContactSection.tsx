import React from 'react';
import { MessageCircle, Send, Phone, Mail, MapPin, Clock, ShieldAlert } from 'lucide-react';
import { getWhatsAppUrl, DORREACH_DISPLAY_PHONE, DORREACH_EMAIL, DORREACH_ADDRESS } from '../utils/whatsapp';

interface ContactSectionProps {
  onOpenEnquiry: () => void;
}

export const ContactSection: React.FC<ContactSectionProps> = ({ onOpenEnquiry }) => {
  return (
    <section id="contact" className="py-20 bg-stone-50 border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="max-w-3xl mb-14">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100 px-3 py-1 rounded">
            Get in Touch
          </span>
          <h2 className="font-serif-display text-3xl sm:text-4xl font-bold text-stone-900 mt-3 tracking-tight">
            Contact DorReach
          </h2>
          <p className="text-stone-600 mt-2 text-base">
            Have questions regarding farm produce, corporate bulk requirements, or export consultancy? Reach out directly.
          </p>
        </div>

        {/* Contact Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Card 1: WhatsApp Priority Desk */}
          <div className="bg-white rounded-xl p-6 border border-stone-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center mb-4">
                <MessageCircle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-stone-900 mb-1">WhatsApp Business</h3>
              <p className="text-xs text-stone-500 mb-4">
                Fastest channel for immediate availability, pricing verification, and delivery coordination.
              </p>
              <div className="text-sm font-semibold text-emerald-900 mb-2">
                {DORREACH_DISPLAY_PHONE}
              </div>
              <div className="text-[11px] text-stone-400 flex items-center space-x-1">
                <Clock className="w-3.5 h-3.5 text-stone-400" />
                <span>Mon – Sat: 9:00 AM – 7:00 PM IST</span>
              </div>
            </div>

            <div className="pt-6">
              <a
                id="contact-whatsapp-direct-btn"
                href={getWhatsAppUrl('Hello DorReach, I am reaching out from your contact page to enquire about agricultural supply.')}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center space-x-2 py-2.5 bg-emerald-900 hover:bg-emerald-800 text-white rounded-md text-xs font-bold uppercase tracking-wider transition-colors shadow-xs"
              >
                <MessageCircle className="w-4 h-4 text-emerald-400" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Card 2: Universal Enquiry Submission */}
          <div className="bg-white rounded-xl p-6 border border-stone-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-lg bg-amber-50 text-amber-800 flex items-center justify-center mb-4">
                <Send className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-stone-900 mb-1">Send Written Enquiry</h3>
              <p className="text-xs text-stone-500 mb-4">
                Submit detailed specifications, bulk volume inquiries, or export consultation briefs.
              </p>
              <div className="text-xs text-stone-600 space-y-1">
                <div>• Automatic Google Sheet logging</div>
                <div>• Verified batch response within 24h</div>
                <div>• No payment obligations on enquiry</div>
              </div>
            </div>

            <div className="pt-6">
              <button
                id="contact-open-enquiry-btn"
                onClick={onOpenEnquiry}
                className="w-full inline-flex items-center justify-center space-x-2 py-2.5 bg-amber-400 hover:bg-amber-300 text-stone-950 rounded-md text-xs font-bold uppercase tracking-wider transition-colors shadow-xs"
              >
                <Send className="w-4 h-4" />
                <span>Enquire Now</span>
              </button>
            </div>
          </div>

          {/* Card 3: Business & Trade Desk */}
          <div className="bg-white rounded-xl p-6 border border-stone-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-lg bg-stone-100 text-stone-800 flex items-center justify-center mb-4">
                <Mail className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-stone-900 mb-1">Direct Correspondence</h3>
              <p className="text-xs text-stone-500 mb-4">
                For corporate procurement documentation, supplier NDAs, and trade inquiries.
              </p>
              <div className="space-y-2 text-xs text-stone-700">
                <div className="flex items-center space-x-2">
                  <Mail className="w-4 h-4 text-stone-400 shrink-0" />
                  <span className="font-medium">{DORREACH_EMAIL}</span>
                </div>
                <div className="flex items-start space-x-2">
                  <MapPin className="w-4 h-4 text-stone-400 shrink-0 mt-0.5" />
                  <span>{DORREACH_ADDRESS}</span>
                </div>
              </div>
            </div>

            <div className="pt-6">
              <a
                id="contact-email-btn"
                href={`mailto:${DORREACH_EMAIL}`}
                className="w-full inline-flex items-center justify-center space-x-2 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-md text-xs font-semibold transition-colors"
              >
                <Mail className="w-4 h-4 text-stone-600" />
                <span>Send Official Email</span>
              </a>
            </div>
          </div>

        </div>

        {/* Confidentiality Reminder */}
        <div className="mt-10 p-4 rounded-xl bg-stone-100 border border-stone-200 text-xs text-stone-500 text-center max-w-2xl mx-auto">
          <p>
            DorReach operates with strict commercial confidentiality regarding client agreements, trade margins, and internal operations.
          </p>
        </div>

      </div>
    </section>
  );
};
