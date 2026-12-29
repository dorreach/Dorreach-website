import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { ScrollToTop } from '../components/ScrollToTop';
import { SearchOverlay } from '../components/SearchOverlay';
import { CartDrawer } from '../components/CartDrawer';
import { MobileBottomNav } from '../components/MobileBottomNav';
import { useStoreSettings } from '../shared/settings/SettingsContext';
import { getWhatsAppUrl } from '../utils/whatsapp';

export const PublicLayout: React.FC = () => {
  const [searchOpen, setSearchOpen] = useState(false);
  const { settings } = useStoreSettings();

  return (
    <div className="min-h-screen bg-[#FAF8EF] text-[#202820] font-sans flex flex-col">
      <ScrollToTop />
      <Navbar onOpenSearch={() => setSearchOpen(true)} />
      <main className="flex-1 min-w-0">
        <Outlet />
      </main>
      <Footer />

      {/* Floating WhatsApp action button sitting cleanly above the mobile bottom dock */}
      <a
        href={getWhatsAppUrl(undefined, settings.whatsapp_number)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with DorReach on WhatsApp"
        className="fixed right-3.5 bottom-[82px] lg:bottom-6 z-30 w-12 h-12 rounded-full bg-[#25D366] hover:bg-[#1FB857] text-white shadow-[0_6px_20px_rgba(37,211,102,0.45)] flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
      >
        <MessageCircle className="w-6 h-6 fill-white text-[#25D366]" />
      </a>

      <MobileBottomNav mode="public" onOpenSearch={() => setSearchOpen(true)} />
      <SearchOverlay isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
      <CartDrawer />
    </div>
  );
};
