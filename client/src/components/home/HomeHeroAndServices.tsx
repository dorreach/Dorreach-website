import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Sprout,
  Handshake,
  ShieldCheck,
  Truck,
  ShoppingBasket,
  Warehouse,
  Check,
  MapPin,
  Droplets,
  Sun,
} from 'lucide-react';
import heroFarmerImg from '../../assets/generated/hero-farmer.jpg';
import { HOME_SERVICES } from '../../data/siteContent';
import { HOME_CATALOG_PREVIEW } from '../../data/liveCatalog';
import { useProducts } from '../../features/catalog/hooks/useCatalog';
import { resolveMediaUrl } from '../../shared/api/http';
import { formatINR } from '../../shared/utils/format';
import { Loader } from '../../shared/components';
import { useTranslatedList, useTranslation } from '../../i18n';

export const HomeHeroAndServices: React.FC = () => {
  const { t } = useTranslation();
  const { products: featuredProducts, isLoading: featuredLoading, error: featuredError } = useProducts({
    featured: true,
    limit: 4,
    sort: 'featured',
  });

  const trustStripItems = [
    { label: t('home.trust.farmers'), sub: t('home.trust.farmersSub'), icon: Sprout },
    { label: t('home.trust.fairPrices'), sub: t('home.trust.fairPricesSub'), icon: Handshake },
    { label: t('home.trust.quality'), sub: t('home.trust.qualitySub'), icon: ShieldCheck },
    { label: t('home.trust.direct'), sub: t('home.trust.directSub'), icon: Truck },
  ];

  const tr = useTranslatedList([
    ...HOME_SERVICES.flatMap((s) => [s.title, s.description, s.ctaLabel]),
    ...featuredProducts.flatMap((p) => [p.name, p.category_name, p.short_description]),
    ...HOME_CATALOG_PREVIEW.flatMap((c) => [c.category, c.cropName, c.variety, c.badge, c.metric]),
    'Honey',
    'Ghee',
    'Live Catalog',
  ]);

  return (
    <>
      {/* SECTION 1 — HERO */}
      <section className="relative overflow-hidden bg-[#FAF8EF]">
        {/* Mobile Editorial Hero (< md) — clean centered app-style look matching reference */}
        <div className="md:hidden px-4 pt-6 pb-8 text-center space-y-5 bg-gradient-to-b from-[#FAF8EF] via-[#F7F4E7] to-[#FAF8EF]">
          {/* Decorative gold divider with center diamond */}
          <div className="flex items-center justify-center gap-3 max-w-[180px] mx-auto">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#D9B65D]" />
            <span className="w-2 h-2 rotate-45 bg-[#123F27]" />
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#D9B65D]" />
          </div>

          <div className="space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#4D8B38] leading-snug px-2">
              {t('home.badge')}
            </p>
            <h1 className="font-serif-display text-[30px] sm:text-4xl font-bold text-[#123F27] leading-[1.12] tracking-tight px-1">
              {t('home.heroTitle')}
            </h1>
            <p className="text-[13.5px] italic text-[#4D5A4E] leading-relaxed max-w-[300px] mx-auto">
              {t('home.heroSubtitle')}
            </p>
          </div>

          {/* 3-Column Quick Category Icon Grid with hairline dividers */}
          <div className="grid grid-cols-3 pt-1 max-w-[320px] mx-auto">
            <Link
              to="/products/honey"
              className="flex flex-col items-center gap-1.5 px-2 py-2 border-r border-[#123F27]/12 group"
            >
              <Droplets className="w-6 h-6 text-[#123F27] stroke-[1.5] group-hover:text-[#4D8B38]" />
              <span className="text-[11.5px] font-semibold text-[#123F27] leading-tight">
                {tr('Honey')}
              </span>
            </Link>
            <Link
              to="/products/ghee"
              className="flex flex-col items-center gap-1.5 px-2 py-2 border-r border-[#123F27]/12 group"
            >
              <Sun className="w-6 h-6 text-[#123F27] stroke-[1.5] group-hover:text-[#4D8B38]" />
              <span className="text-[11.5px] font-semibold text-[#123F27] leading-tight">
                {tr('Ghee')}
              </span>
            </Link>
            <Link
              to="/services/live-catalog"
              className="flex flex-col items-center gap-1.5 px-2 py-2 group"
            >
              <Sprout className="w-6 h-6 text-[#123F27] stroke-[1.5] group-hover:text-[#4D8B38]" />
              <span className="text-[11.5px] font-semibold text-[#123F27] leading-tight">
                {tr('Live Catalog')}
              </span>
            </Link>
          </div>

          {/* Compact Primary CTAs */}
          <div className="flex items-center justify-center gap-2.5 pt-1 flex-wrap">
            <Link
              to="/products"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#123F27] text-white text-xs font-semibold shadow-sm active:scale-[0.98]"
            >
              <span>{t('home.shopProducts')}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#D9B65D]" />
            </Link>
            <Link
              to="/services/live-catalog"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white text-[#123F27] border border-[#123F27]/20 text-xs font-semibold shadow-2xs active:scale-[0.98]"
            >
              <span>{t('home.exploreServices')}</span>
            </Link>
          </div>

          {/* Farmer Hero Banner Card */}
          <div className="relative rounded-3xl overflow-hidden border border-[#123F27]/15 shadow-sm aspect-[16/10] max-w-md mx-auto">
            <img
              src={heroFarmerImg}
              alt="Smiling Indian farmer holding freshly harvested rice paddy stalks in lush green field"
              className="w-full h-full object-cover object-[75%_center]"
            />
            <div className="absolute bottom-2.5 left-2.5 bg-white/92 backdrop-blur-xs px-3 py-1 rounded-xl border border-[#123F27]/10">
              <span className="font-script-accent text-base font-bold text-[#123F27]">
                {t('home.scriptNote')}
              </span>
            </div>
          </div>
        </div>

        {/* Desktop / Tablet Hero (md+) — preserved */}
        <div className="hidden md:flex relative min-h-[500px] lg:min-h-[600px] items-center">
          <img
            src={heroFarmerImg}
            alt="Smiling Indian farmer holding freshly harvested rice paddy stalks in lush green field"
            className="absolute inset-0 w-full h-full object-cover object-right"
            fetchPriority="high"
            decoding="sync"
          />

          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(95deg, rgba(250,248,239,0.98) 0%, rgba(250,248,239,0.93) 44%, rgba(250,248,239,0.48) 70%, rgba(250,248,239,0.08) 100%)',
            }}
          />

          <div className="relative z-10 max-w-7xl mx-auto w-full px-6 lg:px-8 py-16 lg:pb-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8">
              <div className="lg:col-span-7 space-y-5 max-w-xl">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EAF3DF] border border-[#4D8B38]/30 text-[#123F27] text-xs font-semibold shadow-2xs">
                  <span className="w-4 h-4 rounded-full bg-[#4D8B38] text-white flex items-center justify-center">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                  <span>{t('home.badge')}</span>
                </div>

                <h1 className="font-serif-display text-5xl lg:text-[54px] font-bold text-[#123F27] leading-[1.08] tracking-tight">
                  {t('home.heroTitle')}
                </h1>

                <p className="text-lg font-semibold text-[#202820] leading-snug">
                  {t('home.heroSubtitle')}
                </p>

                <p className="text-[15px] text-[#687269] leading-relaxed max-w-lg">
                  {t('home.heroDesc')}
                </p>

                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  <Link
                    to="/services/live-catalog"
                    id="hero-explore-services-btn"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#123F27] hover:bg-[#0B301D] text-white text-sm font-semibold shadow-md hover:shadow-lg transition-all active:scale-[0.98]"
                  >
                    <span>{t('home.exploreServices')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <Link
                    to="/products"
                    id="hero-shop-products-btn"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/95 hover:bg-white text-[#123F27] border border-[#123F27]/25 text-sm font-semibold shadow-xs hover:border-[#123F27] transition-all active:scale-[0.98]"
                  >
                    <span>{t('home.shopProducts')}</span>
                  </Link>
                </div>
              </div>

              <div className="hidden lg:flex lg:col-span-5 justify-end items-end self-end pb-2">
                <div className="bg-white/85 backdrop-blur-xs px-5 py-3 rounded-2xl border border-[#123F27]/10 shadow-xs text-right -rotate-1">
                  <p className="font-script-accent text-2xl xl:text-3xl font-bold text-[#123F27] leading-tight">
                    {t('home.scriptNote')}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="absolute bottom-0 inset-x-0 pointer-events-none overflow-hidden leading-none">
            <svg
              viewBox="0 0 1440 56"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full h-10 md:h-12"
              preserveAspectRatio="none"
            >
              <path d="M0 56V26C320 -4 1120 -4 1440 26V56H0Z" fill="#FAF8EF" />
            </svg>
          </div>
        </div>

        {/* Hero Trust Strip */}
        <div className="bg-[#FAF8EF] border-b border-[#123F27]/10 pb-8 pt-2">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-[#EAF3DF]/70 border border-[#4D8B38]/20 rounded-2xl px-4 py-4 sm:px-8 sm:py-5 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {trustStripItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-center gap-3 lg:justify-center lg:border-r lg:last:border-r-0 lg:border-[#123F27]/10 lg:pr-4"
                  >
                    <span className="w-10 h-10 rounded-full bg-white text-[#123F27] border border-[#4D8B38]/25 flex items-center justify-center shrink-0 shadow-2xs">
                      <Icon className="w-5 h-5 text-[#4D8B38]" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-[#123F27] leading-tight">
                        {item.label}
                      </div>
                      <div className="text-[11px] text-[#687269] truncate">{item.sub}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2 — OUR SERVICES */}
      <section id="our-services" className="py-14 sm:py-20 bg-[#FAF8EF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
            <h2 className="section-heading-rule font-serif-display text-3xl sm:text-4xl font-bold text-[#123F27]">
              <span>{t('home.servicesTitle')}</span>
            </h2>
            <p className="text-sm sm:text-base text-[#687269] mt-2">
              {t('home.servicesSubtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {HOME_SERVICES.map((service) => {
              const Icon =
                service.iconName === 'basket'
                  ? ShoppingBasket
                  : service.iconName === 'warehouse'
                    ? Warehouse
                    : Sprout;

              return (
                <div
                  key={service.id}
                  id={`service-card-${service.id}`}
                  className="group relative rounded-3xl bg-gradient-to-br from-[#F4F8EC] to-[#EAF3DF] border border-[#4D8B38]/20 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div className="relative h-48 sm:h-52 overflow-hidden">
                    <img
                      src={service.image}
                      alt={service.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#EAF3DF] via-transparent to-transparent" />
                    <div className="absolute top-4 left-4 w-11 h-11 rounded-full bg-white/95 border border-[#4D8B38]/30 text-[#123F27] flex items-center justify-center shadow-sm">
                      <Icon className="w-5 h-5 text-[#4D8B38]" />
                    </div>
                  </div>

                  <div className="p-6 pt-2 flex-1 flex flex-col justify-between space-y-5">
                    <div className="space-y-2">
                      <h3 className="font-serif-display text-xl sm:text-2xl font-bold text-[#123F27]">
                        {tr(service.title)}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#687269] leading-relaxed">
                        {tr(service.description)}
                      </p>
                    </div>

                    <Link
                      to={service.to}
                      className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#123F27] hover:text-[#4D8B38] transition-colors group/link"
                    >
                      <span className="underline underline-offset-4 decoration-[#4D8B38]/50">
                        {tr(service.ctaLabel)}
                      </span>
                      <ArrowRight className="w-4 h-4 group-hover/link:translate-x-1 transition-transform" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3 — OUR PRODUCTS (LIVE FROM MONGODB API) */}
      <section id="our-products" className="py-14 sm:py-20 bg-white border-y border-[#123F27]/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-[#4D8B38] bg-[#EAF3DF] px-3 py-1 rounded-full mb-2">
                {t('home.productsBadge')}
              </span>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#123F27]">
                {t('home.productsTitle')}
              </h2>
              <p className="text-sm sm:text-base text-[#687269] mt-1">
                {t('home.productsSubtitle')}
              </p>
            </div>

            <Link
              to="/products"
              id="home-view-all-products-btn"
              className="self-start sm:self-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FAF8EF] hover:bg-[#EAF3DF] border border-[#123F27]/20 text-xs sm:text-sm font-semibold text-[#123F27] transition-colors"
            >
              <span>{t('home.viewAllProducts')}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {featuredLoading ? (
            <Loader label={t('home.loadingFeatured')} />
          ) : featuredError || featuredProducts.length === 0 ? (
            <div className="rounded-3xl bg-[#FAF8EF] border border-[#123F27]/12 p-8 text-center space-y-3">
              <p className="text-sm text-[#687269]">
                {featuredError || t('home.noFeatured')}
              </p>
              <Link
                to="/products"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123F27] underline"
              >
                {t('home.browseAll')}
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
              {featuredProducts.map((item) => (
                <Link
                  key={item.id}
                  to={`/products/${item.slug}`}
                  className="group relative rounded-2xl sm:rounded-3xl overflow-hidden bg-[#FAF8EF] border border-[#123F27]/12 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#FAF8EF]">
                    {item.images[0] && (
                      <img
                        src={resolveMediaUrl(item.images[0])}
                        alt={item.name}
                        className={`w-full h-full ${
                          item.slug === 'honey' ? 'object-contain' : 'object-cover'
                        } group-hover:scale-105 transition-transform duration-500`}
                        loading="lazy"
                      />
                    )}
                    <span className="absolute top-2 left-2 sm:top-3 sm:left-3 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-white/95 backdrop-blur-xs text-[10px] sm:text-[11px] font-bold text-[#123F27] shadow-2xs">
                      {t('common.from')} {formatINR(item.min_price)}
                    </span>
                  </div>

                  <div className="p-3 sm:p-5 bg-white flex-1 flex flex-col justify-between gap-2 sm:gap-3">
                    <div>
                      <div className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#4D8B38] truncate">
                        {tr(item.category_name)}
                      </div>
                      <h3 className="font-serif-display text-sm sm:text-xl font-bold text-[#123F27] mt-0.5 line-clamp-2 leading-snug">
                        {tr(item.name)}
                      </h3>
                      <p className="hidden sm:block text-xs text-[#687269] mt-1.5 line-clamp-2 leading-relaxed">
                        {tr(item.short_description)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#123F27]/8">
                      <span className="text-[11px] sm:text-xs font-bold text-[#123F27] group-hover:text-[#4D8B38] transition-colors truncate">
                        {t('home.viewProduct')}
                      </span>
                      <span className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-[#123F27] group-hover:bg-[#4D8B38] text-white flex items-center justify-center transition-colors shrink-0">
                        <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 4 — LIVE PRODUCE CATALOG PREVIEW (Untouched farmer-support preview) */}
      <section id="live-produce-preview" className="py-14 sm:py-20 bg-[#FAF8EF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-[#123F27] bg-[#EAF3DF] px-3 py-1 rounded-full mb-2">
                {t('home.produceBadge')}
              </span>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#123F27]">
                {t('home.produceTitle')}
              </h2>
              <p className="text-sm sm:text-base text-[#687269] mt-1">
                {t('home.produceSubtitle')}
              </p>
            </div>

            <Link
              to="/services/live-catalog"
              id="home-browse-live-catalog-btn"
              className="self-start sm:self-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-[#EAF3DF] border border-[#123F27]/20 text-xs sm:text-sm font-semibold text-[#123F27] transition-colors shadow-2xs"
            >
              <span>{t('home.browseLiveCatalog')}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {HOME_CATALOG_PREVIEW.map((crop) => (
              <Link
                key={crop.category}
                to={`/services/live-catalog?crop=${encodeURIComponent(crop.category)}`}
                className="group bg-white rounded-2xl border border-[#123F27]/12 overflow-hidden shadow-2xs hover:shadow-md hover:border-[#4D8B38]/40 transition-all flex flex-col"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-[#EAF3DF]/40">
                  <img
                    src={crop.image}
                    alt={`${crop.category} — ${crop.cropName}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  <span
                    className={`absolute top-2 left-2 px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold shadow-2xs ${
                      crop.badge === 'Fresh Stock'
                        ? 'bg-[#4D8B38] text-white'
                        : 'bg-[#D9B65D] text-[#202820]'
                    }`}
                  >
                    {tr(crop.badge)}
                  </span>
                </div>

                <div className="p-2.5 sm:p-3.5 flex-1 flex flex-col justify-between space-y-2 bg-[#FAF8EF]/65">
                  <div>
                    <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#4D8B38] truncate">
                      {tr(crop.category)}
                    </div>
                    <h3 className="text-xs sm:text-sm font-bold text-[#123F27] leading-snug mt-0.5 line-clamp-2">
                      {tr(crop.cropName)}
                    </h3>
                    <div className="text-[10px] sm:text-[11px] text-[#687269] mt-0.5 truncate">{tr(crop.variety)}</div>
                  </div>

                  <div className="pt-2 border-t border-[#123F27]/10 space-y-1">
                    <div className="flex items-center gap-1 text-[11px] text-[#202820] font-medium">
                      <MapPin className="w-3 h-3 text-[#4D8B38] shrink-0" />
                      <span className="truncate">{crop.location}</span>
                    </div>
                    <div className="text-[10px] text-[#687269]">{tr(crop.metric)}</div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};
