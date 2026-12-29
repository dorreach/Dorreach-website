import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, ArrowRight, Check, Play } from 'lucide-react';
import type { Product } from '../../features/catalog/types';
import { useCart } from '../../context/CartContext';
import { resolveMediaUrl } from '../../shared/api/http';
import { formatINR } from '../../shared/utils/format';
import { useTranslatedList, useTranslation } from '../../i18n';

interface OwnProductCardProps {
  product: Product;
}

export const OwnProductCard: React.FC<OwnProductCardProps> = ({ product }) => {
  const { addToCart } = useCart();
  const { t } = useTranslation();
  const tr = useTranslatedList([
    product.name,
    product.category_name,
    product.short_description,
    product.badge,
  ]);
  const activeVariants = product.variants.filter((v) => v.active);
  const variants = activeVariants.length > 0 ? activeVariants : product.variants;

  const defaultIdx = Math.max(
    0,
    variants.findIndex((o) => o.pack_size === product.default_pack_size)
  );
  const [selectedPackIdx, setSelectedPackIdx] = useState(defaultIdx);
  const [justAdded, setJustAdded] = useState(false);

  const selectedPack = variants[selectedPackIdx] || variants[0];
  const primaryImage = resolveMediaUrl(product.images[0]);
  const hasVideos = (product.videos?.length ?? 0) > 0;

  const handleAdd = () => {
    if (!selectedPack) return;
    addToCart(
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        category: product.category_name,
        image: primaryImage,
        sku: selectedPack.sku,
        packSize: selectedPack.pack_size,
      },
      selectedPack.label,
      selectedPack.price,
      1
    );
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <article
      id={`own-product-card-${product.slug}`}
      className="group bg-white rounded-3xl border border-[#123F27]/12 overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
    >
      <div>
        <Link
          to={`/products/${product.slug}`}
          className="block relative aspect-[4/3] bg-[#FAF8EF] overflow-hidden"
        >
          {primaryImage ? (
            <img
              src={primaryImage}
              alt={product.name}
              className={`w-full h-full ${
                product.slug === 'honey' ? 'object-contain' : 'object-cover'
              } group-hover:scale-105 transition-transform duration-500`}
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs text-[#687269]">
              {t('products.noImage')}
            </div>
          )}
          {product.badge && (
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[#123F27] text-[10px] font-bold uppercase tracking-wider shadow-2xs border border-[#123F27]/10">
              {tr(product.badge)}
            </span>
          )}
          {hasVideos && (
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0B301D]/85 text-white text-[10px] font-bold uppercase tracking-wider shadow-2xs">
              <Play className="w-3 h-3 text-[#D9B65D] fill-[#D9B65D]" />
              <span>{t('common.video')}</span>
            </span>
          )}
          {selectedPack && (
            <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-[#123F27]/90 text-white text-[11px] font-bold">
              {selectedPack.pack_size}
            </span>
          )}
        </Link>

        <div className="p-5 space-y-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#4D8B38]">
              {tr(product.category_name)}
            </span>
            <Link to={`/products/${product.slug}`}>
              <h3 className="font-serif-display text-xl font-bold text-[#123F27] mt-0.5 group-hover:text-[#4D8B38] transition-colors">
                {tr(product.name)}
              </h3>
            </Link>
            <p className="text-xs text-[#687269] mt-1.5 line-clamp-2 leading-relaxed">
              {tr(product.short_description)}
            </p>
          </div>

          {variants.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-semibold text-[#687269]">{t('products.packSize')}</div>
              <div className="flex flex-wrap gap-1.5">
                {variants.map((opt, idx) => (
                  <button
                    key={opt.sku}
                    type="button"
                    onClick={() => setSelectedPackIdx(idx)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                      idx === selectedPackIdx
                        ? 'bg-[#EAF3DF] text-[#123F27] border border-[#4D8B38]'
                        : 'bg-[#FAF8EF] text-[#687269] border border-[#123F27]/10 hover:text-[#123F27]'
                    }`}
                  >
                    {opt.pack_size}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="px-5 pb-5 pt-3 border-t border-[#123F27]/8 space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xl font-bold text-[#123F27]">
            {selectedPack ? formatINR(selectedPack.price) : '—'}
          </span>
          {selectedPack && (
            <span className="text-[11px] font-medium text-[#687269]">{selectedPack.label}</span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link
            to={`/products/${product.slug}`}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-[#FAF8EF] hover:bg-[#EAF3DF] border border-[#123F27]/15 text-xs font-bold text-[#123F27] transition-colors"
          >
            <span>{t('common.viewDetails')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>

          <button
            type="button"
            onClick={handleAdd}
            className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full text-xs font-bold transition-all cursor-pointer ${
              justAdded
                ? 'bg-[#4D8B38] text-white'
                : 'bg-[#123F27] hover:bg-[#0B301D] text-white'
            }`}
          >
            {justAdded ? <Check className="w-3.5 h-3.5" /> : <ShoppingCart className="w-3.5 h-3.5" />}
            <span>{justAdded ? t('products.added') : t('products.addToCart')}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
