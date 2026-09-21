import React from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, Send, ShieldCheck, Mail, Phone, MapPin, ArrowUp, FileText } from 'lucide-react';
import { getWhatsAppUrl, DORREACH_DISPLAY_PHONE, DORREACH_EMAIL, DORREACH_ADDRESS, DORREACH_WHATSAPP_NUMBER } from '../utils/whatsapp';
import logo from '../assets/Logo/Logo.png';

interface FooterProps {
  onOpenEnquiry: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenEnquiry }) => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer id="main-footer" className="bg-stone-950 text-stone-300 border-t border-stone-800">
      
      {/* Top Banner / Call to Action */}
      <div className="border-b border-stone-800/80 bg-stone-900/60 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <div className="font-serif-display text-2xl sm:text-3xl font-bold text-white">
              Ready to Discuss Agricultural Supply or Trade?
            </div>
            <p className="text-stone-400 text-sm mt-1">
              Whether you need retail pantry staples, institutional supply, or export consultancy, our team is ready to assist.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              id="footer-cta-enquire"
              onClick={onOpenEnquiry}
              className="inline-flex items-center space-x-2 px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-bold uppercase tracking-wider rounded-md transition-colors shadow-sm"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Enquire Now</span>
            </button>

            <a
              id="footer-cta-whatsapp"
              href={getWhatsAppUrl('Hello DorReach, I would like to enquire about your agricultural products and services.')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-2 px-4 py-2.5 bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-800 text-xs font-semibold rounded-md transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main Footer Links & Info */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          
          {/* Brand Col */}
          <div className="lg:col-span-2 space-y-4">
            <img src={logo} alt="DorReach" className="h-20 w-auto object-contain rounded-full bg-white" />
            <div className="text-xs font-semibold text-amber-300 tracking-wider uppercase">
              From Farm to Family • We Reach Your Doorstep
            </div>
            <p className="text-xs text-stone-400 leading-relaxed max-w-sm">
              Connecting agriculture, businesses and families through quality products and better opportunities. Agribusiness consultancy, corporate supply, export & trade, and premium agricultural products.
            </p>
          </div>

          {/* Navigation Links */}
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-white">
              Pages
            </div>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/" className="text-stone-400 hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/what-we-do" className="text-stone-400 hover:text-white transition-colors">
                  What We Do
                </Link>
              </li>
              <li>
                <Link to="/products" className="text-stone-400 hover:text-white transition-colors">
                  Agricultural Products
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-stone-400 hover:text-white transition-colors">
                  About DorReach
                </Link>
              </li>
              <li>
                <Link to="/quality" className="text-stone-400 hover:text-white transition-colors">
                  Quality Standards
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-stone-400 hover:text-white transition-colors">
                  Contact Desk
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Policy Links */}
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-white">
              Legal & Policy
            </div>
            <ul className="space-y-2 text-xs">
              <li>
                <Link
                  to="/privacy-policy"
                  className="text-stone-400 hover:text-white transition-colors flex items-center space-x-1.5"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Privacy Policy</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/terms-of-service"
                  className="text-stone-400 hover:text-white transition-colors flex items-center space-x-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-amber-500" />
                  <span>Terms of Service</span>
                </Link>
              </li>
              <li className="pt-3 text-[11px] text-stone-500 leading-relaxed">
                DorReach maintains strict commercial confidentiality regarding business operations, margins, and supplier networks.
              </li>
            </ul>
          </div>

          {/* Contact Direct */}
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-white">
              Official Desk
            </div>
            <div className="space-y-2.5 text-xs text-stone-400">
              <div className="flex items-center space-x-2">
                <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <a
                  href={`tel:${DORREACH_WHATSAPP_NUMBER}`}
                  className="text-stone-300 font-semibold hover:text-emerald-400 transition-colors"
                >
                  {DORREACH_DISPLAY_PHONE}
                </a>
              </div>
              <div className="flex items-center space-x-2">
                <Mail className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                <a
                  href={`mailto:${DORREACH_EMAIL}`}
                  className="hover:text-white transition-colors"
                >
                  {DORREACH_EMAIL}
                </a>
              </div>
              <div className="flex items-start space-x-2">
                <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <a
                  href="https://maps.google.com/?q=Madhapur,Hyderabad,Telangana"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  {DORREACH_ADDRESS}
                </a>
              </div>
            </div>
          </div>

        </div>

        {/* Confidentiality & Legal Notice */}
        <div className="mt-12 pt-8 border-t border-stone-800 text-[11px] text-stone-400 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="max-w-2xl text-center sm:text-left">
            &copy; {new Date().getFullYear()} DorReach. All rights reserved. Submitting an enquiry does not confirm an order; orders are confirmed only after our team verifies availability and shares final payment details.
          </p>

          <button
            id="back-to-top-btn"
            onClick={scrollToTop}
            className="inline-flex items-center space-x-1 text-stone-400 hover:text-white transition-colors"
          >
            <span>Back to top</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>
    </footer>
  );
};
