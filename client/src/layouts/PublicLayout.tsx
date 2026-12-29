import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { ScrollToTop } from '../components/ScrollToTop';
import { SearchOverlay } from '../components/SearchOverlay';
import { CartDrawer } from '../components/CartDrawer';
import { MobileBottomNav } from '../components/MobileBottomNav';
import { CookieConsentBanner } from '../components/CookieConsentBanner';
import { useCookieConsent } from '../shared/consent/CookieConsentContext';
import { useStoreSettings } from '../shared/settings/SettingsContext';
import { getWhatsAppUrl } from '../utils/whatsapp';

export const PublicLayout: React.FC = () => {
  const [searchOpen, setSearchOpen] = useState(false);
  const { settings } = useStoreSettings();
  const { bannerVisible } = useCookieConsent();
  const location = useLocation();
  const hideFabOnMobile =
    location.pathname.startsWith('/account') ||
    location.pathname.startsWith('/checkout') ||
    location.pathname.startsWith('/orders') ||
    location.pathname === '/login' ||
    location.pathname === '/register';

  return (
    <div className="min-h-screen bg-[#FAF8EF] text-[#202820] font-sans flex flex-col">
      <ScrollToTop />
      <Navbar onOpenSearch={() => setSearchOpen(true)} />
      <main className="flex-1 min-w-0">
        <Outlet />
      </main>
      <Footer />

      {/* Floating WhatsApp action button sitting cleanly above the mobile bottom dock and cookie banner */}
      <a
        href={getWhatsAppUrl(undefined, settings.whatsapp_number)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with DorReach on WhatsApp"
        className={`fixed right-3 lg:right-5 ${
          bannerVisible ? 'bottom-[218px] lg:bottom-24' : 'bottom-[78px] lg:bottom-6'
        } z-30 w-11 h-11 lg:w-12 lg:h-12 rounded-full bg-[#25D366] hover:bg-[#1FB857] text-white shadow-[0_6px_20px_rgba(37,211,102,0.4)] items-center justify-center transition-all hover:scale-105 active:scale-95 ${
          hideFabOnMobile ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <MessageCircle className="w-5 h-5 lg:w-6 lg:h-6 fill-white text-[#25D366]" />
      </a>

      <CookieConsentBanner />
      <MobileBottomNav mode="public" onOpenSearch={() => setSearchOpen(true)} />
      <SearchOverlay isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
      <CartDrawer />
    </div>
  );
};
