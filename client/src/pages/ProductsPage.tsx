import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Sparkles, ShieldCheck, Leaf, ArrowRight } from 'lucide-react';
import { OwnProductCard } from '../components/products/OwnProductCard';
import { useCategories, useProducts } from '../features/catalog/hooks/useCatalog';
import type { ProductSortOption } from '../features/catalog/types';
import { EmptyState, ErrorBanner, Loader, Pagination, Button } from '../shared/components';
import { useTranslatedList, useTranslation } from '../i18n';

interface ProductsPageProps {
  initialCategory?: string;
}

export const ProductsPage: React.FC<ProductsPageProps> = ({ initialCategory = 'all' }) => {
  const { t } = useTranslation();
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || 'all');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sort, setSort] = useState<ProductSortOption>('featured');
  const [page, setPage] = useState(1);

  const { categories } = useCategories();

  useEffect(() => {
    setSelectedCategory(initialCategory || 'all');
    setPage(1);
  }, [initialCategory]);

  // Debounce search input slightly for smoother API requests
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const { products, meta, isLoading, error, reload } = useProducts({
    category: selectedCategory === 'all' ? undefined : selectedCategory,
    search: searchQuery || undefined,
    sort,
    page,
    limit: 12,
  });

  const activeCategoryObj = categories.find(
    (c) => c.slug === selectedCategory || c.name.toLowerCase() === selectedCategory.toLowerCase()
  );

  const tr = useTranslatedList(categories.map((c) => c.name));

  const pageHeading =
    selectedCategory === 'natural-oils'
      ? t('products.headingOils')
      : selectedCategory === 'spices'
        ? t('products.headingSpices')
        : activeCategoryObj
          ? tr(activeCategoryObj.name)
          : t('products.headingAll');

  return (
    <div className="bg-[#FAF8EF] min-h-screen pb-20">
      {/* Page Hero */}
      <section className="bg-gradient-to-br from-[#EAF3DF] via-[#F4F8EC] to-[#FAF8EF] border-b border-[#123F27]/10 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#4D8B38]/25 text-[#123F27] text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-[#D9B65D]" />
                <span>{t('products.collectionBadge')}</span>
              </span>
              <h1 className="font-serif-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#123F27]">
                {pageHeading}
              </h1>
              <p className="text-sm sm:text-base text-[#687269] leading-relaxed">
                {t('products.subheading')}
              </p>
            </div>

            <div className="bg-white/90 rounded-2xl p-4 border border-[#123F27]/12 max-w-sm text-xs text-[#687269] space-y-1">
              <div className="font-bold text-[#123F27] flex items-center gap-1.5">
                <Leaf className="w-3.5 h-3.5 text-[#4D8B38]" />
                <span>{t('products.bulkTitle')}</span>
              </div>
              <p>
                {t('products.bulkDesc')}{' '}
                <Link to="/services/live-catalog" className="font-bold text-[#123F27] underline">
                  {t('navbar.services.liveCatalog')}
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        <div className="bg-white rounded-3xl p-4 border border-[#123F27]/12 shadow-2xs space-y-3">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap pb-0.5 sm:pb-0">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setPage(1);
                }}
                className={`px-3.5 sm:px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-[#123F27] text-white'
                    : 'bg-[#FAF8EF] text-[#202820] hover:bg-[#EAF3DF]'
                }`}
              >
                {t('products.allProducts')}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  id={`products-filter-${cat.slug}`}
                  onClick={() => {
                    setSelectedCategory(cat.slug);
                    setPage(1);
                  }}
                  className={`px-3.5 sm:px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    selectedCategory === cat.slug
                      ? 'bg-[#123F27] text-white'
                      : 'bg-[#FAF8EF] text-[#202820] hover:bg-[#EAF3DF]'
                  }`}
                >
                  {tr(cat.name)}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-[#687269] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t('products.searchPlaceholder')}
                className="w-full pl-10 pr-4 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs text-[#202820] focus:border-[#4D8B38] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[#123F27]/8 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-[#687269] font-medium">{t('products.sortBy')}</span>
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as ProductSortOption);
                  setPage(1);
                }}
                className="px-3 py-1.5 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs font-semibold text-[#123F27] focus:border-[#4D8B38] focus:outline-none"
              >
                <option value="featured">{t('products.sortFeatured')}</option>
                <option value="newest">{t('products.sortNewest')}</option>
                <option value="price_asc">{t('products.sortPriceAsc')}</option>
                <option value="price_desc">{t('products.sortPriceDesc')}</option>
                <option value="name_asc">{t('products.sortNameAsc')}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Flagship Spotlight Links (Honey, Ghee, Red Chilli) */}
        {selectedCategory === 'all' && !searchQuery && page === 1 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                label: t('products.spotHoneyLabel'),
                title: t('products.spotHoneyTitle'),
                to: '/products/honey',
                desc: t('products.spotHoneyDesc'),
              },
              {
                label: t('products.spotGheeLabel'),
                title: t('products.spotGheeTitle'),
                to: '/products/ghee',
                desc: t('products.spotGheeDesc'),
              },
              {
                label: t('products.spotChilliLabel'),
                title: t('products.spotChilliTitle'),
                to: '/products/red-chilli',
                desc: t('products.spotChilliDesc'),
              },
            ].map((spot) => (
              <Link
                key={spot.to}
                to={spot.to}
                className="bg-[#EAF3DF]/70 hover:bg-[#EAF3DF] rounded-2xl p-4 border border-[#4D8B38]/25 flex items-center justify-between gap-3 transition-colors group"
              >
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#4D8B38]">
                    {spot.label}
                  </span>
                  <div className="font-serif-display text-lg font-bold text-[#123F27]">
                    {spot.title}
                  </div>
                  <div className="text-xs text-[#687269]">{spot.desc}</div>
                </div>
                <span className="w-9 h-9 rounded-full bg-white text-[#123F27] flex items-center justify-center shrink-0 group-hover:bg-[#123F27] group-hover:text-white transition-colors">
                  <ArrowRight className="w-4 h-4" />
                </span>
              </Link>
            ))}
          </div>
        )}

        {/* States & Product Grid */}
        {error ? (
          <ErrorBanner
            title={t('products.couldNotLoad')}
            message={error}
            action={
              <Button variant="outline" size="sm" onClick={reload}>
                {t('common.retry')}
              </Button>
            }
          />
        ) : isLoading ? (
          <Loader label={t('products.loadingProducts')} />
        ) : products.length === 0 ? (
          <EmptyState
            title={t('products.emptyTitle')}
            description={t('products.emptyDesc')}
            action={
              <Button
                size="sm"
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchInput('');
                  setSearchQuery('');
                  setPage(1);
                }}
              >
                {t('products.showAll')}
              </Button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((prod) => (
                <OwnProductCard key={prod.id} product={prod} />
              ))}
            </div>
            <Pagination meta={meta} onPageChange={(nextPage) => setPage(nextPage)} />
          </>
        )}

        {/* Purity Promise Strip */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#123F27]/12 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-start gap-4 max-w-2xl">
            <div className="w-12 h-12 rounded-2xl bg-[#EAF3DF] text-[#4D8B38] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
                {t('products.purityTitle')}
              </h2>
              <p className="text-xs sm:text-sm text-[#687269] mt-1 leading-relaxed">
                {t('products.purityDesc')}
              </p>
            </div>
          </div>
          <Link
            to="/quality-promise"
            className="shrink-0 px-5 py-3 rounded-full bg-[#EAF3DF] hover:bg-[#123F27] text-[#123F27] hover:text-white text-xs font-bold transition-colors"
          >
            {t('products.readQuality')}
          </Link>
        </div>
      </div>
    </div>
  );
};
