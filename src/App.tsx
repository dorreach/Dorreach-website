import React, { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Product, SmartFormParams, EnquiryData } from './types';
import { getStoredProducts, getStoredEnquiries } from './services/sheetService';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ScrollToTop } from './components/ScrollToTop';
import { ProductDetailModal } from './components/ProductDetailModal';
import { UniversalEnquiryModal } from './components/UniversalEnquiryModal';
import { FloatingActions } from './components/FloatingActions';
import { SocialMediaRail } from './components/SocialMediaRail';

// Page components from src/pages/
import { HomePage } from './pages/HomePage';
import { WhatWeDoPage } from './pages/WhatWeDoPage';
import { ProductsPage } from './pages/ProductsPage';
import { AboutPage } from './pages/AboutPage';
import { QualityPage } from './pages/QualityPage';
import { ContactPage } from './pages/ContactPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { TermsOfServicePage } from './pages/TermsOfServicePage';

export default function App() {
  const [products, setProducts] = useState<Product[]>(() => getStoredProducts());
  const [enquiries, setEnquiries] = useState<EnquiryData[]>(() => getStoredEnquiries());

  // Modal States
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isEnquiryOpen, setIsEnquiryOpen] = useState(false);
  const [smartParams, setSmartParams] = useState<SmartFormParams | null>(null);

  // Synchronise stored enquiries whenever a new one is saved
  const refreshEnquiries = () => {
    setEnquiries(getStoredEnquiries());
  };

  const handleOpenEnquiry = (params?: SmartFormParams) => {
    setSmartParams(params || null);
    setIsEnquiryOpen(true);
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 font-sans flex flex-col selection:bg-amber-400 selection:text-stone-950">
      
      {/* Scroll restoration helper */}
      <ScrollToTop />

      {/* Universal Top Navigation with route-based page links */}
      <Navbar
        onOpenEnquiry={handleOpenEnquiry}
      />

      {/* Main Routed Content Pages */}
      <main className="flex-1">
        <Routes>
          {/* Home Page at / and /home */}
          <Route
            path="/"
            element={
              <HomePage
                products={products}
                onSelectProduct={(prod) => setSelectedProduct(prod)}
                onOpenEnquiry={handleOpenEnquiry}
              />
            }
          />
          <Route
            path="/home"
            element={
              <HomePage
                products={products}
                onSelectProduct={(prod) => setSelectedProduct(prod)}
                onOpenEnquiry={handleOpenEnquiry}
              />
            }
          />

          {/* What We Do Page at /what-we-do */}
          <Route
            path="/what-we-do"
            element={<WhatWeDoPage onOpenEnquiry={handleOpenEnquiry} />}
          />

          {/* Agricultural Products Catalogue Page at /products */}
          <Route
            path="/products"
            element={
              <ProductsPage
                products={products}
                onSelectProduct={(prod) => setSelectedProduct(prod)}
                onOpenEnquiry={handleOpenEnquiry}
              />
            }
          />

          {/* About Us Page at /about */}
          <Route
            path="/about"
            element={<AboutPage onOpenEnquiry={handleOpenEnquiry} />}
          />

          {/* Quality Standards Page at /quality */}
          <Route
            path="/quality"
            element={<QualityPage onOpenEnquiry={handleOpenEnquiry} />}
          />

          {/* Contact Desk Page at /contact */}
          <Route
            path="/contact"
            element={
              <ContactPage
                onOpenEnquiry={handleOpenEnquiry}
                onEnquirySubmitted={refreshEnquiries}
              />
            }
          />

          {/* Legal Pages */}
          <Route
            path="/privacy-policy"
            element={<PrivacyPolicyPage />}
          />
          <Route
            path="/terms-of-service"
            element={<TermsOfServicePage />}
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Universal Footer with Link navigation */}
      <Footer
        onOpenEnquiry={() => handleOpenEnquiry({ source: 'Footer CTA' })}
      />

      {/* Floating Fast-Access Actions (Enquire Now & Chat on WhatsApp) */}
      <FloatingActions
        onOpenEnquiry={() => handleOpenEnquiry({ source: 'Floating Action Button' })}
      />

      <SocialMediaRail />

      {/* Product Detail Modal (Strictly without Add to Cart / Checkout) */}
      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onOpenEnquiry={handleOpenEnquiry}
      />

      {/* Universal Smart Enquiry Modal (Single form used everywhere) */}
      <UniversalEnquiryModal
        isOpen={isEnquiryOpen}
        onClose={() => setIsEnquiryOpen(false)}
        smartParams={smartParams}
        onEnquirySubmitted={refreshEnquiries}
      />

    </div>
  );
}
