import React, { useState, useMemo } from 'react';
import { Product } from '../types';
import { MessageCircle, Send, Eye, Search, CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import { getProductWhatsAppUrl } from '../utils/whatsapp';

interface ProductsSectionProps {
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onOpenEnquiry: (params: { product: string; source: string }) => void;
}

export const ProductsSection: React.FC<ProductsSectionProps> = ({
  products,
  onSelectProduct,
  onOpenEnquiry,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedSizes, setSelectedSizes] = useState<Record<string, number>>({});

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => set.add(p.category));
    return ['All', ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
      const matchesSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  const getStatusBadge = (status: Product['status']) => {
    switch (status) {
      case 'Available':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="w-3 h-3" />
            <span>Available</span>
          </span>
        );
      case 'Out of Stock':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-stone-200 text-stone-700">
            <AlertCircle className="w-3 h-3" />
            <span>Out of Stock</span>
          </span>
        );
      case 'Coming Soon':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
            <Clock className="w-3 h-3" />
            <span>Coming Soon</span>
          </span>
        );
      case 'Price on Request':
      default:
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-100 text-sky-800">
            <span>Price on Request</span>
          </span>
        );
    }
  };

  return (
    <section id="products" className="py-20 bg-stone-50 border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Title & Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-800 bg-amber-100/80 px-3 py-1 rounded">
              Farm Produce & Natural Pantry
            </span>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-bold text-stone-900 mt-3 tracking-tight">
              Our Products
            </h2>
            <p className="text-stone-600 mt-2 text-base">
              Pure, unadulterated agricultural goods directly from quality origins. Managed dynamically and delivered with verified freshness.
            </p>
          </div>

          {/* Quick Notice about Pricing & Order Verification */}
          <div className="bg-amber-50/80 border border-amber-200/80 rounded-lg p-3 text-xs text-amber-900 max-w-sm">
            <span className="font-semibold">Direct Enquiry Model:</span> We verify batch availability and delivery details before sharing final payment links. No direct checkout on site.
          </div>
        </div>

        {/* Filter bar & Search */}
        <div className="bg-white rounded-xl p-4 border border-stone-200 shadow-sm mb-8 flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Category Tabs */}
          <div className="flex items-center space-x-1.5 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat}
                id={`cat-filter-${cat.toLowerCase().replace(/\s+/g, '-')}`}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  selectedCategory === cat
                    ? 'bg-stone-900 text-white shadow-sm'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search box */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              id="product-search-input"
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 text-xs rounded-md bg-stone-50 border border-stone-300 focus:outline-none focus:border-stone-500 focus:bg-white transition-all"
            />
          </div>
        </div>

        {/* Product Cards Grid */}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-stone-200">
            <p className="text-stone-500 text-sm">No products found matching &ldquo;{searchQuery}&rdquo;.</p>
            <button
              id="clear-search-btn"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
              className="mt-3 text-xs font-semibold text-emerald-800 hover:underline"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map((product) => {
              const defaultIndex = Math.max(
                0,
                product.pricingOptions.findIndex((option) => option.size === product.packSize)
              );
              const selectedIndex = selectedSizes[product.id] ?? defaultIndex;
              const selectedPrice = product.pricingOptions[selectedIndex] || product.pricingOptions[0];
              return (
                <div
                  key={product.id}
                  id={`product-card-${product.id}`}
                  className="bg-white rounded-xl border border-stone-200 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  {/* Top Image & Badges */}
                  <div>
                    <div className="relative aspect-[4/3] bg-stone-100 overflow-hidden cursor-pointer" onClick={() => onSelectProduct(product)}>
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                      <div className="absolute top-2.5 left-2.5">
                        {getStatusBadge(product.status)}
                      </div>
                      {product.badge && (
                        <div className="absolute top-2.5 right-2.5 bg-stone-900/80 text-amber-300 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded backdrop-blur-sm">
                          {product.badge}
                        </div>
                      )}
                    </div>

                    {/* Product Info */}
                    <div className="p-4">
                      <div className="text-[11px] font-medium text-emerald-800 uppercase tracking-wider mb-1">
                        {product.category}
                      </div>
                      <h3
                        onClick={() => onSelectProduct(product)}
                        className="font-bold text-stone-900 text-base leading-snug group-hover:text-emerald-900 transition-colors cursor-pointer"
                      >
                        {product.name}
                      </h3>

                      {/* Quantity-specific price */}
                      <div className="mt-3 flex items-baseline justify-between py-2 border-y border-stone-100">
                        <div className="text-xs text-stone-500">
                          Selected: <span className="font-medium text-stone-700">{selectedPrice.size}</span>
                        </div>
                        <div className="text-base font-bold text-stone-900">
                          {selectedPrice.price}
                        </div>
                      </div>

                      <label className="block mt-3 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                        Choose quantity
                        <select aria-label={`Choose quantity for ${product.name}`} value={selectedIndex} onChange={(event) => setSelectedSizes((current) => ({ ...current, [product.id]: Number(event.target.value) }))} className="mt-1.5 w-full rounded-md border border-stone-300 bg-white px-2.5 py-2 text-xs font-semibold text-stone-800 focus:border-emerald-700 focus:outline-none">
                          {product.pricingOptions.map((option, index) => <option key={option.size} value={index}>{option.size} — {option.price}</option>)}
                        </select>
                      </label>

                      <p className="mt-2.5 text-stone-600 text-xs line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>
                    </div>
                  </div>

                  {/* Product Card Actions */}
                  <div className="p-4 pt-0 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        id={`btn-details-${product.id}`}
                        onClick={() => onSelectProduct(product)}
                        className="flex items-center justify-center space-x-1 py-2 px-2 text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-md transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Details</span>
                      </button>

                      <button
                        id={`btn-enquire-${product.id}`}
                        onClick={() => onOpenEnquiry({ product: `${product.name} (${selectedPrice.size})`, source: `Product Card - ${product.name}` })}
                        className="flex items-center justify-center space-x-1 py-2 px-2 text-xs font-bold text-stone-950 bg-amber-400 hover:bg-amber-300 rounded-md transition-colors shadow-sm"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Enquire</span>
                      </button>
                    </div>

                    <a
                      id={`btn-wa-${product.id}`}
                      href={getProductWhatsAppUrl(product.name, selectedPrice.size, selectedPrice.price)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full flex items-center justify-center space-x-1.5 py-1.5 text-xs font-medium text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100/80 rounded-md transition-colors border border-emerald-200/60"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Chat on WhatsApp</span>
                    </a>
                  </div>

                </div>
              );
            })}
          </div>
        )}

      </div>
    </section>
  );
};
