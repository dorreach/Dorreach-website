import React, { useState } from 'react';
import { Product } from '../types';
import { X, Send, MessageCircle, ShieldCheck, CheckCircle2, AlertCircle, Clock, Check } from 'lucide-react';
import { getProductWhatsAppUrl } from '../utils/whatsapp';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onOpenEnquiry: (params: { product: string; source: string }) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  onOpenEnquiry,
}) => {
  const defaultIndex = product
    ? Math.max(
        0,
        product.pricingOptions.findIndex((option) => option.size === product.packSize)
      )
    : 0;
  const [selectedIndex, setSelectedIndex] = useState(defaultIndex);
  if (!product) return null;
  const selectedPrice = product.pricingOptions[selectedIndex] || product.pricingOptions[0];

  const getStatusBadge = (status: Product['status']) => {
    switch (status) {
      case 'Available':
        return (
          <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Available</span>
          </span>
        );
      case 'Out of Stock':
        return (
          <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-semibold bg-stone-200 text-stone-700">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Out of Stock</span>
          </span>
        );
      case 'Coming Soon':
        return (
          <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
            <Clock className="w-3.5 h-3.5" />
            <span>Coming Soon</span>
          </span>
        );
      case 'Price on Request':
      default:
        return (
          <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-semibold bg-sky-100 text-sky-800">
            <span>Price on Request</span>
          </span>
        );
    }
  };

  return (
    <div
      id="product-detail-modal-backdrop"
      className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 animate-in fade-in"
      onClick={onClose}
    >
      <div
        id="product-detail-modal-container"
        className="relative bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-stone-200 my-6 text-stone-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          id="close-product-modal-btn"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 rounded-full bg-white/90 hover:bg-white text-stone-600 hover:text-stone-900 shadow-sm border border-stone-200 transition-colors"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Product Image Column */}
          <div className="relative aspect-square md:aspect-auto bg-stone-100">
            <img
              src={product.image}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute top-4 left-4">
              {getStatusBadge(product.status)}
            </div>
            {product.badge && (
              <div className="absolute bottom-4 left-4 bg-stone-900/85 text-amber-300 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-md backdrop-blur-sm">
                {product.badge}
              </div>
            )}
          </div>

          {/* Product Information Column */}
          <div className="p-6 md:p-8 flex flex-col justify-between max-h-[85vh] overflow-y-auto">
            <div className="space-y-5">
              
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-emerald-800">
                  {product.category}
                </span>
                <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-stone-900 mt-1">
                  {product.name}
                </h2>
              </div>

              {/* Quantity-specific price */}
              <div className="bg-stone-50 rounded-xl p-4 border border-stone-200/80 space-y-3">
                <div>
                  <label htmlFor="modal-product-size" className="text-xs text-stone-500 uppercase tracking-wider font-semibold">Choose quantity</label>
                  <select id="modal-product-size" value={selectedIndex} onChange={(event) => setSelectedIndex(Number(event.target.value))} className="mt-1.5 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-semibold text-stone-800 focus:border-emerald-700 focus:outline-none">
                    {product.pricingOptions.map((option, index) => <option key={option.size} value={index}>{option.size} — {option.price}</option>)}
                  </select>
                </div>
                <div className="flex items-end justify-between border-t border-stone-200 pt-3">
                  <div className="text-sm font-semibold text-stone-800">{selectedPrice.size}</div>
                  <div className="text-right">
                    <div className="text-xs text-stone-500 uppercase tracking-wider font-semibold">Price</div>
                    <div className="text-2xl font-bold text-stone-900 mt-0.5">{selectedPrice.price}</div>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">Description</h4>
                <p className="text-stone-700 text-sm leading-relaxed">
                  {product.description}
                </p>
              </div>

              {/* Details & Key Highlights */}
              {product.details && product.details.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">Product Details</h4>
                  <ul className="space-y-1.5">
                    {product.details.map((detail, idx) => (
                      <li key={idx} className="flex items-start space-x-2 text-xs text-stone-700">
                        <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Quality Information */}
              <div className="bg-emerald-50/70 rounded-xl p-3.5 border border-emerald-200/70">
                <div className="flex items-center space-x-1.5 text-xs font-bold text-emerald-900 uppercase tracking-wider mb-1">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  <span>Quality Assurance</span>
                </div>
                <p className="text-xs text-emerald-950/80 leading-relaxed">
                  {product.qualityInfo}
                </p>
              </div>

              {/* Availability Notice */}
              <div className="text-xs text-stone-500">
                <span className="font-semibold text-stone-700">Availability:</span> {product.availability} (Custom batch quantities & bulk packaging available on request)
              </div>

              {/* CTAs (Enquire Now & WhatsApp) — Strictly NO Cart/Checkout */}
              <div className="pt-2 space-y-2.5">
                <button
                  id="modal-product-enquire-btn"
                  onClick={() => {
                    onClose();
                    onOpenEnquiry({ product: `${product.name} (${selectedPrice.size})`, source: `Product Detail - ${product.name}` });
                  }}
                  className="w-full flex items-center justify-center space-x-2 py-3 px-4 bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold uppercase tracking-wider text-xs rounded-md shadow-sm transition-all"
                >
                  <Send className="w-4 h-4" />
                  <span>Enquire Now</span>
                </button>

                <a
                  id="modal-product-wa-btn"
                  href={getProductWhatsAppUrl(product.name, selectedPrice.size, selectedPrice.price)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center space-x-2 py-3 px-4 bg-emerald-900 hover:bg-emerald-800 text-white text-xs font-semibold rounded-md shadow-sm transition-all"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-400" />
                  <span>Chat on WhatsApp</span>
                </a>
              </div>

              {/* How It Works Mini-Notice */}
              <div className="pt-3 border-t border-stone-200 text-[11px] text-stone-500 space-y-1">
                <p className="font-medium text-stone-700">How Order Confirmation Works:</p>
                <p>
                  Submitting an enquiry does not confirm an order. Our team checks fresh inventory, confirms quantity and destination, and shares final payment details via WhatsApp.
                </p>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
