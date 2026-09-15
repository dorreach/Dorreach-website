import React from 'react';
import { MessageCircle, Send } from 'lucide-react';
import { getWhatsAppUrl } from '../utils/whatsapp';

interface FloatingActionsProps {
  onOpenEnquiry: () => void;
}

export const FloatingActions: React.FC<FloatingActionsProps> = ({ onOpenEnquiry }) => {
  return (
    <div
      id="floating-actions-container"
      className="fixed bottom-4 right-4 z-40 flex flex-col sm:flex-row items-end sm:items-center space-y-2 sm:space-y-0 sm:space-x-2.5 print:hidden"
    >
      {/* Floating Enquire Button */}
      <button
        id="floating-enquire-btn"
        onClick={onOpenEnquiry}
        className="flex items-center space-x-2 px-4 py-3 bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold uppercase tracking-wider text-xs rounded-full shadow-lg hover:shadow-xl transition-all active:scale-95 border border-amber-300"
        title="Send an Enquiry"
      >
        <Send className="w-4 h-4 text-stone-950" />
        <span className="hidden sm:inline">Enquire Now</span>
      </button>

      {/* Floating WhatsApp Button */}
      <a
        id="floating-whatsapp-btn"
        href={getWhatsAppUrl('Hello DorReach, I am browsing your website and would like to chat with an agribusiness representative.')}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center space-x-2 px-4 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-full shadow-lg hover:shadow-xl transition-all active:scale-95 border border-emerald-400"
        title="Chat with DorReach on WhatsApp"
      >
        <MessageCircle className="w-5 h-5 text-white" />
        <span className="hidden sm:inline">Chat on WhatsApp</span>
      </a>
    </div>
  );
};
