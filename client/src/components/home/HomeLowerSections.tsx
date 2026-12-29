import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  ShieldCheck,
  Truck,
  Sun,
  Users,
  Scale,
  CheckCircle2,
  HeartHandshake,
  Tractor,
  Leaf,
  Building2,
  Map,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Quote,
} from 'lucide-react';
import {
  HOW_DORREACH_WORKS,
  WHY_CHOOSE_DORREACH,
  IMPACT_PLACEHOLDERS,
  DEMO_TESTIMONIALS,
} from '../../data/siteContent';
import impactSeedlingImg from '../../assets/generated/impact-seedling-hands.jpg';
import ctaFarmlandImg from '../../assets/generated/cta-farmland-banner.jpg';
import { useTranslatedList, useTranslation } from '../../i18n';

export const HomeLowerSections: React.FC = () => {
  const { t } = useTranslation();
  const [testimonialIndex, setTestimonialIndex] = useState(0);

  const tr = useTranslatedList([
    ...HOW_DORREACH_WORKS.flatMap((i) => [i.title, i.subtitle, i.description]),
    ...WHY_CHOOSE_DORREACH.flatMap((c) => [c.title, c.description]),
    ...IMPACT_PLACEHOLDERS.flatMap((m) => [m.value, m.label, m.sublabel]),
    ...DEMO_TESTIMONIALS.flatMap((d) => [d.roleBadge, d.quote]),
  ]);

  const totalTestimonials = DEMO_TESTIMONIALS.length;
  const visibleTestimonials = [0, 1, 2].map(
    (offset) => DEMO_TESTIMONIALS[(testimonialIndex + offset) % totalTestimonials]
  );

  const handlePrevTestimonial = () => {
    setTestimonialIndex((cur) => (cur - 1 + totalTestimonials) % totalTestimonials);
  };

  const handleNextTestimonial = () => {
    setTestimonialIndex((cur) => (cur + 1) % totalTestimonials);
  };

  return (
    <>
      {/* SECTION 5 — HOW DORREACH WORKS */}
      <section id="how-dorreach-works" className="py-14 sm:py-20 bg-white border-y border-[#123F27]/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="section-heading-rule font-serif-display text-3xl sm:text-4xl font-bold text-[#123F27]">
              <span>{t('home.howTitle')}</span>
            </h2>
            <p className="text-sm sm:text-base text-[#687269] mt-2">
              {t('home.howSubtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative">
            {HOW_DORREACH_WORKS.map((item, idx) => {
              const Icon =
                item.iconName === 'sprout'
                  ? Sprout
                  : item.iconName === 'shield'
                    ? ShieldCheck
                    : item.iconName === 'truck'
                      ? Truck
                      : Sun;

              return (
                <div
                  key={item.step}
                  className="relative bg-[#FAF8EF] rounded-3xl p-6 border border-[#123F27]/12 shadow-2xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="w-11 h-11 rounded-2xl bg-[#EAF3DF] text-[#123F27] flex items-center justify-center">
                        <Icon className="w-5 h-5 text-[#4D8B38]" />
                      </span>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white text-[#123F27] border border-[#123F27]/12">
                        {t('home.stepLabel', { step: item.step })}
                      </span>
                    </div>
                    <h3 className="font-serif-display text-xl font-bold text-[#123F27]">
                      {tr(item.title)}
                    </h3>
                    <div className="text-xs font-semibold text-[#4D8B38] mt-1">
                      {tr(item.subtitle)}
                    </div>
                    <p className="text-xs sm:text-sm text-[#687269] mt-2.5 leading-relaxed">
                      {tr(item.description)}
                    </p>
                  </div>

                  {idx < HOW_DORREACH_WORKS.length - 1 && (
                    <div className="hidden lg:flex absolute -right-4 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white border border-[#123F27]/15 shadow-xs items-center justify-center text-[#123F27]">
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 6 — WHY CHOOSE DORREACH? */}
      <section id="why-dorreach" className="py-14 sm:py-20 bg-[#FAF8EF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="section-heading-rule font-serif-display text-3xl sm:text-4xl font-bold text-[#123F27]">
              <span>{t('home.whyTitle')}</span>
            </h2>
            <p className="text-sm sm:text-base text-[#687269] mt-2">
              {t('home.whySubtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {WHY_CHOOSE_DORREACH.map((card) => {
              const Icon =
                card.iconName === 'users'
                  ? Users
                  : card.iconName === 'scale'
                    ? Scale
                    : card.iconName === 'check'
                      ? CheckCircle2
                      : HeartHandshake;

              return (
                <div
                  key={card.title}
                  className="bg-white rounded-3xl p-6 border border-[#123F27]/10 shadow-2xs hover:shadow-md transition-all space-y-3"
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#EAF3DF] text-[#123F27] flex items-center justify-center">
                    <Icon className="w-6 h-6 text-[#4D8B38]" />
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-[#123F27]">
                    {tr(card.title)}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#687269] leading-relaxed">
                    {tr(card.description)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 7 — OUR IMPACT */}
      <section id="our-impact" className="py-10 sm:py-16 bg-[#FAF8EF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl overflow-hidden bg-gradient-to-br from-[#EEF5E4] to-[#EAF3DF] border border-[#4D8B38]/20 shadow-sm grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-8 p-6 sm:p-10 flex flex-col justify-between gap-6">
              <div>
                <span className="inline-block px-3 py-1 rounded-full bg-white text-[#123F27] text-[11px] font-bold uppercase tracking-wider border border-[#4D8B38]/20">
                  {t('home.impactBadge')}
                </span>
                <h2 className="font-serif-display text-2xl sm:text-4xl font-bold text-[#123F27] mt-3">
                  {t('home.impactTitle')}
                </h2>
                <p className="text-xs sm:text-sm text-[#687269] mt-2 max-w-2xl">
                  {t('home.impactSubtitle')}
                </p>
              </div>

              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                {IMPACT_PLACEHOLDERS.map((metric) => {
                  const Icon =
                    metric.iconName === 'tractor'
                      ? Tractor
                      : metric.iconName === 'leaf'
                        ? Leaf
                        : metric.iconName === 'building'
                          ? Building2
                          : Map;

                  return (
                    <div
                      key={metric.label}
                      className="bg-white/90 rounded-2xl p-3 sm:p-4 border border-[#123F27]/10 space-y-1 sm:space-y-1.5 min-w-0"
                    >
                      <Icon className="w-6 h-6 text-[#4D8B38]" />
                      <div className="font-serif-display text-lg font-bold text-[#123F27]">
                        {tr(metric.value)}
                      </div>
                      <div className="text-xs font-bold text-[#202820]">{tr(metric.label)}</div>
                      <div className="text-[11px] text-[#687269]">{tr(metric.sublabel)}</div>
                    </div>
                  );
                })}
              </div>

              <p className="text-[11px] text-[#687269] italic">
                {t('home.impactNote')}
              </p>
            </div>

            <div className="lg:col-span-4 relative aspect-[16/10] lg:aspect-auto lg:min-h-[240px] bg-[#123F27]/10 overflow-hidden">
              <img
                src={impactSeedlingImg}
                alt="Farmer hands cradling a young green crop seedling in rich dark soil"
                className="w-full h-full object-cover"
                decoding="async"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#EAF3DF]/60 via-transparent to-transparent hidden lg:block pointer-events-none" />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 8 — TESTIMONIALS */}
      <section id="testimonials" className="py-14 sm:py-20 bg-white border-y border-[#123F27]/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-[#4D8B38] bg-[#EAF3DF] px-3 py-1 rounded-full mb-2">
                {t('home.testimonialsBadge')}
              </span>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#123F27]">
                {t('home.testimonialsTitle')}
              </h2>
              <p className="text-xs sm:text-sm text-[#687269] mt-1">
                {t('home.testimonialsSubtitle')}
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                id="testimonial-prev-btn"
                onClick={handlePrevTestimonial}
                aria-label="Previous testimonial"
                className="w-10 h-10 rounded-full bg-[#FAF8EF] hover:bg-[#EAF3DF] border border-[#123F27]/15 text-[#123F27] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1.5 px-1">
                {DEMO_TESTIMONIALS.map((t, idx) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-label={`Show testimonial set starting at ${t.name}`}
                    onClick={() => setTestimonialIndex(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      testimonialIndex === idx ? 'w-5 bg-[#123F27]' : 'w-2 bg-[#123F27]/25'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                id="testimonial-next-btn"
                onClick={handleNextTestimonial}
                aria-label="Next testimonial"
                className="w-10 h-10 rounded-full bg-[#FAF8EF] hover:bg-[#EAF3DF] border border-[#123F27]/15 text-[#123F27] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {visibleTestimonials.map((item) => (
              <article
                key={item.id}
                className="bg-[#FAF8EF] rounded-3xl p-6 border border-[#123F27]/12 shadow-2xs flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 rounded-full bg-[#EAF3DF] text-[#123F27] text-xs font-bold">
                      {tr(item.roleBadge)}
                    </span>
                    <Quote className="w-5 h-5 text-[#D9B65D]" />
                  </div>
                  <p className="text-sm text-[#202820] leading-relaxed italic">
                    &ldquo;{tr(item.quote)}&rdquo;
                  </p>
                </div>

                <div className="pt-4 border-t border-[#123F27]/10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-[#123F27] text-white font-bold text-xs flex items-center justify-center shrink-0">
                      {item.initials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#123F27] truncate">{item.name}</div>
                      <div className="text-xs text-[#687269] truncate">{item.location}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-medium text-[#687269] bg-white px-2 py-0.5 rounded-full border border-[#123F27]/10 shrink-0">
                    {t('home.sampleDemo')}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 9 — FINAL CTA */}
      <section id="final-cta" className="py-12 sm:py-16 bg-[#FAF8EF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative rounded-3xl overflow-hidden shadow-lg border border-[#123F27]/15">
            <img
              src={ctaFarmlandImg}
              alt="Lush green agricultural fields under morning sunlight"
              className="absolute inset-0 w-full h-full object-cover"
              loading="lazy"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(90deg, rgba(11,48,29,0.94) 0%, rgba(18,63,39,0.86) 58%, rgba(18,63,39,0.45) 100%)',
              }}
            />

            <div className="relative z-10 p-8 sm:p-12 lg:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[#EAF3DF] text-xs font-semibold backdrop-blur-xs">
                  <Leaf className="w-3.5 h-3.5 text-[#D9B65D]" />
                  <span>{t('brand.tagline')}</span>
                </span>
                <h2 className="font-serif-display text-2xl sm:text-4xl font-bold text-white leading-tight">
                  {t('home.finalCtaTitle')}
                </h2>
                <p className="text-xs sm:text-sm text-[#EAF3DF]/85 max-w-xl">
                  {t('home.finalCtaDesc')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  to="/services/live-catalog"
                  id="final-cta-services-btn"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#FAF8EF] hover:bg-white text-[#123F27] text-xs sm:text-sm font-bold shadow-md transition-all"
                >
                  <span>{t('home.exploreServices')}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/products"
                  id="final-cta-products-btn"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#D9B65D] hover:bg-[#c9a54d] text-[#202820] text-xs sm:text-sm font-bold shadow-md transition-all"
                >
                  <span>{t('home.shopProducts')}</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
