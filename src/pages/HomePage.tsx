import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Product, SmartFormParams } from '../types';
import { Hero } from '../components/Hero';
import { WhatWeDo } from '../components/WhatWeDo';
import { ProductsSection } from '../components/ProductsSection';
import { CustomerProcess } from '../components/CustomerProcess';
import { AboutSection } from '../components/AboutSection';
import { QualitySection } from '../components/QualitySection';
import { ContactSection } from '../components/ContactSection';

interface HomePageProps {
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onOpenEnquiry: (params?: SmartFormParams) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  products,
  onSelectProduct,
  onOpenEnquiry,
}) => {
  const navigate = useNavigate();

  return (
    <div className="space-y-0">
      {/* 1. Hero Section */}
      <Hero
        onExploreProducts={() => navigate('/products')}
        onOpenEnquiry={onOpenEnquiry}
      />

      {/* 2. What We Do Section */}
      <WhatWeDo
        onOpenEnquiry={onOpenEnquiry}
        onExploreProducts={() => navigate('/products')}
      />

      {/* 3. Products Section */}
      <ProductsSection
        products={products}
        onSelectProduct={onSelectProduct}
        onOpenEnquiry={onOpenEnquiry}
      />

      {/* 4. Customer Process: How It Works & Payment Details */}
      <CustomerProcess
        onOpenEnquiry={() => onOpenEnquiry({ source: 'Home - How It Works' })}
      />

      {/* 5. About DorReach Overview */}
      <AboutSection
        onOpenEnquiry={() => onOpenEnquiry({ source: 'Home - About' })}
      />

      {/* 6. Quality Matters Overview */}
      <QualitySection
        onOpenEnquiry={() => onOpenEnquiry({ source: 'Home - Quality' })}
      />

      {/* 7. Contact Desk Overview */}
      <ContactSection
        onOpenEnquiry={() => onOpenEnquiry({ source: 'Home - Contact' })}
      />
    </div>
  );
};
