import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  Target,
  Eye,
  HeartHandshake,
  ShieldCheck,
  Building2,
  ShoppingBag,
  ArrowRight,
  Truck,
  Check,
} from 'lucide-react';
import heroFarmerImg from '../assets/generated/hero-farmer.jpg';
import farmerSupportImg from '../assets/generated/service-farmer-support.jpg';
import farmBusinessImg from '../assets/generated/service-farm-business.jpg';
import farmFamilyImg from '../assets/generated/service-farm-family.jpg';
import ctaFarmlandImg from '../assets/generated/cta-farmland-banner.jpg';
import { useTranslatedList, useTranslation } from '../i18n';

const SUPPLY_CHAIN_STEPS = [
  {
    title: 'Origin Onboarding',
    desc: 'Individual farmers, FPOs, mills, and SHGs record variety, location, and stock readiness.',
    icon: Sprout,
  },
  {
    title: 'Sample & Moisture Check',
    desc: 'Lot verification photos, moisture ranges, and broken/kernel notes are checked clearly.',
    icon: ShieldCheck,
  },
  {
    title: 'Direct Buyer Match',
    desc: 'Hotels, retailers, processors, and wholesalers inquire directly with transparent specs.',
    icon: HeartHandshake,
  },
  {
    title: 'Coordinated Dispatch',
    desc: 'Clean bag or crate packing moved straight from origin hubs to buyer destinations.',
    icon: Truck,
  },
];

export const AboutPage: React.FC = () => {
  const { t } = useTranslation();
  const tr = useTranslatedList([
    'About DorReach Farms • From Farm. For You.',
    'Supporting Farmers. Connecting Businesses. Delivering Pure Food.',
    'DorReach brings farmers, primary mills, food businesses, and everyday households closer together through transparent direct agricultural trade and our own curated natural food collection.',
    '02 • Our Story',
    'Born to Close the Gap Between Harvest and Table',
    'Indian farmers cultivate extraordinary crops every season, yet fragmented intermediaries often erode fair farm-gate earnings while obscuring origin quality for buyers.',
    'DorReach was created with one clear purpose: build practical trust across agriculture. By combining structured farmer produce discovery with small-batch natural household foods, we make direct sourcing understandable, respectful, and reliable.',
    '03 • Our Mission',
    'Our Mission',
    'To enable farmers, FPOs, primary mills, and women self-help groups to showcase verified produce directly to genuine buyers with zero commission barriers — while crafting pure, minimally processed natural foods for families.',
    '04 • Our Vision',
    'Our Vision',
    'A fairer, healthier Indian agricultural ecosystem where growers earn transparently for quality cultivation, food businesses source reliably without middleman distortion, and families trust every ingredient on their table.',
    '05 • Why DorReach',
    'One Brand, Two Distinct & Complementary Divisions',
    'We clearly separate our agricultural B2B supply facilitation from our own curated retail food brand so neither side is ever confused.',
    'Division 1 — DorReach Services',
    'Farmer Support & Agricultural Trading',
    'Helps farmers, FPOs, primary mills, sortex units, and women SHGs list bulk crop lots (rice, tomatoes, vegetables, fruits, pulses, groundnut, spices) and connect directly with bulk buyers.',
    'Explore Live Catalog',
    'Division 2 — DorReach Own Products',
    'Pure Natural Retail Pantry Collection',
    'Our own packaged retail foods crafted in small batches: Farm Fresh Honey, Traditional Desi Cow Ghee, Sun-Dried Red Chilli, Cold-Pressed Natural Oils, Turmeric, and Whole Spices.',
    'Shop DorReach Products',
    '06 • Our Agricultural Supply Chain',
    'Transparent Flow Without Speculative Middlemen',
    ...SUPPLY_CHAIN_STEPS.flatMap((step) => [step.title, step.desc]),
    '07 • Helping Farmers',
    'Helping Farmers',
    'We reject mandi commission agents and give growers six-language specification visibility, clear sample photography, and direct buyer discovery at zero listing commission.',
    '08 • Connecting Businesses',
    'Connecting Businesses',
    'Restaurants, supermarkets, mills, and food processors review verified moisture, broken %, MOQ, and harvest timing before requesting landed quotes and sample videos.',
    '09 • Bringing Quality Products',
    'Bringing Quality Products',
    'Through DorReach Own Products, households enjoy pure multi-flora honey, bilona cow ghee, stemless red chilli, turmeric, and cold-pressed oils free from artificial shortcuts.',
    '10 • Partner or Shop with DorReach',
    'Experience Direct Supply & Pure Natural Food',
  ]);
  return (
    <div className="bg-[#FAF8EF] min-h-screen">
      {/* 1. HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#EAF3DF] via-[#F4F8EC] to-[#FAF8EF] border-b border-[#123F27]/10 py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#4D8B38]/25 text-[#123F27] text-xs font-bold uppercase tracking-wider">
              <Sprout className="w-3.5 h-3.5 text-[#4D8B38]" />
              <span>{tr('About DorReach Farms • From Farm. For You.')}</span>
            </span>
            <h1 className="font-serif-display text-3xl sm:text-5xl font-bold text-[#123F27] leading-tight">
              {tr('Supporting Farmers. Connecting Businesses. Delivering Pure Food.')}
            </h1>
            <p className="text-sm sm:text-base text-[#687269] leading-relaxed max-w-2xl">
              {tr('DorReach brings farmers, primary mills, food businesses, and everyday households closer together through transparent direct agricultural trade and our own curated natural food collection.')}
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="rounded-3xl overflow-hidden border border-[#123F27]/15 shadow-md aspect-[4/3]">
              <img
                src={farmerSupportImg}
                alt="Smiling Indian farmer standing in a lush green crop field"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
        {/* 2. OUR STORY */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 order-2 lg:order-1">
            <div className="rounded-3xl overflow-hidden border border-[#123F27]/15 shadow-sm aspect-[4/3]">
              <img
                src={heroFarmerImg}
                alt="Indian farmer harvesting golden rice paddy"
                className="w-full h-full object-cover object-right"
                decoding="async"
              />
            </div>
          </div>
          <div className="lg:col-span-7 order-1 lg:order-2 space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
              {tr('02 • Our Story')}
            </span>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#123F27]">
              {tr('Born to Close the Gap Between Harvest and Table')}
            </h2>
            <p className="text-sm sm:text-base text-[#202820] leading-relaxed">
              {tr('Indian farmers cultivate extraordinary crops every season, yet fragmented intermediaries often erode fair farm-gate earnings while obscuring origin quality for buyers.')}
            </p>
            <p className="text-sm text-[#687269] leading-relaxed">
              {tr('DorReach was created with one clear purpose: build practical trust across agriculture. By combining structured farmer produce discovery with small-batch natural household foods, we make direct sourcing understandable, respectful, and reliable.')}
            </p>
          </div>
        </section>

        {/* 3. OUR MISSION & 4. OUR VISION */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl p-8 border border-[#123F27]/12 shadow-2xs space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#EAF3DF] text-[#4D8B38] flex items-center justify-center">
              <Target className="w-6 h-6" />
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
              {tr('03 • Our Mission')}
            </div>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
              {tr('Our Mission')}
            </h2>
            <p className="text-sm text-[#687269] leading-relaxed">
              {tr('To enable farmers, FPOs, primary mills, and women self-help groups to showcase verified produce directly to genuine buyers with zero commission barriers — while crafting pure, minimally processed natural foods for families.')}
            </p>
          </div>

          <div className="bg-white rounded-3xl p-8 border border-[#123F27]/12 shadow-2xs space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FAF8EF] border border-[#D9B65D]/40 text-[#123F27] flex items-center justify-center">
              <Eye className="w-6 h-6 text-[#D9B65D]" />
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
              {tr('04 • Our Vision')}
            </div>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
              {tr('Our Vision')}
            </h2>
            <p className="text-sm text-[#687269] leading-relaxed">
              {tr('A fairer, healthier Indian agricultural ecosystem where growers earn transparently for quality cultivation, food businesses source reliably without middleman distortion, and families trust every ingredient on their table.')}
            </p>
          </div>
        </section>

        {/* 5. WHY DORREACH */}
        <section className="bg-[#EAF3DF]/65 rounded-3xl p-8 sm:p-10 border border-[#4D8B38]/20 space-y-6">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
              {tr('05 • Why DorReach')}
            </span>
            <h2 className="font-serif-display text-3xl font-bold text-[#123F27] mt-1">
              {tr('One Brand, Two Distinct & Complementary Divisions')}
            </h2>
            <p className="text-xs sm:text-sm text-[#687269] mt-2">
              {tr('We clearly separate our agricultural B2B supply facilitation from our own curated retail food brand so neither side is ever confused.')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-[#123F27]/12 space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EAF3DF] text-[#123F27] text-xs font-bold">
                <Building2 className="w-3.5 h-3.5 text-[#4D8B38]" />
                <span>{tr('Division 1 — DorReach Services')}</span>
              </div>
              <h3 className="font-serif-display text-xl font-bold text-[#123F27]">
                {tr('Farmer Support & Agricultural Trading')}
              </h3>
              <p className="text-xs sm:text-sm text-[#687269] leading-relaxed">
                {tr('Helps farmers, FPOs, primary mills, sortex units, and women SHGs list bulk crop lots (rice, tomatoes, vegetables, fruits, pulses, groundnut, spices) and connect directly with bulk buyers.')}
              </p>
              <Link
                to="/services/live-catalog"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123F27] hover:text-[#4D8B38]"
              >
                <span>{tr('Explore Live Catalog')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-[#123F27]/12 space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF8EF] border border-[#D9B65D]/40 text-[#123F27] text-xs font-bold">
                <ShoppingBag className="w-3.5 h-3.5 text-[#D9B65D]" />
                <span>{tr('Division 2 — DorReach Own Products')}</span>
              </div>
              <h3 className="font-serif-display text-xl font-bold text-[#123F27]">
                {tr('Pure Natural Retail Pantry Collection')}
              </h3>
              <p className="text-xs sm:text-sm text-[#687269] leading-relaxed">
                {tr('Our own packaged retail foods crafted in small batches: Farm Fresh Honey, Traditional Desi Cow Ghee, Sun-Dried Red Chilli, Cold-Pressed Natural Oils, Turmeric, and Whole Spices.')}
              </p>
              <Link
                to="/products"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123F27] hover:text-[#4D8B38]"
              >
                <span>{tr('Shop DorReach Products')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* 6. OUR AGRICULTURAL SUPPLY CHAIN */}
        <section className="space-y-6">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
              {tr('06 • Our Agricultural Supply Chain')}
            </span>
            <h2 className="font-serif-display text-3xl font-bold text-[#123F27] mt-1">
              {tr('Transparent Flow Without Speculative Middlemen')}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {SUPPLY_CHAIN_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="bg-white rounded-3xl p-6 border border-[#123F27]/12 space-y-2.5"
                >
                  <span className="w-10 h-10 rounded-xl bg-[#EAF3DF] text-[#4D8B38] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </span>
                  <h3 className="text-base font-bold text-[#123F27]">{tr(step.title)}</h3>
                  <p className="text-xs text-[#687269] leading-relaxed">{tr(step.desc)}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 7. HELPING FARMERS, 8. CONNECTING BUSINESSES, 9. BRINGING QUALITY PRODUCTS */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 7. Helping Farmers */}
          <div className="bg-white rounded-3xl overflow-hidden border border-[#123F27]/12 shadow-2xs flex flex-col">
            <img
              src={farmerSupportImg}
              alt="Helping farmers access direct markets"
              className="h-48 w-full object-cover"
              decoding="async"
            />
            <div className="p-6 space-y-2.5 flex-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#4D8B38]">
                {tr('07 • Helping Farmers')}
              </span>
              <h3 className="font-serif-display text-2xl font-bold text-[#123F27]">
                {tr('Helping Farmers')}
              </h3>
              <p className="text-xs sm:text-sm text-[#687269] leading-relaxed">
                {tr('We reject mandi commission agents and give growers six-language specification visibility, clear sample photography, and direct buyer discovery at zero listing commission.')}
              </p>
            </div>
          </div>

          {/* 8. Connecting Businesses */}
          <div className="bg-white rounded-3xl overflow-hidden border border-[#123F27]/12 shadow-2xs flex flex-col">
            <img
              src={farmBusinessImg}
              alt="Connecting businesses with clean agricultural sacks"
              className="h-48 w-full object-cover"
              decoding="async"
            />
            <div className="p-6 space-y-2.5 flex-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#4D8B38]">
                {tr('08 • Connecting Businesses')}
              </span>
              <h3 className="font-serif-display text-2xl font-bold text-[#123F27]">
                {tr('Connecting Businesses')}
              </h3>
              <p className="text-xs sm:text-sm text-[#687269] leading-relaxed">
                {tr('Restaurants, supermarkets, mills, and food processors review verified moisture, broken %, MOQ, and harvest timing before requesting landed quotes and sample videos.')}
              </p>
            </div>
          </div>

          {/* 9. Bringing Quality Products */}
          <div className="bg-white rounded-3xl overflow-hidden border border-[#123F27]/12 shadow-2xs flex flex-col">
            <img
              src={farmFamilyImg}
              alt="Bringing fresh natural products to families"
              className="h-48 w-full object-cover"
              decoding="async"
            />
            <div className="p-6 space-y-2.5 flex-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#4D8B38]">
                {tr('09 • Bringing Quality Products')}
              </span>
              <h3 className="font-serif-display text-2xl font-bold text-[#123F27]">
                {tr('Bringing Quality Products')}
              </h3>
              <p className="text-xs sm:text-sm text-[#687269] leading-relaxed">
                {tr('Through DorReach Own Products, households enjoy pure multi-flora honey, bilona cow ghee, stemless red chilli, turmeric, and cold-pressed oils free from artificial shortcuts.')}
              </p>
            </div>
          </div>
        </section>

        {/* 10. FINAL CTA */}
        <section className="relative rounded-3xl overflow-hidden shadow-md border border-[#123F27]/15">
          <img
            src={ctaFarmlandImg}
            alt="Sunlit green farmland landscape"
            className="absolute inset-0 w-full h-full object-cover"
            decoding="async"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(11,48,29,0.94) 0%, rgba(18,63,39,0.85) 60%, rgba(18,63,39,0.5) 100%)',
            }}
          />
          <div className="relative z-10 p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D9B65D] uppercase tracking-wider">
                <Check className="w-4 h-4" />
                <span>{tr('10 • Partner or Shop with DorReach')}</span>
              </div>
              <h2 className="font-serif-display text-2xl sm:text-4xl font-bold text-white">
                {tr('Experience Direct Supply & Pure Natural Food')}
              </h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/services/live-catalog"
                className="px-6 py-3 rounded-full bg-[#FAF8EF] text-[#123F27] text-xs sm:text-sm font-bold hover:bg-white transition-colors"
              >
                {t('home.exploreServices')}
              </Link>
              <Link
                to="/products"
                className="px-6 py-3 rounded-full bg-[#D9B65D] text-[#202820] text-xs sm:text-sm font-bold hover:bg-[#c9a54d] transition-colors"
              >
                {t('home.shopProducts')}
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
