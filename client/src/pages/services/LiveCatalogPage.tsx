import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Link, useSearchParams } from 'react-router-dom';
import {
  SlidersHorizontal,
  X,
  MapPin,
  Scale,
  Package,
  Droplets,
  Building2,
  ZoomIn,
  ArrowRight,
  RotateCcw,
  PlusCircle,
} from 'lucide-react';
import { catalogCmsApi } from '../../admin/catalog/api';
import type { CatalogListing } from '../../admin/catalog/types';
import { resolveMediaUrl } from '../../shared/api/http';
import { CatalogLanguageCode, ProduceListing } from '../../types/frontend';
import { ProduceLightbox } from '../../components/services/ProduceLightbox';
import { ErrorBanner, Loader } from '../../shared/components';
import { useTranslatedList, useTranslation } from '../../i18n';

const READINESS_OPTIONS = [
  'All',
  'Ready for Dispatch',
  'Sortex Ready',
  'Harvesting This Week',
  'Harvesting Next Month',
];

const PURPOSE_OPTIONS = [
  'All',
  'Hotels & Catering',
  'Retailers & Supermarkets',
  'Wholesalers & Bulk',
  'Processors & Mills',
];

const CROP_CATEGORIES = [
  'All',
  'Rice',
  'Tomatoes',
  'Vegetables',
  'Fruits',
  'Pulses',
  'Groundnut',
  'Spices',
];

const QUALITY_PROCESSING_OPTIONS = [
  'All',
  'Sortex Cleaned',
  'Raw / Unpolished',
  'Farm Graded',
  'Sun Dried',
  'Fresh Harvest',
];

function toLightboxListing(item: CatalogListing): ProduceListing {
  const photos = item.photos.map((p) => ({
    url: resolveMediaUrl(p.url),
    caption: p.caption,
    verificationNote: p.verification_note,
  }));
  const fallbackPhoto = { url: '', caption: '', verificationNote: '' };
  const enBlock = item.translations.en || {
    title: item.crop_name,
    variety_label: item.variety,
    summary: '',
    quality_note: '',
    processing_note: '',
  };
  const mapBlock = (b?: typeof enBlock) => {
    const src = b || enBlock;
    return {
      title: src.title,
      varietyLabel: src.variety_label,
      summary: src.summary,
      qualityNote: src.quality_note,
      processingNote: src.processing_note,
    };
  };
  return {
    id: item.id,
    listingCode: item.listing_code,
    availability: item.availability,
    readinessStatus: item.readiness_status,
    supplierType: item.supplier_type as ProduceListing['supplierType'],
    cropCategory: item.crop_category,
    cropName: item.crop_name,
    variety: item.variety,
    businessUse: item.business_use,
    qualityProcessing: item.quality_processing,
    moisturePercent: item.moisture_percent,
    brokenOrKernelCount: item.broken_or_kernel_count,
    bagSize: item.bag_size,
    totalQuantity: item.total_quantity,
    moq: item.moq,
    village: item.village,
    mandal: item.mandal,
    district: item.district,
    state: item.state,
    harvestWindow: item.harvest_window,
    photos: [photos[0] || fallbackPhoto, photos[1] || photos[0] || fallbackPhoto],
    translations: {
      en: mapBlock(item.translations.en),
      hi: mapBlock(item.translations.hi),
      te: mapBlock(item.translations.te),
      ta: mapBlock(item.translations.ta),
      ml: mapBlock(item.translations.ml),
      kn: mapBlock(item.translations.kn),
    },
  };
}

export const LiveCatalogPage: React.FC = () => {
  const { t, language } = useTranslation();
  const [searchParams] = useSearchParams();
  const initialCropParam = searchParams.get('crop') || 'All';

  const [availabilityTab, setAvailabilityTab] = useState<'Fresh Stock' | 'Upcoming Harvest' | 'All'>('All');
  const selectedLang: CatalogLanguageCode = language;

  // Buyer Filters
  const [readiness, setReadiness] = useState('All');
  const [businessPurpose, setBusinessPurpose] = useState('All');
  const [cropCategory, setCropCategory] = useState(
    CROP_CATEGORIES.includes(initialCropParam) ? initialCropParam : 'All'
  );
  const [qualityProcessing, setQualityProcessing] = useState('All');
  const [stateFilter, setStateFilter] = useState('All');
  const [districtFilter, setDistrictFilter] = useState('All');

  // API state
  const [listings, setListings] = useState<CatalogListing[]>([]);
  const [availableStates, setAvailableStates] = useState<string[]>(['All']);
  const [availableDistricts, setAvailableDistricts] = useState<string[]>(['All']);
  const [totalActive, setTotalActive] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileFiltersOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileFiltersOpen]);
  const [lightboxState, setLightboxState] = useState<{
    listing: ProduceListing | null;
    index: number;
  }>({ listing: null, index: 0 });

  useEffect(() => {
    const param = searchParams.get('crop');
    if (param && CROP_CATEGORIES.includes(param)) {
      setCropCategory(param);
    }
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    catalogCmsApi
      .getPublicFilters(stateFilter)
      .then((f) => {
        if (!active) return;
        setAvailableStates(['All', ...f.states]);
        setAvailableDistricts(['All', ...f.districts]);
        setTotalActive(f.total_active);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [stateFilter]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    catalogCmsApi
      .listPublic({
        availability: availabilityTab === 'All' ? undefined : availabilityTab,
        readiness_status: readiness === 'All' ? undefined : readiness,
        business_purpose: businessPurpose === 'All' ? undefined : businessPurpose,
        crop_category: cropCategory === 'All' ? undefined : cropCategory,
        quality_processing: qualityProcessing === 'All' ? undefined : qualityProcessing,
        state: stateFilter === 'All' ? undefined : stateFilter,
        district: districtFilter === 'All' ? undefined : districtFilter,
        limit: 50,
      })
      .then((res) => {
        if (active) setListings(res.items);
      })
      .catch(() => {
        if (active) setError('Unable to load live produce catalog right now.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [availabilityTab, readiness, businessPurpose, cropCategory, qualityProcessing, stateFilter, districtFilter]);

  const resetAllFilters = () => {
    setAvailabilityTab('All');
    setReadiness('All');
    setBusinessPurpose('All');
    setCropCategory('All');
    setQualityProcessing('All');
    setStateFilter('All');
    setDistrictFilter('All');
  };

  const activeFilterCount = [
    readiness !== 'All',
    businessPurpose !== 'All',
    cropCategory !== 'All',
    qualityProcessing !== 'All',
    stateFilter !== 'All',
    districtFilter !== 'All',
  ].filter(Boolean).length;

  const translateOption = useTranslatedList(
    useMemo(
      () => [
        ...READINESS_OPTIONS,
        ...PURPOSE_OPTIONS,
        ...CROP_CATEGORIES,
        ...QUALITY_PROCESSING_OPTIONS,
        'DorReach Agricultural Supply • Direct Listings',
        'Showing',
        'produce listings',
        'Unable to load live produce catalog right now.',
        ...listings.flatMap((l) => [
          l.crop_name,
          l.crop_category,
          l.quality_processing,
          l.supplier_type,
          l.readiness_status,
          l.availability,
          l.variety,
          l.business_use,
          l.translations.en?.title || '',
          l.translations.en?.variety_label || '',
          l.translations.en?.summary || '',
          l.translations.en?.quality_note || '',
          l.translations.en?.processing_note || '',
        ]),
      ],
      [listings]
    )
  );

  const renderFilterControls = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-[#123F27] uppercase tracking-wider">
          {t('liveCatalog.buyerFilters')}
        </h2>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#4D8B38] hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{t('liveCatalog.resetFilters', { count: activeFilterCount })}</span>
          </button>
        )}
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#202820] mb-1.5">
          {t('liveCatalog.readinessStatus')}
        </label>
        <select
          aria-label={t('liveCatalog.readinessStatus')}
          value={readiness}
          onChange={(e) => setReadiness(e.target.value)}
          className="w-full rounded-xl border border-[#123F27]/15 bg-[#FAF8EF] px-3 py-2 text-xs text-[#202820] focus:border-[#4D8B38] focus:outline-none"
        >
          {READINESS_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt === 'All' ? t('common.all') : translateOption(opt)}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#202820] mb-1.5">
          {t('liveCatalog.businessPurpose')}
        </label>
        <select
          aria-label={t('liveCatalog.businessPurpose')}
          value={businessPurpose}
          onChange={(e) => setBusinessPurpose(e.target.value)}
          className="w-full rounded-xl border border-[#123F27]/15 bg-[#FAF8EF] px-3 py-2 text-xs text-[#202820] focus:border-[#4D8B38] focus:outline-none"
        >
          {PURPOSE_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt === 'All' ? t('common.all') : translateOption(opt)}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#202820] mb-1.5">
          {t('liveCatalog.cropCategory')}
        </label>
        <div className="flex flex-wrap gap-1.5">
          {CROP_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCropCategory(cat)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                cropCategory === cat
                  ? 'bg-[#123F27] text-white'
                  : 'bg-[#FAF8EF] text-[#202820] border border-[#123F27]/12 hover:bg-[#EAF3DF]'
              }`}
            >
              {cat === 'All' ? t('common.all') : translateOption(cat)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#202820] mb-1.5">
          {t('liveCatalog.qualityProcessing')}
        </label>
        <select
          aria-label={t('liveCatalog.qualityProcessing')}
          value={qualityProcessing}
          onChange={(e) => setQualityProcessing(e.target.value)}
          className="w-full rounded-xl border border-[#123F27]/15 bg-[#FAF8EF] px-3 py-2 text-xs text-[#202820] focus:border-[#4D8B38] focus:outline-none"
        >
          {QUALITY_PROCESSING_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt === 'All' ? t('common.all') : translateOption(opt)}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#202820] mb-1.5">
          {t('liveCatalog.state')}
        </label>
        <select
          aria-label={t('liveCatalog.state')}
          value={stateFilter}
          onChange={(e) => {
            setStateFilter(e.target.value);
            setDistrictFilter('All');
          }}
          className="w-full rounded-xl border border-[#123F27]/15 bg-[#FAF8EF] px-3 py-2 text-xs text-[#202820] focus:border-[#4D8B38] focus:outline-none"
        >
          {availableStates.map((st) => (
            <option key={st} value={st}>
              {st === 'All' ? t('common.all') : st}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#202820] mb-1.5">
          {t('liveCatalog.district')}
        </label>
        <select
          aria-label={t('liveCatalog.district')}
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value)}
          className="w-full rounded-xl border border-[#123F27]/15 bg-[#FAF8EF] px-3 py-2 text-xs text-[#202820] focus:border-[#4D8B38] focus:outline-none"
        >
          {availableDistricts.map((dist) => (
            <option key={dist} value={dist}>
              {dist === 'All' ? t('common.all') : dist}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  return (
    <div className="bg-[#FAF8EF] min-h-screen pb-20">
      <section className="bg-gradient-to-br from-[#EAF3DF] via-[#F4F8EC] to-[#FAF8EF] border-b border-[#123F27]/10 py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl space-y-2">
              <span className="inline-block px-3 py-1 rounded-full bg-white border border-[#4D8B38]/25 text-[#123F27] text-xs font-bold uppercase tracking-wider">
                {translateOption('DorReach Agricultural Supply • Direct Listings')}
              </span>
              <h1 className="font-serif-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#123F27] leading-tight">
                {t('liveCatalog.title')}
              </h1>
              <p className="text-sm sm:text-base text-[#687269] leading-relaxed">
                {t('liveCatalog.subtitle')}
              </p>
            </div>

            <Link
              to="/services/buyer-inquiry"
              id="catalog-custom-requirement-btn"
              className="self-start lg:self-auto inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#123F27] hover:bg-[#0B301D] text-white text-xs sm:text-sm font-bold shadow-sm transition-all shrink-0"
            >
              <PlusCircle className="w-4 h-4 text-[#D9B65D]" />
              <span>{t('liveCatalog.postRequirement')}</span>
            </Link>
          </div>

          <div className="bg-white rounded-2xl p-3 sm:p-4 border border-[#123F27]/12 shadow-2xs flex flex-wrap items-center gap-2">
            <button
              type="button"
              id="tab-fresh-stock"
              onClick={() => setAvailabilityTab('Fresh Stock')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                availabilityTab === 'Fresh Stock'
                  ? 'bg-[#123F27] text-white shadow-2xs'
                  : 'bg-[#FAF8EF] text-[#202820] hover:bg-[#EAF3DF]'
              }`}
            >
              {t('liveCatalog.freshReadyStock')}
            </button>
            <button
              type="button"
              id="tab-upcoming-harvests"
              onClick={() => setAvailabilityTab('Upcoming Harvest')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                availabilityTab === 'Upcoming Harvest'
                  ? 'bg-[#D9B65D] text-[#202820] shadow-2xs'
                  : 'bg-[#FAF8EF] text-[#202820] hover:bg-[#EAF3DF]'
              }`}
            >
              {t('liveCatalog.upcomingHarvests')}
            </button>
            <button
              type="button"
              id="tab-all-stock"
              onClick={() => setAvailabilityTab('All')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                availabilityTab === 'All'
                  ? 'bg-[#4D8B38] text-white shadow-2xs'
                  : 'bg-[#FAF8EF] text-[#202820] hover:bg-[#EAF3DF]'
              }`}
            >
              {t('liveCatalog.allLots', { count: totalActive || listings.length })}
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="flex items-center justify-between lg:hidden mb-5">
          <div className="text-xs font-semibold text-[#687269]">
            {translateOption('Showing')} {listings.length} {translateOption('produce listings')}
          </div>
          <button
            type="button"
            id="mobile-catalog-filter-btn"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#123F27]/20 text-xs font-bold text-[#123F27] shadow-2xs"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#4D8B38]" />
            <span>{t('liveCatalog.filters')} {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}</span>
          </button>
        </div>

        <div className="flex flex-col lg:flex-row gap-8 items-start">
          <aside className="hidden lg:block w-72 shrink-0 sticky top-24 bg-white rounded-3xl p-5 border border-[#123F27]/12 shadow-2xs">
            {renderFilterControls()}
          </aside>

          <div className="flex-1 min-w-0 space-y-6 w-full">
            <div className="hidden lg:flex items-center justify-between text-xs text-[#687269]">
              <span>{translateOption('Showing')} {listings.length} {translateOption('produce listings')}</span>
              <span>{t('liveCatalog.clickToZoom')}</span>
            </div>

            {error && <ErrorBanner message={translateOption(error)} />}

            {isLoading ? (
              <Loader label={t('common.loading')} />
            ) : listings.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 border border-[#123F27]/12 text-center space-y-3">
                <h3 className="font-serif-display text-xl font-bold text-[#123F27]">
                  {t('liveCatalog.noMatchTitle')}
                </h3>
                <p className="text-xs sm:text-sm text-[#687269] max-w-md mx-auto">
                  {t('liveCatalog.noMatchDesc')}
                </p>
                <div className="pt-2 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="px-5 py-2.5 rounded-full bg-[#EAF3DF] text-[#123F27] text-xs font-bold cursor-pointer"
                  >
                    {t('liveCatalog.resetAllFilters')}
                  </button>
                  <Link
                    to="/services/buyer-inquiry"
                    className="px-5 py-2.5 rounded-full bg-[#123F27] text-white text-xs font-bold"
                  >
                    {t('liveCatalog.postRequirement')}
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {listings.map((item) => {
                  const directSpec = item.translations[selectedLang];
                  const enSpec = item.translations.en;
                  const specTitle = directSpec?.title || translateOption(enSpec?.title || item.crop_name);
                  const specVariety = directSpec?.variety_label || translateOption(enSpec?.variety_label || item.variety);
                  const specSummary = directSpec?.summary || translateOption(enSpec?.summary || '');
                  const specQuality = directSpec?.quality_note || translateOption(enSpec?.quality_note || '');
                  const specProcessing = directSpec?.processing_note || translateOption(enSpec?.processing_note || '');

                  return (
                    <article
                      key={item.id}
                      id={`produce-card-${item.listing_code}`}
                      className="bg-white rounded-3xl border border-[#123F27]/12 shadow-2xs hover:shadow-md transition-all overflow-hidden"
                    >
                      <div className="px-5 py-3.5 bg-[#EAF3DF]/55 border-b border-[#123F27]/10 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#123F27] bg-white px-2.5 py-0.5 rounded-full border border-[#123F27]/15">
                            {item.listing_code}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              item.availability === 'Fresh Stock'
                                ? 'bg-[#4D8B38] text-white'
                                : 'bg-[#D9B65D] text-[#202820]'
                            }`}
                          >
                            {translateOption(item.availability)}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white text-[#123F27] border border-[#123F27]/12">
                            {translateOption(item.supplier_type)}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#FAF8EF] text-[#687269]">
                            {translateOption(item.readiness_status)}
                          </span>
                        </div>

                        <div className="text-xs font-semibold text-[#123F27] flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#4D8B38]" />
                          <span>
                            {item.village ? `${item.village}, ` : ''}
                            {item.mandal ? `${item.mandal}, ` : ''}
                            {item.district} ({item.state})
                          </span>
                        </div>
                      </div>

                      <div className="p-5 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                        <div className="xl:col-span-8 space-y-4">
                          <div>
                            <div className="text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
                              {translateOption(item.crop_category)} • {translateOption(item.quality_processing)}
                            </div>
                            <h2 className="font-serif-display text-2xl font-bold text-[#123F27] mt-0.5">
                              {translateOption(item.crop_name)}
                            </h2>
                            <div className="text-xs sm:text-sm text-[#687269] mt-0.5">
                              {t('liveCatalog.variety')} <strong className="text-[#202820]">{translateOption(item.variety)}</strong> • {t('liveCatalog.businessUse')}{' '}
                              <strong className="text-[#202820]">{translateOption(item.business_use)}</strong>
                            </div>
                          </div>

                          <div
                            lang={selectedLang}
                            className="rounded-2xl p-4 bg-[#FAF8EF] border border-[#123F27]/12 space-y-1.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#123F27]">{specTitle}</span>
                              {specVariety && (
                                <span className="text-[11px] font-semibold text-[#4D8B38] bg-[#EAF3DF] px-2.5 py-0.5 rounded-full">
                                  {specVariety}
                                </span>
                              )}
                            </div>
                            <p className="text-xs sm:text-sm text-[#202820] leading-relaxed">
                              {specSummary}
                            </p>
                            <div className="pt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#687269]">
                              {specQuality && <span>• {specQuality}</span>}
                              {specProcessing && <span>• {specProcessing}</span>}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                            <div className="p-2.5 rounded-xl bg-white border border-[#123F27]/10">
                              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase text-[#687269]">
                                <Droplets className="w-3 h-3 text-[#4D8B38]" />
                                <span>{t('liveCatalog.moisture')}</span>
                              </div>
                              <div className="text-xs font-bold text-[#123F27] mt-1">
                                {item.moisture_percent}
                              </div>
                            </div>
                            <div className="p-2.5 rounded-xl bg-white border border-[#123F27]/10">
                              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase text-[#687269]">
                                <Scale className="w-3 h-3 text-[#4D8B38]" />
                                <span>{t('liveCatalog.brokenKernel')}</span>
                              </div>
                              <div className="text-xs font-bold text-[#123F27] mt-1">
                                {item.broken_or_kernel_count || '—'}
                              </div>
                            </div>
                            <div className="p-2.5 rounded-xl bg-white border border-[#123F27]/10">
                              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase text-[#687269]">
                                <Package className="w-3 h-3 text-[#4D8B38]" />
                                <span>{t('liveCatalog.bagSize')}</span>
                              </div>
                              <div className="text-xs font-bold text-[#123F27] mt-1">
                                {item.bag_size}
                              </div>
                            </div>
                            <div className="p-2.5 rounded-xl bg-white border border-[#123F27]/10">
                              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase text-[#687269]">
                                <Building2 className="w-3 h-3 text-[#4D8B38]" />
                                <span>{t('liveCatalog.totalQty')}</span>
                              </div>
                              <div className="text-xs font-bold text-[#123F27] mt-1">
                                {item.total_quantity}
                              </div>
                            </div>
                            <div className="p-2.5 rounded-xl bg-white border border-[#123F27]/10 col-span-2 sm:col-span-1">
                              <div className="text-[10px] font-semibold uppercase text-[#687269]">
                                {t('liveCatalog.moq')}
                              </div>
                              <div className="text-xs font-bold text-[#123F27] mt-1">
                                {item.moq}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="xl:col-span-4 space-y-3">
                          <div className="grid grid-cols-2 gap-2.5">
                            {item.photos.map((photo, pIdx) => (
                              <button
                                key={`${photo.url}-${pIdx}`}
                                type="button"
                                onClick={() =>
                                  setLightboxState({ listing: toLightboxListing(item), index: pIdx })
                                }
                                className="group relative aspect-[4/3] rounded-2xl overflow-hidden border border-[#123F27]/15 bg-[#FAF8EF] cursor-pointer text-left"
                              >
                                <img
                                  src={resolveMediaUrl(photo.url)}
                                  alt={photo.caption}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  loading="lazy"
                                />
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center">
                                  <span className="opacity-0 group-hover:opacity-100 transition-opacity w-8 h-8 rounded-full bg-white text-[#123F27] flex items-center justify-center shadow-sm">
                                    <ZoomIn className="w-4 h-4" />
                                  </span>
                                </div>
                                <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full bg-black/65 text-white text-[10px] font-medium">
                                  {t('liveCatalog.sample', { num: pIdx + 1 })}
                                </span>
                              </button>
                            ))}
                          </div>

                          <div className="text-[11px] text-[#687269] flex items-center justify-between px-1">
                            <span>{item.harvest_window}</span>
                            <span className="font-semibold text-[#123F27]">{t('liveCatalog.clickPhotoZoom')}</span>
                          </div>

                          <Link
                            to={`/services/buyer-inquiry?listing=${encodeURIComponent(
                              item.listing_code
                            )}&crop=${encodeURIComponent(item.crop_name)}`}
                            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#123F27] hover:bg-[#0B301D] text-white text-xs font-bold shadow-xs transition-all"
                          >
                            <span>{t('liveCatalog.enquireQuote')}</span>
                            <ArrowRight className="w-4 h-4" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {mobileFiltersOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="lg:hidden fixed inset-0 z-[90] h-dvh bg-[#0B301D]/60 backdrop-blur-xs flex justify-start"
            onClick={() => setMobileFiltersOpen(false)}
          >
            <div
              className="w-80 max-w-[85vw] bg-white h-dvh p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] overflow-y-auto shadow-2xl space-y-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#123F27]/10">
                <span className="font-serif-display text-lg font-bold text-[#123F27]">
                  {t('liveCatalog.filterProduce')}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label={t('common.close')}
                  className="w-8 h-8 rounded-full bg-[#EAF3DF] text-[#123F27] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {renderFilterControls()}
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full py-3 rounded-full bg-[#123F27] text-white text-xs font-bold"
              >
                {t('liveCatalog.showListings', { count: listings.length })}
              </button>
            </div>
          </div>,
          document.body
        )}

      <ProduceLightbox
        listing={lightboxState.listing}
        photoIndex={lightboxState.index}
        onChangeIndex={(nextIndex) =>
          setLightboxState((prev) => ({ ...prev, index: nextIndex }))
        }
        onClose={() => setLightboxState({ listing: null, index: 0 })}
      />
    </div>
  );
};
