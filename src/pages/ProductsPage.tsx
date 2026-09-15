import React from 'react';
import { Product, SmartFormParams } from '../types';
import { ProductsSection } from '../components/ProductsSection';
import { CustomerProcess } from '../components/CustomerProcess';
import { ShieldCheck, Sparkles, Truck, HelpCircle } from 'lucide-react';

interface ProductsPageProps {
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onOpenEnquiry: (params?: SmartFormParams) => void;
}

export const ProductsPage: React.FC<ProductsPageProps> = ({
  products,
  onSelectProduct,
  onOpenEnquiry,
}) => {
  return (
    <div className="pt-24 pb-20 bg-stone-50 min-h-screen">
      {/* Page Banner Header */}
      <div className="bg-stone-900 text-white py-14 border-b border-stone-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-amber-300 bg-stone-800 px-3 py-1 rounded">
              <span>Direct From Farm Origin</span>
            </div>
            <h1 className="font-serif-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
              Agricultural Products Catalogue
            </h1>
            <p className="text-stone-300 text-base sm:text-lg leading-relaxed">
              Carefully curated single-origin spices, cold-pressed oils, pure bilona cow ghee, and natural farm staples. Verified for purity and available for both household delivery and bulk commercial supply.
            </p>
          </div>
        </div>
      </div>

      {/* Main Catalogue Section */}
      <ProductsSection
        products={products}
        onSelectProduct={onSelectProduct}
        onOpenEnquiry={onOpenEnquiry}
      />

      {/* Trust & Guarantee Strip */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-xl border border-stone-200 flex items-start space-x-4 shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-stone-900">100% Unadulterated Purity</h3>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                Zero artificial colors, chemical preservatives, or synthetic aroma additives. Sourced straight from regional harvesting belts.
              </p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-stone-200 flex items-start space-x-4 shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-900 flex items-center justify-center shrink-0">
              <Truck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-stone-900">We Reach Your Doorstep</h3>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                Prompt dispatch with secure food-grade barrier packaging to retain moisture balance, natural oils, and authentic flavor.
              </p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-stone-200 flex items-start space-x-4 shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-stone-100 text-stone-800 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-emerald-700" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-stone-900">Direct Verification Model</h3>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                We verify stock availability and shipping charges manually before sending payment links to prevent discrepancies.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Ordering Process */}
      <CustomerProcess
        onOpenEnquiry={() => onOpenEnquiry({ source: 'Products Page - How It Works' })}
      />
    </div>
  );
};
