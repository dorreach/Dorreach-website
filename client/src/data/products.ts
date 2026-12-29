import { Product } from '../types';
import turmericPowder from '../assets/Products/Turmeric Powder.png';
import farmFreshHoney from '../assets/Products/Farm Fresh Honey.jpg';
import redChilli from '../assets/Products/Red Chilli.png';
import cowGhee from '../assets/Products/Cow Ghee.png';
import sunflowerOil from '../assets/Products/Sun Flower Oil.png';
import blackPepper from '../assets/Products/Black Pepper.png';
import elaichi from '../assets/Products/Elachi.png';
import nutmeg from '../assets/Products/Nutmeg.png';
import copra from '../assets/Products/Copra.png';
import coconutOil from '../assets/Products/Coconut oil.png';

const pricingOptions = (oneKgPrice: number) => [
  { size: '250 g' as const, price: `₹${Math.round(oneKgPrice * 0.28)}`, numericPrice: Math.round(oneKgPrice * 0.28) },
  { size: '500 g' as const, price: `₹${Math.round(oneKgPrice * 0.52)}`, numericPrice: Math.round(oneKgPrice * 0.52) },
  { size: '1 kg' as const, price: `₹${oneKgPrice.toLocaleString('en-IN')}`, numericPrice: oneKgPrice },
  { size: '2 kg' as const, price: `₹${Math.round(oneKgPrice * 1.92).toLocaleString('en-IN')}`, numericPrice: Math.round(oneKgPrice * 1.92) },
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'turmeric-powder',
    name: 'Turmeric Powder',
    category: 'Spices & Seasonings',
    packSize: '500 g',
    price: '₹580',
    numericPrice: 580,
    availability: 'Available',
    status: 'Available',
    description: 'Single-origin pure farm turmeric, sun-dried naturally and ground using low-temperature milling to preserve high curcumin levels and natural aroma.',
    details: [
      'High natural curcumin content',
      'No added preservatives, artificial colours, or fillers',
      'Naturally grown and sun-cured'
    ],
    qualityInfo: 'Cleaned, graded, and lab-screened for natural purity. Ground under hygienic controlled parameters to prevent thermal degradation of essential oils.',
    image: turmericPowder,
    pricingOptions: pricingOptions(580),
    badge: 'Popular'
  },
  {
    id: 'farm-fresh-honey',
    name: 'Farm Fresh Honey',
    category: 'Natural Sweeteners',
    packSize: '1 kg',
    price: '₹800',
    numericPrice: 800,
    availability: 'Available',
    status: 'Available',
    description: 'Raw, unfiltered multi-flora honey harvested directly from seasonal farm apiaries. Retains natural enzymes, pollen, and distinctive amber richness.',
    details: [
      'Raw, unpasteurised natural floral nectar',
      'Rich in beneficial natural enzymes and pollen',
      'Zero sugar syrup dilution or artificial additives'
    ],
    qualityInfo: 'Moisture tested and filtered gently through natural mesh. Strictly verified for unadulterated purity without commercial heat processing.',
    image: farmFreshHoney,
    pricingOptions: [
      { size: '500 g', price: '₹430', numericPrice: 430 },
      { size: '1 kg', price: '₹800', numericPrice: 800 },
      { size: '2 kg', price: '₹1,540', numericPrice: 1540 },
    ],
    badge: 'Farm Direct'
  },
  {
    id: 'natural-red-chilli-powder',
    name: 'Natural Red Chilli Powder',
    category: 'Spices & Seasonings',
    packSize: '1 kg',
    price: '₹699',
    numericPrice: 699,
    availability: 'Available',
    status: 'Available',
    description: 'Vibrant, handpicked stemless red chillies ground to a balanced texture. Delivers genuine warmth, deep natural hue, and authentic pungency.',
    details: [
      'Stemless hand-sorted chillies',
      'Natural vivid red without Sudan dyes or artificial colour',
      'Pungent, balanced heat profile'
    ],
    qualityInfo: 'Thoroughly destoned and sun-dried on clean mats. Packaged under food-grade moisture barrier seals to retain natural flavour intensity.',
    image: redChilli
    ,pricingOptions: pricingOptions(699)
  },
  {
    id: 'desi-cow-ghee',
    name: 'Desi Cow Ghee',
    category: 'Pure Dairy Products',
    packSize: '1 kg',
    price: '₹1,799',
    numericPrice: 1799,
    availability: 'Available',
    status: 'Available',
    description: 'Traditional slow-cooked bilona-style clarified butter prepared from indigenous cow milk. Distinctive granular Danedar texture with an intoxicating natural nutty aroma.',
    details: [
      'Slow-simmered in small batches',
      'Authentic aromatic golden granules (Danedar)',
      'Rich in fat-soluble vitamins and natural butyrate'
    ],
    qualityInfo: 'Prepared in clean hygienic stainless kettles following traditional churning. Free from chemical processing, preservatives, or artificial essence.',
    image: cowGhee,
    pricingOptions: pricingOptions(1799),
    badge: 'Premium Craft'
  },
  {
    id: 'cold-pressed-sunflower-oil',
    name: 'Cold-Pressed Sunflower Oil',
    category: 'Cold-Pressed Oils',
    packSize: '1 L',
    price: '₹660',
    numericPrice: 660,
    availability: 'Available',
    status: 'Available',
    description: 'Extracted from clean sunflower seeds using wooden expeller mechanisms without chemical refining, solvents, or excess heat.',
    details: [
      'Extracted at temperatures under 45°C (true cold-pressed)',
      'Rich in Vitamin E and heart-friendly unsaturated fats',
      'Light, delicate taste ideal for daily wholesome cooking'
    ],
    qualityInfo: 'Naturally sediment-settled for 48 hours without synthetic chemical bleaching or deodorisation.',
    image: sunflowerOil
    ,pricingOptions: pricingOptions(660)
  },
  {
    id: 'black-pepper',
    name: 'Black Pepper',
    category: 'Spices & Seasonings',
    packSize: '—',
    price: 'Price on Request',
    numericPrice: null,
    availability: 'Price on Request',
    status: 'Price on Request',
    description: 'Bold Malabar graded whole black peppercorns known for high piperine density, uniform berry size, and sharp aromatic finish.',
    details: [
      'Hand-picked mature berries from plantation canopies',
      'Whole tellicherry & Malabar grade specifications available',
      'Offered in customised pack sizes and bulk bags'
    ],
    qualityInfo: 'Foreign matter < 0.5%, sorted mechanically and sun-dried to optimal moisture standards to ensure long-term shelf stability.',
    image: blackPepper
    ,pricingOptions: pricingOptions(920)
  },
  {
    id: 'elaichi',
    name: 'Elaichi (Green Cardamom)',
    category: 'Spices & Seasonings',
    packSize: '—',
    price: 'Price on Request',
    numericPrice: null,
    availability: 'Price on Request',
    status: 'Price on Request',
    description: 'Carefully sorted whole green cardamom pods with high seed count, vibrant natural green hue, and intense sweet-floral cineole fragrance.',
    details: [
      'Graded sizes: 7mm, 8mm & bold jumbo selections',
      'Flavourful plump pods with fully formed dark seeds',
      'Sourced directly for bulk corporate & trading buyers'
    ],
    qualityInfo: 'Kiln-cured under precise temperature control to preserve the natural green chlorophyll and essential oil volatilisation.',
    image: elaichi
    ,pricingOptions: pricingOptions(2100)
  },
  {
    id: 'nutmeg',
    name: 'Nutmeg (Jaiphal)',
    category: 'Spices & Seasonings',
    packSize: '—',
    price: 'Price on Request',
    numericPrice: null,
    availability: 'Price on Request',
    status: 'Price on Request',
    description: 'Whole aromatic nutmeg kernels selected for density and high natural oil profile. Ideal for culinary, commercial seasoning, and herbal extracts.',
    details: [
      'Sound, whole shelled kernels without hollow cores',
      'Deep spicy-sweet fragrance with high myristicin percentage',
      'Available with or without mace (javitri)'
    ],
    qualityInfo: 'Strictly inspected for zero aflatoxin and dried down to 8-10% equilibrium moisture content.',
    image: nutmeg
    ,pricingOptions: pricingOptions(1260)
  },
  {
    id: 'copra',
    name: 'Copra (Dried Coconut Kernel)',
    category: 'Agricultural Commodities',
    packSize: '—',
    price: 'Price on Request',
    numericPrice: null,
    availability: 'Price on Request',
    status: 'Price on Request',
    description: 'Top-grade dried edible and milling copra halves derived from mature coconuts. Clean, dry, and rich in pure lauric acid fats.',
    details: [
      'Edible cup grade and milling grade varieties',
      'High oil recovery percentage exceeding 68%',
      'Uniform white-to-cream flesh with low free fatty acids'
    ],
    qualityInfo: 'Hot-air and sun-cured on hygienic platforms. Checked for fungal-free kernels and moisture lower than 6%.',
    image: copra
    ,pricingOptions: pricingOptions(360)
  },
  {
    id: 'coconut-oil',
    name: 'Coconut Oil',
    category: 'Cold-Pressed Oils',
    packSize: '—',
    price: 'Price on Request',
    numericPrice: null,
    availability: 'Price on Request',
    status: 'Price on Request',
    description: 'Pure, clear expeller-pressed coconut oil extracted from selected copra. Ideal for cooking, confectionery, cosmetics, and wellness.',
    details: [
      '100% natural, unadulterated coconut oil',
      'Naturally rich in medium-chain triglycerides (MCTs)',
      'Available in retail bottles, tins, and bulk drums'
    ],
    qualityInfo: 'Triple-filtered through micro-screens. Zero chemical processing, zero hydrogenation, zero artificial preservatives.',
    image: coconutOil
    ,pricingOptions: pricingOptions(780)
  },
  {
    id: 'groundnut-oil',
    name: 'Groundnut Oil',
    category: 'Cold-Pressed Oils',
    packSize: '—',
    price: 'Price on Request',
    numericPrice: null,
    availability: 'Price on Request',
    status: 'Price on Request',
    description: 'Cold-pressed traditional groundnut oil made from hand-sorted peanuts. Imparts an authentic nutty aroma and high smoke point for versatile cooking.',
    details: [
      'Extracted from selected whole dried groundnuts',
      'High monounsaturated fat (MUFA) content',
      'Ideal for deep frying and traditional Indian culinary preparations'
    ],
    qualityInfo: 'Cold-pressed in traditional expellers without high heat friction. Retains natural phytosterols and uncompromised flavour.',
    image: sunflowerOil
    ,pricingOptions: pricingOptions(690)
  }
];
