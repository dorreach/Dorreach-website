import { BlogArticle, BlogCategory } from '../types/frontend';
import cropRiceImg from '../assets/generated/crop-rice.jpg';
import cropTomatoesImg from '../assets/generated/crop-tomatoes.jpg';
import qualityInspectionImg from '../assets/generated/quality-inspection.jpg';
import produceLotBagsImg from '../assets/generated/produce-lot-bags.jpg';
import farmFreshHoneyImg from '../assets/Products/Farm Fresh Honey.jpg';
import cowGheeImg from '../assets/Products/Cow Ghee.png';
import heroFarmerImg from '../assets/generated/hero-farmer.jpg';

export const BLOG_CATEGORIES: BlogCategory[] = [
  'Farming',
  'Agricultural Updates',
  'Rice & Grains',
  'Natural Food',
  'Honey & Ghee',
  'Farmer Stories',
  'DorReach Updates',
];

export const BLOG_ARTICLES: BlogArticle[] = [
  {
    id: 'art-1',
    slug: 'direct-farm-to-business-supply-chains-india',
    title: 'Why Direct Farm-to-Buyer Supply Chains Matter for Farmers and Food Businesses',
    category: 'Farming',
    featured: true,
    publishedDate: '12 Nov 2026',
    readTime: '5 min read',
    author: 'DorReach Editorial Desk',
    authorRole: 'Supply Chain & Farmer Relations (Demo Article)',
    coverImage: heroFarmerImg,
    excerpt:
      'Cutting unnecessary middle layers helps growers retain fair value at harvest while giving kitchens, mills, and wholesalers clear quality specifications from source.',
    tags: ['Direct Supply', 'Zero Commission', 'FPO Collaboration'],
    sections: [
      {
        heading: 'Closing the Visibility Gap at Farm Gate',
        paragraphs: [
          'Across Indian agriculture, produce often changes four or five hands between village threshing yards and urban food buyers. Each opaque handover increases handling loss, mixes crop varieties, and lowers returns for the primary producer.',
          'When Farmer Producer Organizations (FPOs), local mills, and growers can publish clear lot specifications — including moisture readings, broken grain ratios, and harvest readiness dates — wholesale buyers can source with confidence directly.',
        ],
      },
      {
        heading: 'Clarity Over Guesswork',
        paragraphs: [
          'By standardizing sample verification photos and multi-language crop specification cards, DorReach helps buyers evaluate quality before trucks move, while protecting farmers from arbitrary mandi deductions.',
        ],
      },
    ],
    keyTakeaways: [
      'Pre-dispatch visual sample checks cut avoidable transit disputes.',
      'Verified farmer, FPO, and primary mill listings preserve variety purity.',
      'Direct coordination removes commission uncertainty on both sides.',
    ],
    relatedSlugs: [
      'moisture-testing-basics-for-rice-and-grains',
      'how-dorreach-verifies-produce-lots-before-dispatch',
    ],
  },
  {
    id: 'art-2',
    slug: 'moisture-testing-basics-for-rice-and-grains',
    title: 'Understanding Moisture Percentages and Broken Ratios in Sona Masoori & Paddy Lots',
    category: 'Rice & Grains',
    publishedDate: '04 Nov 2026',
    readTime: '4 min read',
    author: 'Agri Quality Team',
    authorRole: 'Post-Harvest Operations (Demo Article)',
    coverImage: cropRiceImg,
    excerpt:
      'A practical guide for hotel kitchens, mill buyers, and wholesalers on why 12–13% grain moisture matters for storage stability and cooking yield.',
    tags: ['Rice & Grains', 'Moisture Check', 'Sortex Grading'],
    sections: [
      {
        heading: 'Why Two Percent Moisture Changes Shelf Life',
        paragraphs: [
          'When rice or pulse lots are bagged above safe equilibrium moisture thresholds, warm warehouse stacking accelerates clumping, mustiness, and insect activity within weeks.',
          'Clean sun-drying and moisture meter checks prior to bagging protect natural aroma and prevent weight shrinkage during inter-state transport.',
        ],
      },
      {
        heading: 'Matching Broken Percentage to Kitchen Purpose',
        paragraphs: [
          'Cloud kitchens and catering teams often prefer <5% broken Sortex-cleaned Sona Masoori for fluffy individual grain separation, whereas batter or flour processors intentionally source higher broken grades for cost efficiency.',
        ],
      },
    ],
    keyTakeaways: [
      'Ideal milled raw rice moisture sits around 12%–13.5%.',
      'Matching broken grain percentage to end use avoids overpaying.',
      'Request two clear sample tray photos before confirming bag quantities.',
    ],
    relatedSlugs: [
      'direct-farm-to-business-supply-chains-india',
      'how-dorreach-verifies-produce-lots-before-dispatch',
    ],
  },
  {
    id: 'art-3',
    slug: 'identifying-raw-unheated-honey-and-bilona-ghee',
    title: 'Raw Multi-Flora Honey & Slow-Simmered Desi Ghee: What Minimal Processing Preserves',
    category: 'Honey & Ghee',
    publishedDate: '27 Oct 2026',
    readTime: '5 min read',
    author: 'DorReach Pantry Team',
    authorRole: 'Natural Foods Division (Demo Article)',
    coverImage: farmFreshHoneyImg,
    excerpt:
      'Why gentle filtration and small-batch curd churning protect delicate floral pollen, natural enzymes, and authentic granular ghee texture.',
    tags: ['Natural Food', 'Honey', 'Bilona Ghee'],
    sections: [
      {
        heading: 'Why Raw Honey Sometimes Crystallizes',
        paragraphs: [
          'Unheated honey retains natural microscopic pollen particles and natural glucose ratios from floral nectar. In cooler seasons, raw honey naturally forms fine creamy crystals — unlike commercial ultra-filtered syrups that are heated aggressively.',
        ],
      },
      {
        heading: 'The Traditional Curd-Churned Danedar Signature',
        paragraphs: [
          'When cultured curd is churned slowly into makkhan and simmered carefully over mild heat, milk solids separate cleanly and golden ghee develops fine natural granules as it cools at ambient temperature.',
        ],
      },
    ],
    keyTakeaways: [
      'Gentle cloth straining preserves floral character without high heat.',
      'Natural winter crystallization is normal in raw unheated honey.',
      'Minimal ingredient lists ensure pure, authentic pantry staples.',
    ],
    relatedSlugs: [
      'cold-pressed-oils-vs-solvent-refined-oils',
      'how-dorreach-verifies-produce-lots-before-dispatch',
    ],
  },
  {
    id: 'art-4',
    slug: 'cold-pressed-oils-vs-solvent-refined-oils',
    title: 'Cold-Pressed Oils at Under 45°C: Retaining Aroma, Vitamin E, and Real Nut Depth',
    category: 'Natural Food',
    publishedDate: '19 Oct 2026',
    readTime: '4 min read',
    author: 'DorReach Pantry Team',
    authorRole: 'Natural Foods Division (Demo Article)',
    coverImage: qualityInspectionImg,
    excerpt:
      'Exploring how slow mechanical pressing and 48-hour gravity settling differ from high-heat chemical refining and bleaching.',
    tags: ['Cold-Pressed Oils', 'Natural Food', 'Pure Kitchen'],
    sections: [
      {
        heading: 'Mechanical Pressing Without Chemical Solvents',
        paragraphs: [
          'Cold mechanical pressing squeezes sunflower seeds, groundnuts, and copra gently at low RPMs so oil temperatures remain mild. Instead of stripping colour and scent with caustic soda or bleaching clays, oil simply rests to let natural sediment settle.',
        ],
      },
    ],
    keyTakeaways: [
      'Zero hexane solvents or synthetic anti-foaming agents.',
      'Natural mild nutty or floral aroma shines in daily cooking.',
      'Clean seed sorting before pressing protects crisp flavour.',
    ],
    relatedSlugs: [
      'identifying-raw-unheated-honey-and-bilona-ghee',
      'moisture-testing-basics-for-rice-and-grains',
    ],
  },
  {
    id: 'art-5',
    slug: 'seasonal-horticulture-planning-tomatoes-vegetables',
    title: 'How Upcoming Harvest Listings Help Vegetable Buyers Plan Regional Procurement',
    category: 'Agricultural Updates',
    publishedDate: '10 Oct 2026',
    readTime: '3 min read',
    author: 'Horticulture Desk',
    authorRole: 'Market Coordination (Demo Article)',
    coverImage: cropTomatoesImg,
    excerpt:
      'Sharing expected harvest windows two to three weeks early reduces distress sales for growers and improves consistency for kitchens.',
    tags: ['Upcoming Harvest', 'Horticulture', 'Vegetables'],
    sections: [
      {
        heading: 'Forward Visibility Without Speculation',
        paragraphs: [
          'Perishable crops like hybrid tomatoes, okra, and leafy greens suffer most when harvest day arrives without committed crate buyers. Listing upcoming harvests allows retail chains and catering kitchens to coordinate crates ahead of peak picking.',
        ],
      },
    ],
    keyTakeaways: [
      'Two-week harvest forecasts reduce post-harvest wastage.',
      'Crate sizing and picking stage can be aligned before harvest morning.',
    ],
    relatedSlugs: ['direct-farm-to-business-supply-chains-india', 'farmer-collectives-nalgonda-story'],
  },
  {
    id: 'art-6',
    slug: 'farmer-collectives-nalgonda-story',
    title: 'Sample Spotlight: How Village Producer Collectives Organize Clean Grading at Origin',
    category: 'Farmer Stories',
    publishedDate: '02 Oct 2026',
    readTime: '4 min read',
    author: 'Community Desk',
    authorRole: 'Illustrative Demonstration Story',
    coverImage: produceLotBagsImg,
    excerpt:
      'An illustrative example showing how Women SHGs and FPOs pool uniform varieties, inspect bag weights, and reach direct business buyers.',
    tags: ['Farmer Stories', 'Women SHG', 'FPO'],
    sections: [
      {
        heading: 'Collective Strength at the Village Hub',
        paragraphs: [
          'Note: This article presents an illustrative demonstration scenario showing how farmer collectives and women self-help groups organize pooled lots on DorReach.',
          'When smallholders aggregate uniform single-variety harvests at one clean village hub, they meet minimum order quantities for regional mills and wholesalers without relying on commission brokers.',
        ],
      },
    ],
    keyTakeaways: [
      'Pooling single-variety crop lots improves price discovery.',
      'Shared moisture meters and bag scales boost buyer trust.',
    ],
    relatedSlugs: [
      'direct-farm-to-business-supply-chains-india',
      'how-dorreach-verifies-produce-lots-before-dispatch',
    ],
  },
  {
    id: 'art-7',
    slug: 'how-dorreach-verifies-produce-lots-before-dispatch',
    title: 'Inside Our 8-Point Quality Inspection Framework & Dual-Division Brand Vision',
    category: 'DorReach Updates',
    publishedDate: '24 Sep 2026',
    readTime: '4 min read',
    author: 'DorReach Team',
    authorRole: 'Platform Operations (Demo Article)',
    coverImage: cowGheeImg,
    excerpt:
      'How DorReach unites two complementary arms: farmer-to-business direct produce trade and our own curated collection of pure natural pantry foods.',
    tags: ['DorReach Updates', 'Quality Promise', 'Dual Division'],
    sections: [
      {
        heading: 'One Brand, Two Distinct Roles',
        paragraphs: [
          'DorReach Services equips farmers, FPOs, and primary mills with a transparent showcase for bulk agricultural crops. Alongside it, DorReach Own Products delivers carefully sourced Honey, Desi Cow Ghee, Red Chilli, Turmeric, Natural Oils, and Spices directly to households.',
        ],
      },
    ],
    keyTakeaways: [
      'Clear separation between bulk B2B produce listings and retail DorReach products.',
      'Practical physical checks at source without inflated marketing claims.',
    ],
    relatedSlugs: [
      'direct-farm-to-business-supply-chains-india',
      'identifying-raw-unheated-honey-and-bilona-ghee',
    ],
  },
];
