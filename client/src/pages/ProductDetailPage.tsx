import React, { useState, useEffect } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import {
  ShoppingCart,
  Check,
  Plus,
  Minus,
  ChevronRight,
  Leaf,
  Sun,
  Package,
  ShieldCheck,
  Sparkles,
  Play,
} from 'lucide-react';
import { catalogApi } from '../features/catalog/api';
import type { Product } from '../features/catalog/types';
import { useCart } from '../context/CartContext';
import { OwnProductCard } from '../components/products/OwnProductCard';
import { ProductsPage } from './ProductsPage';
import { ApiClientError } from '../shared/types/api';
import { resolveMediaUrl } from '../shared/api/http';
import { formatINR } from '../shared/utils/format';
import { getYouTubeEmbedUrl } from '../shared/utils/media';
import { Button, ErrorBanner, Loader } from '../shared/components';
import { useTranslatedList, useTranslation } from '../i18n';

const CATEGORY_VIEW_SLUGS = new Set(['natural-oils', 'spices']);

export const ProductRouteResolver: React.FC<{ forcedSlug?: string }> = ({ forcedSlug }) => {
  const params = useParams<{ slug: string }>();
  const { t } = useTranslation();
  const slug = forcedSlug || params.slug || '';

  const [state, setState] = useState<{
    status: 'loading' | 'product' | 'category' | 'not_found' | 'error';
    product?: Product;
    categorySlug?: string;
    errorMessage?: string;
  }>({ status: 'loading' });

  useEffect(() => {
    if (!slug) {
      setState({ status: 'not_found' });
      return;
    }
    if (CATEGORY_VIEW_SLUGS.has(slug)) {
      setState({ status: 'category', categorySlug: slug });
      return;
    }

    let active = true;
    setState({ status: 'loading' });

    catalogApi
      .getProductBySlug(slug)
      .then((product) => {
        if (active) setState({ status: 'product', product });
      })
      .catch(async (err) => {
        if (!active) return;
        if (err instanceof ApiClientError && err.status === 404) {
          try {
            const categories = await catalogApi.getCategories();
            const matched = categories.find((c) => c.slug === slug);
            if (active && matched) {
              setState({ status: 'category', categorySlug: matched.slug });
              return;
            }
          } catch {
            // Fall through to not_found
          }
          if (active) setState({ status: 'not_found' });
          return;
        }
        setState({
          status: 'error',
          errorMessage: err instanceof ApiClientError ? err.message : 'Unable to load product.',
        });
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (state.status === 'loading') {
    return <Loader fullPage label={t('products.loadingDetail')} />;
  }
  if (state.status === 'category' && state.categorySlug) {
    return <ProductsPage initialCategory={state.categorySlug} />;
  }
  if (state.status === 'not_found') {
    return <Navigate to="/products" replace />;
  }
  if (state.status === 'error') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 space-y-4">
        <ErrorBanner title={t('products.unavailable')} message={state.errorMessage || t('common.somethingWentWrong')} />
        <Link to="/products">
          <Button variant="outline" size="sm">{t('products.backToProducts')}</Button>
        </Link>
      </div>
    );
  }

  return <ProductDetailView product={state.product!} />;
};

const ProductDetailView: React.FC<{ product: Product }> = ({ product }) => {
  const { addToCart } = useCart();
  const { t } = useTranslation();
  const tr = useTranslatedList([
    product.name,
    product.subtitle,
    product.badge,
    product.category_name,
    product.description,
    product.sourcing_details,
    product.processing_info,
    product.storage_instructions,
    ...product.highlights,
    ...product.ingredients,
    ...product.gallery_captions,
    ...product.nutrition_per_100g.map((n) => n.nutrient),
    ...product.variants.map((v) => v.label),
  ]);
  const variants = product.variants.filter((v) => v.active);

  const defaultPackIndex = Math.max(
    0,
    variants.findIndex((o) => o.pack_size === product.default_pack_size)
  );

  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [packIdx, setPackIdx] = useState(defaultPackIndex);
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    setActiveMediaIdx(0);
    setPackIdx(
      Math.max(
        0,
        variants.findIndex((o) => o.pack_size === product.default_pack_size)
      )
    );
    setQuantity(1);
    setAddedFeedback(false);
  }, [product.id]);

  const currentPack = variants[packIdx] || variants[0];
  const images = product.images.map(resolveMediaUrl);
  const videos = (product.videos || []).filter(Boolean);
  const mediaItems: Array<{ type: 'image' | 'video'; url: string; caption?: string }> = [
    ...images.map((url, idx) => ({
      type: 'image' as const,
      url,
      caption: product.gallery_captions[idx],
    })),
    ...videos.map((url) => ({
      type: 'video' as const,
      url,
    })),
  ];
  const activeMedia = mediaItems[activeMediaIdx] || mediaItems[0];
  const activeYouTubeEmbed =
    activeMedia?.type === 'video' ? getYouTubeEmbedUrl(activeMedia.url) : null;
  const isSignatureFlagship =
    product.slug === 'honey' || product.slug === 'ghee' || product.slug === 'red-chilli';

  const relatedProducts = product.related_products || [];

  const handleSelectPack = (idx: number) => {
    setPackIdx(idx);
  };

  const handleAddToCart = () => {
    if (!currentPack) return;
    addToCart(
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        category: product.category_name,
        image: images[0] || '',
        sku: currentPack.sku,
        packSize: currentPack.pack_size,
      },
      currentPack.label,
      currentPack.price,
      quantity
    );
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1600);
  };

  return (
    <div className="bg-[#FAF8EF] min-h-screen pb-20">
      {/* Breadcrumb Bar */}
      <div className="bg-white border-b border-[#123F27]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center gap-2 text-xs text-[#687269] flex-wrap">
          <Link to="/" className="hover:text-[#123F27]">
            {t('navbar.home')}
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link to="/products" className="hover:text-[#123F27]">
            {t('products.headingAll')}
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="font-semibold text-[#123F27]">{tr(product.name)}</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 space-y-14">
        {/* Top Hero Product Split */}
        <div
          className={`rounded-3xl p-5 sm:p-8 border shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start ${
            isSignatureFlagship
              ? 'bg-gradient-to-br from-white via-[#FAF8EF] to-[#EAF3DF]/55 border-[#D9B65D]/40'
              : 'bg-white border-[#123F27]/12'
          }`}
        >
          {/* Left: Large Image & Video Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div className="relative aspect-square rounded-3xl overflow-hidden bg-[#FAF8EF] border border-[#123F27]/12">
              {activeMedia?.type === 'video' ? (
                activeYouTubeEmbed ? (
                  <iframe
                    src={activeYouTubeEmbed}
                    title={`${product.name} video`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0 bg-black"
                  />
                ) : (
                  <video
                    key={activeMedia.url}
                    src={resolveMediaUrl(activeMedia.url)}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-contain bg-black"
                  />
                )
              ) : activeMedia ? (
                <img
                  src={activeMedia.url}
                  alt={activeMedia.caption || product.name}
                  className={`w-full h-full ${
                    product.slug === 'honey' ? 'object-contain' : 'object-cover'
                  }`}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-sm text-[#687269]">
                  {t('products.noMedia')}
                </div>
              )}
              {product.badge && activeMedia?.type !== 'video' && (
                <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#123F27] text-white text-xs font-bold shadow-sm">
                  <Sparkles className="w-3.5 h-3.5 text-[#D9B65D]" />
                  <span>{tr(product.badge)}</span>
                </span>
              )}
            </div>

            {activeMedia?.type === 'image' && activeMedia.caption && (
              <p className="text-xs text-[#687269] text-center italic">
                {tr(activeMedia.caption)}
              </p>
            )}

            {mediaItems.length > 1 && (
              <div
                className={`grid gap-3 ${
                  mediaItems.length === 2
                    ? 'grid-cols-2 max-w-[300px] mx-auto'
                    : mediaItems.length === 3
                    ? 'grid-cols-3'
                    : 'grid-cols-3 sm:grid-cols-4'
                }`}
              >
                {mediaItems.map((item, idx) => (
                  <button
                    key={`${item.type}-${idx}`}
                    type="button"
                    onClick={() => setActiveMediaIdx(idx)}
                    aria-label={
                      item.type === 'video'
                        ? `Play ${product.name} video`
                        : `${product.name} view ${idx + 1}`
                    }
                    className={`${
                      product.slug === 'honey' ? 'aspect-square bg-[#FAF8EF]' : 'aspect-[4/3]'
                    } rounded-2xl overflow-hidden border-2 transition-all cursor-pointer ${
                      activeMediaIdx === idx
                        ? 'border-[#123F27] shadow-sm scale-[1.01]'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    {item.type === 'video' ? (
                      <div className="w-full h-full bg-gradient-to-br from-[#123F27] to-[#0B301D] text-white flex flex-col items-center justify-center gap-1">
                        <span className="w-8 h-8 rounded-full bg-[#D9B65D]/20 border border-[#D9B65D]/60 flex items-center justify-center">
                          <Play className="w-4 h-4 text-[#D9B65D] fill-[#D9B65D] ml-0.5" />
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-white/90">
                          {t('common.video')}
                        </span>
                      </div>
                    ) : (
                      <img
                        src={item.url}
                        alt={`${product.name} view ${idx + 1}`}
                        className={`w-full h-full ${
                          product.slug === 'honey' ? 'object-contain' : 'object-cover'
                        }`}
                      />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Title, Price, Pack Options, Quantity, Add to Cart */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <span className="inline-block px-3 py-1 rounded-full bg-[#EAF3DF] text-[#123F27] text-xs font-bold uppercase tracking-wider">
                {tr(product.category_name)}
              </span>
              <h1 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#123F27] leading-tight">
                {tr(product.name)}
              </h1>
              {product.subtitle && (
                <p className="text-sm font-medium text-[#4D8B38]">{tr(product.subtitle)}</p>
              )}
            </div>

            {/* Price */}
            {currentPack && (
              <div className="p-4 rounded-2xl bg-white border border-[#123F27]/12 flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#687269]">
                    {t('products.priceLabel', { label: tr(currentPack.label) })}
                  </div>
                  <div className="flex items-baseline gap-2.5 mt-0.5">
                    <span className="font-serif-display text-3xl font-bold text-[#123F27]">
                      {formatINR(currentPack.price)}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <p className="text-sm text-[#202820] leading-relaxed">{tr(product.description)}</p>

            {product.highlights.length > 0 && (
              <ul className="space-y-2">
                {product.highlights.map((hl) => (
                  <li key={hl} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#202820]">
                    <span className="w-5 h-5 rounded-full bg-[#EAF3DF] text-[#4D8B38] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                    <span>{tr(hl)}</span>
                  </li>
                ))}
              </ul>
            )}

            {/* Pack Size Selector */}
            {variants.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-[#123F27]">
                  {t('products.selectPackSize')}
                </div>
                <div
                  className={`grid gap-2 ${
                    variants.length === 3
                      ? 'grid-cols-2 sm:grid-cols-3'
                      : 'grid-cols-2 sm:grid-cols-4'
                  }`}
                >
                  {variants.map((opt, idx) => (
                    <button
                      key={opt.sku}
                      type="button"
                      id={`pack-option-${idx}`}
                      onClick={() => handleSelectPack(idx)}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                        packIdx === idx
                          ? 'bg-[#123F27] text-white border-[#123F27] shadow-sm'
                          : 'bg-white text-[#202820] border-[#123F27]/15 hover:border-[#4D8B38]'
                      }`}
                    >
                      <div className="text-xs font-bold">{opt.pack_size}</div>
                      <div
                        className={`text-[11px] mt-0.5 ${
                          packIdx === idx ? 'text-[#D9B65D]' : 'text-[#687269]'
                        }`}
                      >
                        {formatINR(opt.price)}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity & Add to Cart */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              <div className="inline-flex items-center justify-between sm:justify-start rounded-full border border-[#123F27]/20 bg-white px-2 py-1.5">
                <button
                  type="button"
                  id="detail-qty-minus"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-9 h-9 rounded-full hover:bg-[#EAF3DF] text-[#123F27] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-12 text-center text-sm font-bold text-[#123F27]">
                  {quantity}
                </span>
                <button
                  type="button"
                  id="detail-qty-plus"
                  disabled={quantity >= 99}
                  onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                  aria-label="Increase quantity"
                  className="w-9 h-9 rounded-full hover:bg-[#EAF3DF] text-[#123F27] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                id="detail-add-to-cart-btn"
                onClick={handleAddToCart}
                className={`flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full text-sm font-bold shadow-md transition-all cursor-pointer ${
                  addedFeedback
                    ? 'bg-[#4D8B38] text-white'
                    : 'bg-[#123F27] hover:bg-[#0B301D] text-white'
                }`}
              >
                {addedFeedback ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <ShoppingCart className="w-4 h-4 text-[#D9B65D]" />
                )}
                <span>
                  {addedFeedback
                    ? t('products.addedToCart')
                    : `${t('products.addToCart')} — ${formatINR((currentPack?.price || 0) * quantity)}`}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Product Information Cards */}
        {(product.ingredients.length > 0 ||
          product.sourcing_details ||
          product.processing_info ||
          product.storage_instructions ||
          product.nutrition_per_100g.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              {product.ingredients.length > 0 && (
                <div className="bg-white rounded-3xl p-6 border border-[#123F27]/12 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
                    <Leaf className="w-4 h-4" />
                    <span>{t('products.ingredients')}</span>
                  </div>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-[#202820]">
                    {product.ingredients.map((ing) => (
                      <li key={ing}>{tr(ing)}</li>
                    ))}
                  </ul>
                </div>
              )}

              {product.sourcing_details && (
                <div className="bg-white rounded-3xl p-6 border border-[#123F27]/12 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
                    <Sun className="w-4 h-4" />
                    <span>{t('products.sourcingDetails')}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#687269] leading-relaxed">
                    {tr(product.sourcing_details)}
                  </p>
                </div>
              )}

              {product.processing_info && (
                <div className="bg-white rounded-3xl p-6 border border-[#123F27]/12 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
                    <ShieldCheck className="w-4 h-4" />
                    <span>{t('products.processingInfo')}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#687269] leading-relaxed">
                    {tr(product.processing_info)}
                  </p>
                </div>
              )}

              {product.storage_instructions && (
                <div className="bg-white rounded-3xl p-6 border border-[#123F27]/12 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
                    <Package className="w-4 h-4" />
                    <span>{t('products.storageInstructions')}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#687269] leading-relaxed">
                    {tr(product.storage_instructions)}
                  </p>
                </div>
              )}
            </div>

            {product.nutrition_per_100g.length > 0 && (
              <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-[#123F27]/12 space-y-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#4D8B38]">
                    {t('products.batchReference')}
                  </span>
                  <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
                    {t('products.nutritionHeading')}
                  </h2>
                </div>

                <div className="divide-y divide-[#123F27]/10 text-xs sm:text-sm">
                  {product.nutrition_per_100g.map((row) => (
                    <div key={row.nutrient} className="py-2.5 flex items-center justify-between gap-2">
                      <span className="text-[#687269]">{tr(row.nutrient)}</span>
                      <span className="font-bold text-[#123F27]">{row.per_100g}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="space-y-6 pt-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
                {t('products.relatedProducts')}
              </h2>
              <Link
                to="/products"
                className="text-xs sm:text-sm font-bold text-[#4D8B38] hover:underline"
              >
                {t('navbar.viewAllProducts')}
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedProducts.map((rel) => (
                <OwnProductCard key={rel.id} product={rel} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
