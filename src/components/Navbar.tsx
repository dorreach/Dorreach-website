import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { MessageCircle, Send, Menu, X, ChevronDown, ShieldCheck, FileText } from 'lucide-react';
import { getWhatsAppUrl, DORREACH_DISPLAY_PHONE } from '../utils/whatsapp';
import logo from '../assets/Logo/Logo.png';

interface NavbarProps {
  onOpenEnquiry: (params?: { product?: string; enquiryType?: any; source?: string }) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenEnquiry,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [legalDropdownOpen, setLegalDropdownOpen] = useState(false);
  const legalDropdownRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close legal dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (legalDropdownRef.current && !legalDropdownRef.current.contains(event.target as Node)) {
        setLegalDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setLegalDropdownOpen(false);
  }, [location.pathname]);

  const navLinks = [
    { path: '/', altPath: '/home', label: 'Home' },
    { path: '/what-we-do', label: 'What We Do' },
    { path: '/products', label: 'Products' },
    { path: '/about', label: 'About' },
    { path: '/quality', label: 'Quality' },
    { path: '/contact', label: 'Contact' },
  ];

  const isLinkActive = (path: string, altPath?: string) => {
    if (path === '/') {
      return location.pathname === '/' || location.pathname === '/home';
    }
    return location.pathname === path || (altPath && location.pathname === altPath);
  };

  const isLegalActive = location.pathname === '/privacy-policy' || location.pathname === '/terms-of-service';

  return (
    <header
      id="main-header"
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        isScrolled
          ? 'bg-stone-900/95 backdrop-blur-md shadow-md py-3 text-stone-100 border-b border-stone-800'
          : 'bg-stone-900 text-stone-100 py-4 border-b border-stone-800/80'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          
          {/* Logo & Tagline */}
          <Link
            to="/"
            id="brand-logo-btn"
            className="flex items-center text-left group focus:outline-none"
          >
            <img src={logo} alt="DorReach" className="h-12 sm:h-14 w-auto object-contain rounded-full bg-white" />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-1" aria-label="Main Navigation">
            {navLinks.map((link) => {
              const active = isLinkActive(link.path, link.altPath);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  id={`nav-link-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
                  className={`px-3.5 py-2 text-sm font-medium transition-colors rounded-md relative ${
                    active
                      ? 'text-amber-300 font-semibold bg-stone-800/70'
                      : 'text-stone-300 hover:text-white hover:bg-stone-800/40'
                  }`}
                >
                  {link.label}
                  {active && (
                    <span className="absolute bottom-0 left-3 right-3 h-0.5 bg-amber-400 rounded-full" />
                  )}
                </Link>
              );
            })}

            {/* Legal Dropdown in Navbar */}
            <div className="relative" ref={legalDropdownRef}>
              <button
                id="nav-legal-dropdown-btn"
                onClick={() => setLegalDropdownOpen(!legalDropdownOpen)}
                className={`flex items-center space-x-1 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  isLegalActive
                    ? 'text-amber-300 bg-stone-800/70'
                    : 'text-stone-300 hover:text-white hover:bg-stone-800/40'
                }`}
                aria-expanded={legalDropdownOpen}
              >
                <span>Legal</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${legalDropdownOpen ? 'rotate-180 text-amber-300' : 'text-stone-400'}`} />
              </button>

              {legalDropdownOpen && (
                <div className="absolute right-0 mt-1 w-48 bg-stone-900 border border-stone-800 rounded-lg shadow-xl py-1.5 z-50 animate-in fade-in">
                  <Link
                    to="/privacy-policy"
                    id="nav-link-privacy-policy"
                    onClick={() => setLegalDropdownOpen(false)}
                    className={`flex items-center space-x-2 px-4 py-2 text-xs font-medium ${
                      location.pathname === '/privacy-policy'
                        ? 'text-amber-300 bg-stone-800'
                        : 'text-stone-300 hover:text-white hover:bg-stone-800/70'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Privacy Policy</span>
                  </Link>

                  <Link
                    to="/terms-of-service"
                    id="nav-link-terms-of-service"
                    onClick={() => setLegalDropdownOpen(false)}
                    className={`flex items-center space-x-2 px-4 py-2 text-xs font-medium ${
                      location.pathname === '/terms-of-service'
                        ? 'text-amber-300 bg-stone-800'
                        : 'text-stone-300 hover:text-white hover:bg-stone-800/70'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5 text-amber-400" />
                    <span>Terms of Service</span>
                  </Link>
                </div>
              )}
            </div>
          </nav>

          {/* CTAs */}
          <div className="hidden sm:flex items-center space-x-3">
            {/* Chat on WhatsApp */}
            <a
              id="header-whatsapp-btn"
              href={getWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-2 px-3.5 py-2 text-xs font-semibold text-emerald-300 bg-emerald-950/70 hover:bg-emerald-900 border border-emerald-800/70 rounded-md transition-all shadow-sm"
            >
              <MessageCircle className="w-4 h-4 text-emerald-400" />
              <span>Chat on WhatsApp</span>
            </a>

            {/* Enquire Now Main CTA */}
            <button
              id="header-enquire-btn"
              onClick={() => onOpenEnquiry({ source: 'Navbar CTA' })}
              className="inline-flex items-center space-x-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wider text-stone-900 bg-amber-400 hover:bg-amber-300 rounded-md transition-all shadow-sm hover:shadow active:scale-[0.98]"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Enquire Now</span>
            </button>
          </div>

          {/* Mobile Menu Toggle Button */}
          <div className="flex sm:hidden items-center space-x-2">
            <button
              id="mobile-enquire-quick-btn"
              onClick={() => onOpenEnquiry({ source: 'Mobile Header' })}
              className="px-2.5 py-1.5 text-xs font-semibold text-stone-900 bg-amber-400 rounded"
            >
              Enquire
            </button>
            <button
              id="mobile-menu-toggle-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-stone-300 hover:text-white rounded-md focus:outline-none"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer (Fully responsive with pages and legal endpoints) */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-stone-900 border-b border-stone-800 px-4 pt-3 pb-6 space-y-4 animate-in fade-in max-h-[85vh] overflow-y-auto">
          {/* Main Page Links */}
          <div className="grid grid-cols-2 gap-2">
            {navLinks.map((link) => {
              const active = isLinkActive(link.path, link.altPath);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  id={`mobile-nav-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-stone-800 text-amber-300 font-semibold border border-stone-700/60'
                      : 'text-stone-300 hover:bg-stone-800/60'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          {/* Legal Pages in Mobile Menu */}
          <div className="pt-2 border-t border-stone-800">
            <div className="text-[11px] font-bold uppercase tracking-wider text-stone-400 px-1 mb-2">
              Legal & Policy
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Link
                to="/privacy-policy"
                id="mobile-nav-privacy-policy"
                onClick={() => setMobileMenuOpen(false)}
                className={`text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center space-x-1.5 ${
                  location.pathname === '/privacy-policy'
                    ? 'bg-stone-800 text-amber-300 font-semibold'
                    : 'text-stone-400 hover:text-stone-200 hover:bg-stone-800/40'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Privacy Policy</span>
              </Link>

              <Link
                to="/terms-of-service"
                id="mobile-nav-terms-of-service"
                onClick={() => setMobileMenuOpen(false)}
                className={`text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center space-x-1.5 ${
                  location.pathname === '/terms-of-service'
                    ? 'bg-stone-800 text-amber-300 font-semibold'
                    : 'text-stone-400 hover:text-stone-200 hover:bg-stone-800/40'
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-amber-400" />
                <span>Terms of Service</span>
              </Link>
            </div>
          </div>

          {/* Mobile actions */}
          <div className="pt-3 border-t border-stone-800 flex flex-col space-y-2">
            <button
              id="mobile-drawer-enquire-btn"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenEnquiry({ source: 'Mobile Drawer' });
              }}
              className="w-full flex items-center justify-center space-x-2 py-3 bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-bold uppercase tracking-wider rounded-md shadow-sm"
            >
              <Send className="w-4 h-4" />
              <span>Enquire Now</span>
            </button>

            <a
              id="mobile-drawer-whatsapp-btn"
              href={getWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center space-x-2 py-2.5 bg-emerald-900/60 text-emerald-300 border border-emerald-800 text-xs font-semibold rounded-md"
            >
              <MessageCircle className="w-4 h-4 text-emerald-400" />
              <span>Chat on WhatsApp ({DORREACH_DISPLAY_PHONE})</span>
            </a>

          </div>
        </div>
      )}
    </header>
  );
};
