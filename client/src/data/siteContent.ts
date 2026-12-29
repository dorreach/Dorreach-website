import { SupplierType } from '../types/frontend';
import serviceFarmFamilyImg from '../assets/generated/service-farm-family.jpg';
import serviceFarmBusinessImg from '../assets/generated/service-farm-business.jpg';
import serviceFarmerSupportImg from '../assets/generated/service-farmer-support.jpg';

export interface HomeServiceCard {
  id: string;
  title: string;
  description: string;
  ctaLabel: string;
  to: string;
  image: string;
  iconName: 'basket' | 'warehouse' | 'sprout';
}

export const HOME_SERVICES: HomeServiceCard[] = [
  {
    id: 'farm-to-family',
    title: 'Farm to Family',
    description:
      'Access fresh agricultural produce directly through DorReach. Discover quality rice, vegetables, fruits, spices and other farm produce.',
    ctaLabel: 'Explore Live Catalog',
    to: '/services/live-catalog',
    image: serviceFarmFamilyImg,
    iconName: 'basket',
  },
  {
    id: 'farm-to-business',
    title: 'Farm to Business',
    description:
      'Helping retailers, wholesalers, mill owners, hotels and businesses procure agricultural produce in bulk.',
    ctaLabel: 'Request Bulk Supply',
    to: '/services/buyer-inquiry',
    image: serviceFarmBusinessImg,
    iconName: 'warehouse',
  },
  {
    id: 'support-for-farmers',
    title: 'Support for Farmers',
    description:
      'Are you a farmer or agricultural producer? List your produce with DorReach and connect with genuine buyers.',
    ctaLabel: 'List Your Produce',
    to: '/services/list-your-produce',
    image: serviceFarmerSupportImg,
    iconName: 'sprout',
  },
];

export const HOW_DORREACH_WORKS = [
  {
    step: '01',
    title: 'Farmers',
    subtitle: 'Grow and harvest produce',
    description:
      'Farmers, FPOs, primary mills, and women SHGs harvest crops and record clean lot specifications and sample photos.',
    iconName: 'sprout' as const,
  },
  {
    step: '02',
    title: 'DorReach',
    subtitle: 'Procure, inspect and organize supply',
    description:
      'Our team checks physical samples, moisture percentages, broken ratios, and bag sizing before organizing direct supply.',
    iconName: 'shield' as const,
  },
  {
    step: '03',
    title: 'Direct Supply',
    subtitle: 'Connect with businesses and customers',
    description:
      'Verified crop lots reach retailers, restaurants, processors, and families with zero middlemen or mandi commissions.',
    iconName: 'truck' as const,
  },
  {
    step: '04',
    title: 'Better Future',
    subtitle: 'Fair opportunities and quality produce',
    description:
      'Growers build steady buyer relationships at fair realizations while households enjoy pure, honest natural food.',
    iconName: 'sun' as const,
  },
];

export const WHY_CHOOSE_DORREACH = [
  {
    title: 'No Unnecessary Middlemen',
    description:
      'Direct coordination between farm producers, FPOs, primary mills, and real buyers cuts multi-tier commission leakage.',
    iconName: 'users' as const,
  },
  {
    title: 'Transparent Pricing',
    description:
      'Clear lot grading, weight specifications, and upfront quote breakdowns before any dispatch or commitment is confirmed.',
    iconName: 'scale' as const,
  },
  {
    title: 'Quality Verification',
    description:
      'Practical physical inspections covering moisture levels, broken grain percentages, and clean moisture-barrier packaging.',
    iconName: 'check' as const,
  },
  {
    title: 'Supporting Farmers',
    description:
      'Dedicated multi-language crop visibility, zero listing commission, and direct buyer discovery for Indian producers.',
    iconName: 'heart' as const,
  },
];

export const IMPACT_PLACEHOLDERS = [
  {
    label: 'Farmers Supported',
    value: 'Sample Metric',
    sublabel: 'Illustrative ecosystem placeholder',
    iconName: 'tractor' as const,
  },
  {
    label: 'Agricultural Produce Supplied',
    value: 'Sample Volume',
    sublabel: 'Multi-category farm & mill supply',
    iconName: 'leaf' as const,
  },
  {
    label: 'Business Partners',
    value: 'Placeholder',
    sublabel: 'Retailers, hotels, mills & caterers',
    iconName: 'building' as const,
  },
  {
    label: 'States Reached',
    value: 'Regional Hubs',
    sublabel: 'Southern & Central agricultural belts',
    iconName: 'map' as const,
  },
];

export interface TestimonialItem {
  id: string;
  roleBadge: 'Farmer' | 'Business Owner' | 'Customer';
  name: string;
  location: string;
  quote: string;
  demoNote: string;
  initials: string;
}

export const DEMO_TESTIMONIALS: TestimonialItem[] = [
  {
    id: 'test-1',
    roleBadge: 'Farmer',
    name: 'Ramesh Reddy',
    location: 'Nalgonda, Telangana',
    quote:
      'Listing our harvested Sona Masoori lot with clear moisture and sample photos helped connect directly with serious buyers without commission pressure.',
    demoNote: 'Sample demonstration testimonial',
    initials: 'RR',
  },
  {
    id: 'test-2',
    roleBadge: 'Business Owner',
    name: 'Anil Kumar',
    location: 'Restaurant Owner, Hyderabad',
    quote:
      'Having upfront broken grain details, sample verification photos, and dependable batch consistency makes recurring kitchen procurement straightforward.',
    demoNote: 'Sample demonstration testimonial',
    initials: 'AK',
  },
  {
    id: 'test-3',
    roleBadge: 'Customer',
    name: 'Sneha Sharma',
    location: 'Household Customer, Hyderabad',
    quote:
      'The raw multi-flora honey, granular bilona cow ghee, and cold-pressed oils feel genuinely pure and thoughtfully packed from farm origins.',
    demoNote: 'Sample demonstration testimonial',
    initials: 'SS',
  },
  {
    id: 'test-4',
    roleBadge: 'Farmer',
    name: 'Lakshmi Devi',
    location: "Women's SHG Coordinator, Guntur",
    quote:
      'Our women producer group can showcase clean sun-dried chillies and turmeric lots directly to food businesses with full clarity on pack weights.',
    demoNote: 'Sample demonstration testimonial',
    initials: 'LD',
  },
];

export interface SupplierTypeInfo {
  type: SupplierType;
  tagline: string;
  description: string;
}

export const SUPPLIER_TYPES: SupplierTypeInfo[] = [
  {
    type: 'Individual Farmer',
    tagline: 'Direct Grower',
    description: 'Farm owners harvesting grains, vegetables, fruits, pulses, groundnuts, or whole spices.',
  },
  {
    type: 'FPO / FPC',
    tagline: 'Farmer Producer Organization',
    description: 'Registered farmer collectives pooling graded seasonal harvests at village level.',
  },
  {
    type: 'Village Aggregator',
    tagline: 'Local Collection Hub',
    description: 'Village-level consolidators gathering uniform crop lots directly from farm gates.',
  },
  {
    type: 'Primary Mill',
    tagline: 'Rice & Dal Millers',
    description: 'Hulling, parboiling, and primary grain processing units ready for direct institutional dispatch.',
  },
  {
    type: 'Sortex Unit',
    tagline: 'Optical Cleaning Facility',
    description: 'Optical colour-sorted and moisture-graded grain and spice lots with low foreign matter.',
  },
  {
    type: 'Regional Wholesaler',
    tagline: 'Direct Origin Stockist',
    description: 'Established regional suppliers holding direct origin inventory (non-commission stockists).',
  },
  {
    type: 'Contract Farming / Seed Co.',
    tagline: 'Traceable Acreage',
    description: 'Structured single-variety cultivation groups supplying consistent industrial specifications.',
  },
  {
    type: "Women's SHG",
    tagline: 'Self-Help Producer Group',
    description: 'Rural women collectives processing clean sun-dried spices, pulses, and natural farm staples.',
  },
];

export const QUALITY_PROMISE_PILLARS = [
  {
    step: '01',
    title: 'Direct Source Verification',
    summary: 'Confirming grower, FPO, or mill identity at village and mandal level before any listing goes live.',
    details:
      'Every producer profile records supplier type, origin village/mandal/district, and harvest season so buyers know where produce comes from.',
  },
  {
    step: '02',
    title: 'Procurement Inspection',
    summary: 'Visual and physical lot checks across stacked bags and open sample trays prior to dispatch.',
    details:
      'On-ground verification ensures the open sample reflects the uniformity of the stacked lot rather than top-layer selection.',
  },
  {
    step: '03',
    title: 'Moisture Testing',
    summary: 'Measuring crop moisture percentage to protect natural shelf stability during transit and storage.',
    details:
      'Grains, pulses, oilseeds, and dried spices are checked against practical moisture benchmarks to prevent clumping and spoilage.',
  },
  {
    step: '04',
    title: 'Broken Grain / Kernel Inspection',
    summary: 'Transparent reporting of broken grain percentages, kernel count, and foreign matter ratios.',
    details:
      'Whether a buyer requires <2% Sortex rice or specific groundnut kernel counts, expectations are documented clearly upfront.',
  },
  {
    step: '05',
    title: 'Sorting & Grading',
    summary: 'Separating chaff, stones, immature kernels, and stems through mechanical sieving and sortex cleaning.',
    details:
      'Clean grading preserves variety consistency for food manufacturers, hospitality kitchens, and DorReach retail pantry packs.',
  },
  {
    step: '06',
    title: 'Packaging Checks',
    summary: 'Standardized 25kg / 50kg wholesale bags and food-grade moisture-barrier retail jars & kraft pouches.',
    details:
      'Proper weight verification and tamper-evident sealing minimize leakage, moisture ingress, and handling losses.',
  },
  {
    step: '07',
    title: 'Storage & Handling',
    summary: 'Elevated pallet stacking, dry ventilation, and clean transport readiness across every holding stage.',
    details:
      'Produce is kept off damp floors and away from chemical contaminants from village collection through final doorstep arrival.',
  },
  {
    step: '08',
    title: 'Sample Verification',
    summary: 'Dual-photo sample documentation and buyer confirmation before commercial movement.',
    details:
      'Buyers can review verified lot photographs in the Live Catalog and request sample walkthrough videos before finalizing bulk dispatches.',
  },
];
