import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Search, X, ShoppingBag, Sprout, BookOpen, ArrowRight, MapPin } from 'lucide-react';
import { catalogApi } from '../features/catalog/api';
import type { Product } from '../features/catalog/types';
import { resolveMediaUrl } from '../shared/api/http';
import { formatINR } from '../shared/utils/format';
import { catalogCmsApi } from '../admin/catalog/api';
import type { CatalogListing } from '../admin/catalog/types';
import { blogApi } from '../admin/blog/api';
import type { BlogPost } from '../admin/blog/types';
import { useTranslatedList, useTranslation } from '../i18n';

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

const SUGGESTED_QUERIES = ['Honey', 'Ghee', 'Red Chilli', 'Sona Masoori', 'Groundnut', 'Moisture'];

export const SearchOverlay: React.FC<SearchOverlayProps> = ({ isOpen, onClose }) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [apiProducts, setApiProducts] = useState<Product[]>([]);
  const [apiProduce, setApiProduce] = useState<CatalogListing[]>([]);
  const [apiArticles, setApiArticles] = useState<BlogPost[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
      } else if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const normalizedQuery = query.trim().toLowerCase();

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setProductsLoading(true);
    const timer = window.setTimeout(() => {
      Promise.all([
        catalogApi
          .listProducts({
            search: normalizedQuery || undefined,
            limit: normalizedQuery ? 6 : 4,
            sort: 'featured',
          })
          .then((res) => res.items)
          .catch(() => []),
        catalogCmsApi
          .listPublic({
            search: normalizedQuery || undefined,
            limit: 3,
          })
          .then((res) => res.items)
          .catch(() => []),
        blogApi
          .listPublic({
            search: normalizedQuery || undefined,
            limit: 3,
          })
          .then((res) => res.items)
          .catch(() => []),
      ])
        .then(([prods, produce, articles]) => {
          if (!active) return;
          setApiProducts(prods);
          setApiProduce(produce);
          setApiArticles(articles);
        })
        .finally(() => {
          if (active) setProductsLoading(false);
        });
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [isOpen, normalizedQuery]);

  const results = useMemo(() => {
    return { products: apiProducts, produce: apiProduce, articles: apiArticles };
  }, [apiProducts, apiProduce, apiArticles]);

  const tr = useTranslatedList([
    ...SUGGESTED_QUERIES,
    ...results.products.flatMap((p) => [p.name, p.category_name]),
    ...results.produce.flatMap((i) => [i.crop_name, i.availability]),
    ...results.articles.flatMap((a) => [a.title, a.category]),
    'MOQ:',
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen || typeof document === 'undefined') return null;

  const totalMatches =
    results.products.length + results.produce.length + results.articles.length;

  const handleNavigate = (to: string) => {
    onClose();
    navigate(to);
  };

  return createPortal(
    <div
      id="global-search-overlay"
      className="fixed inset-0 z-[90] h-dvh bg-[#0B301D]/60 backdrop-blur-sm flex items-start justify-center p-3 sm:p-6 pt-8 sm:pt-16 pb-[max(1rem,env(safe-area-inset-bottom))] overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-[#FAF8EF] rounded-3xl shadow-2xl border border-[#123F27]/15 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-white p-4 sm:p-5 border-b border-[#123F27]/10 flex items-center gap-3">
          <Search className="w-5 h-5 text-[#4D8B38] shrink-0" />
          <input
            ref={inputRef}
            id="global-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search.placeholder')}
            className="flex-1 bg-transparent text-sm sm:text-base text-[#202820] placeholder:text-[#687269] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="px-2.5 py-1 text-xs font-medium text-[#687269] hover:text-[#123F27] rounded-full bg-[#FAF8EF]"
            >
              {t('common.clear')}
            </button>
          )}
          <button
            type="button"
            id="close-search-overlay-btn"
            onClick={onClose}
            aria-label={t('common.close')}
            className="w-9 h-9 rounded-full bg-[#EAF3DF]/70 hover:bg-[#EAF3DF] text-[#123F27] flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 sm:px-6 py-3 bg-[#FAF8EF] border-b border-[#123F27]/8 flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#687269]">
            {normalizedQuery ? t('search.refineSearch') : t('search.popularSearches')}
          </span>
          {SUGGESTED_QUERIES.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => setQuery(chip)}
              className="px-3 py-1 rounded-full text-xs font-medium bg-white border border-[#123F27]/12 text-[#123F27] hover:bg-[#EAF3DF] transition-colors"
            >
              {tr(chip)}
            </button>
          ))}
        </div>

        <div className="p-4 sm:p-6 max-h-[70vh] overflow-y-auto space-y-6">
          {!productsLoading && totalMatches === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-[#123F27]/10">
              <p className="text-sm font-medium text-[#202820]">
                {t('search.noMatches', { query })}
              </p>
              <p className="text-xs text-[#687269] mt-1">
                {t('search.noMatchesHint')}
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="mt-4 px-4 py-2 rounded-full bg-[#123F27] text-white text-xs font-semibold"
              >
                {t('search.showFeatured')}
              </button>
            </div>
          ) : (
            <>
              {(productsLoading || results.products.length > 0) && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#123F27]">
                      <ShoppingBag className="w-4 h-4 text-[#D9B65D]" />
                      <span>
                        {t('search.productsHeading', { count: productsLoading ? '...' : results.products.length })}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleNavigate('/products')}
                      className="text-xs font-semibold text-[#4D8B38] hover:underline flex items-center gap-1"
                    >
                      <span>{t('search.shopAll')}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {results.products.map((prod) => (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => handleNavigate(`/products/${prod.slug}`)}
                        className="flex items-center gap-3 p-3 rounded-2xl bg-white border border-[#123F27]/10 hover:border-[#4D8B38] hover:shadow-sm transition-all text-left group"
                      >
                        {prod.images[0] ? (
                          <img
                            src={resolveMediaUrl(prod.images[0])}
                            alt={prod.name}
                            className="w-14 h-14 rounded-xl object-cover shrink-0 bg-[#FAF8EF]"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-xl shrink-0 bg-[#FAF8EF]" />
                        )}
                        <div className="min-w-0 flex-1">
                          <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#EAF3DF] text-[#123F27]">
                            {tr(prod.category_name)}
                          </span>
                          <div className="font-semibold text-sm text-[#123F27] truncate mt-0.5 group-hover:text-[#4D8B38]">
                            {tr(prod.name)}
                          </div>
                          <div className="text-xs text-[#687269]">
                            {t('common.from')} {formatINR(prod.min_price)} • {prod.default_pack_size || ''}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {results.produce.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#123F27]">
                      <Sprout className="w-4 h-4 text-[#4D8B38]" />
                      <span>{t('search.produceHeading', { count: results.produce.length })}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleNavigate('/services/live-catalog')}
                      className="text-xs font-semibold text-[#4D8B38] hover:underline flex items-center gap-1"
                    >
                      <span>{t('search.openCatalog')}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {results.produce.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          handleNavigate(
                            `/services/live-catalog?crop=${encodeURIComponent(item.crop_category)}`
                          )
                        }
                        className="flex flex-col justify-between p-3 rounded-2xl bg-[#EAF3DF]/50 border border-[#4D8B38]/20 hover:bg-[#EAF3DF] transition-all text-left"
                      >
                        <div className="flex items-center gap-2.5">
                          <img
                            src={resolveMediaUrl(item.photos[0]?.url)}
                            alt={item.crop_name}
                            className="w-12 h-12 rounded-xl object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold text-[#123F27] uppercase">
                              {item.listing_code} • {tr(item.availability)}
                            </div>
                            <div className="text-xs font-bold text-[#202820] truncate">
                              {tr(item.crop_name)}
                            </div>
                          </div>
                        </div>
                        <div className="mt-2 pt-2 border-t border-[#123F27]/10 flex items-center justify-between text-[11px] text-[#687269]">
                          <span className="inline-flex items-center gap-1 truncate">
                            <MapPin className="w-3 h-3 text-[#4D8B38]" />
                            {item.district}, {item.state}
                          </span>
                          <span className="font-semibold text-[#123F27] shrink-0">
                            {tr('MOQ:')} {item.moq}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {results.articles.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#123F27]">
                      <BookOpen className="w-4 h-4 text-[#123F27]" />
                      <span>{t('search.articlesHeading', { count: results.articles.length })}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleNavigate('/blog')}
                      className="text-xs font-semibold text-[#4D8B38] hover:underline flex items-center gap-1"
                    >
                      <span>{t('search.allArticles')}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="space-y-2">
                    {results.articles.map((art) => (
                      <button
                        key={art.id}
                        type="button"
                        onClick={() => handleNavigate(`/blog/${art.slug}`)}
                        className="w-full flex items-center gap-3 p-3 rounded-2xl bg-white border border-[#123F27]/10 hover:border-[#4D8B38] text-left transition-all"
                      >
                        {art.cover_image ? (
                          <img
                            src={resolveMediaUrl(art.cover_image)}
                            alt={art.title}
                            className="w-14 h-12 rounded-xl object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-14 h-12 rounded-xl bg-[#EAF3DF] flex items-center justify-center shrink-0">
                            <BookOpen className="w-4 h-4 text-[#4D8B38]" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#4D8B38]">
                            {tr(art.category)} • {art.read_time}
                          </div>
                          <div className="text-sm font-semibold text-[#123F27] truncate">
                            {tr(art.title)}
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#687269] shrink-0" />
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
