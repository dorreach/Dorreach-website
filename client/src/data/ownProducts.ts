import { OwnProduct, OwnProductCategory } from '../types/frontend';
import farmFreshHoneyImg from '../assets/Products/Farm Fresh Honey.jpg';
import honeyApiaryHarvestImg from '../assets/Products/Honey Apiary Harvest.jpg';
import cowGheeImg from '../assets/Products/Cow Ghee.png';
import redChilliImg from '../assets/Products/Red Chilli.png';
import sunflowerOilImg from '../assets/Products/Sun Flower Oil.png';
import coconutOilImg from '../assets/Products/Coconut oil.png';
import turmericPowderImg from '../assets/Products/Turmeric Powder.png';
import blackPepperImg from '../assets/Products/Black Pepper.png';
import elaichiImg from '../assets/Products/Elachi.png';
import nutmegImg from '../assets/Products/Nutmeg.png';
import copraImg from '../assets/Products/Copra.png';
import qualityInspectionImg from '../assets/generated/quality-inspection.jpg';
import produceLotBagsImg from '../assets/generated/produce-lot-bags.jpg';

export const PRODUCT_CATEGORIES: OwnProductCategory[] = [
  'Honey',
  'Ghee',
  'Red Chilli',
  'Natural Oils',
  'Turmeric',
  'Spices',
];

export const CATEGORY_SLUG_MAP: Record<string, OwnProductCategory> = {
  honey: 'Honey',
  ghee: 'Ghee',
  'red-chilli': 'Red Chilli',
  'natural-oils': 'Natural Oils',
  turmeric: 'Turmeric',
  spices: 'Spices',
};

export const OWN_PRODUCTS: OwnProduct[] = [
  {
    id: 'farm-fresh-honey',
    slug: 'honey',
    name: 'Farm Fresh Multi-Flora Honey',
    subtitle: 'Pure & Natural • Unheated Wild & Farm Apiary Harvest',
    category: 'Honey',
    featuredOnHome: true,
    homeOrder: 1,
    badge: 'Pure & Unfiltered',
    shortDescription: 'Raw, unfiltered multi-flora honey harvested gently from seasonal apiary belts with natural pollen and enzymes intact.',
    description:
      'Harvested directly from trusted rural beekeepers and seasonal orchard belts, DorReach Farm Fresh Honey is raw, unpasteurised, and gently mesh-filtered to remove hive wax while preserving delicate floral enzymes, antioxidants, and natural golden aroma.',
    price: 430,
    defaultPackSize: '500 g',
    packOptions: [
      { label: '500 g Glass Jar', price: 430, weightGramsOrMl: '500 g', inStock: true },
      { label: '1 kg Family Jar', price: 800, weightGramsOrMl: '1 kg', inStock: true },
      { label: '2 kg Twin Pack', price: 1540, weightGramsOrMl: '2 kg', inStock: true },
    ],
    images: [farmFreshHoneyImg, honeyApiaryHarvestImg],
    galleryCaptions: [
      'DorReach Farms Raw Natural Honey — 100% pure, unprocessed & unpasteurised',
      'Real apiary harvest — inspecting raw honeycomb frame at our partner bee farm',
    ],
    ingredients: ['100% Pure Raw Multi-Flora Honey (Single-ingredient, zero added sugar syrup or glucose)'],
    sourcingDetails:
      'Sourced directly from seasonal bee boxes placed near sunflower, mustard, neem, and wild forest blossom corridors across Andhra Pradesh and Telangana.',
    processingInfo:
      'Cold-extracted using hand centrifuges and strained through double food-grade muslin mesh. Never ultra-filtered or flash-heated above ambient hive temperatures.',
    storageInstructions:
      'Store in a cool, dry place away from direct sunlight. Do not refrigerate. Natural crystallization is a normal sign of raw, unheated honey — warm gently in a water bath to liquefy.',
    nutritionPer100g: [
      { nutrient: 'Energy (Placeholder)', per100g: '304 kcal', note: 'Sample reference value' },
      { nutrient: 'Total Carbohydrates', per100g: '82.4 g' },
      { nutrient: 'Natural Sugars (Fructose/Glucose)', per100g: '80.1 g' },
      { nutrient: 'Protein', per100g: '0.3 g' },
      { nutrient: 'Total Fat', per100g: '0.0 g' },
    ],
    highlights: [
      'Unheated & unpasteurised to keep natural enzymes alive',
      'No artificial flavouring, corn syrup, or invert sugar',
      'Packed in recyclable food-grade amber-sealed glass jars',
    ],
    relatedIds: ['desi-cow-ghee', 'turmeric-powder', 'natural-red-chilli-powder'],
  },
  {
    id: 'desi-cow-ghee',
    slug: 'ghee',
    name: 'Traditional Desi Cow Ghee',
    subtitle: 'Rich & Healthy • Slow-Simmered Granular Danedar Craft',
    category: 'Ghee',
    featuredOnHome: true,
    homeOrder: 2,
    badge: 'Bilona Craft',
    shortDescription: 'Slow-cooked clarified butter from cultured indigenous cow curd with rich golden granules and warm nutty aroma.',
    description:
      'Prepared in small rural batches using the classic curd-churning bilona method, DorReach Traditional Desi Cow Ghee carries the unmistakable golden granular (Danedar) texture and soothing aroma of slow-simmered pure butterfat.',
    price: 940,
    defaultPackSize: '500 ml',
    packOptions: [
      { label: '250 ml Glass Jar', price: 510, mrp: 560, weightGramsOrMl: '250 ml', inStock: true },
      { label: '500 ml Glass Jar', price: 940, mrp: 1020, weightGramsOrMl: '500 ml', inStock: true },
      { label: '1 L Heritage Jar', price: 1799, mrp: 1950, weightGramsOrMl: '1 L', inStock: true },
      { label: '2 L Family Tin / Twin', price: 3450, mrp: 3750, weightGramsOrMl: '2 L', inStock: true },
    ],
    images: [cowGheeImg, qualityInspectionImg, produceLotBagsImg],
    galleryCaptions: [
      'Golden Danedar Desi Cow Ghee in sealed DorReach jar',
      'Batch consistency & moisture control inspection',
      'Hygienic batch-coded rural dairy dispatch',
    ],
    ingredients: ['100% Pure Clarified Milk Fat from Cultured Indigenous Cow Curd'],
    sourcingDetails:
      'Prepared in partnership with small-holder dairy collectives rearing native grass-fed breeds in Telangana and Karnataka.',
    processingInfo:
      'Whole milk is cultured into curd overnight, churned bi-directionally to separate makkhan (white butter), and slow-simmered over gentle heat until golden aromatics bloom.',
    storageInstructions:
      'Keep lid tightly sealed with a clean dry spoon. Store at cool room temperature away from moisture; stays fresh for up to 9 months unopened.',
    nutritionPer100g: [
      { nutrient: 'Energy (Placeholder)', per100g: '897 kcal', note: 'Sample reference value' },
      { nutrient: 'Total Milk Fat', per100g: '99.6 g' },
      { nutrient: 'Saturated Fat', per100g: '62.0 g' },
      { nutrient: 'Carbohydrates & Sugar', per100g: '0.0 g' },
      { nutrient: 'Vitamin A (Sample Ref)', per100g: '680 mcg' },
    ],
    highlights: [
      'Cultured curd-churned bilona butterfat',
      'Zero vegetable oil blending, preservatives, or artificial essence',
      'Rich Danedar grain structure and high cooking smoke point',
    ],
    relatedIds: ['farm-fresh-honey', 'cold-pressed-sunflower-oil', 'turmeric-powder'],
  },
  {
    id: 'natural-red-chilli-powder',
    slug: 'red-chilli',
    name: 'Sun-Dried Natural Red Chilli Powder',
    subtitle: 'Bold & Pure • Stemless Guntur Chilli Ground Cold',
    category: 'Red Chilli',
    featuredOnHome: true,
    homeOrder: 3,
    badge: 'Stemless Single-Origin',
    shortDescription: 'Hand-sorted stemless red chillies sun-dried cleanly and stone-milled for natural colour and crisp balanced heat.',
    description:
      'Sourced directly from trusted red chilli growers in the Guntur and Khammam belts, our chillies are manually de-stemmed, sun-dried on clean elevated mats, and ground at controlled low temperatures so the natural capsaicin oil and deep crimson hue shine naturally.',
    price: 365,
    defaultPackSize: '500 g',
    packOptions: [
      { label: '250 g Kraft Pouch', price: 195, mrp: 220, weightGramsOrMl: '250 g', inStock: true },
      { label: '500 g Kraft Pouch', price: 365, mrp: 410, weightGramsOrMl: '500 g', inStock: true },
      { label: '1 kg Pantry Pack', price: 699, mrp: 780, weightGramsOrMl: '1 kg', inStock: true },
      { label: '2 kg Bulk Kitchen Pack', price: 1340, mrp: 1500, weightGramsOrMl: '2 kg', inStock: true },
    ],
    images: [redChilliImg, qualityInspectionImg, produceLotBagsImg],
    galleryCaptions: [
      'Resealable moisture-barrier craft pouch with natural red chilli powder',
      'Manual stem-sorting and colour grading check',
      'Cleaned raw dried pods stored prior to cool milling',
    ],
    ingredients: ['100% Pure Sun-Dried Stemless Red Chillies (Zero artificial dyes or brick/starch fillers)'],
    sourcingDetails:
      'Procured directly from single-harvest farmer lots in Andhra Pradesh and Telangana known for clean colour value and clean aroma.',
    processingInfo:
      'Whole dried pods undergo mechanical destoning, manual sorting, and low-RPM cool milling to preserve volatile aromatics without scorching.',
    storageInstructions:
      'Reseal zipper tightly after each use or transfer to an airtight glass spice jar. Keep away from stove steam and direct light.',
    nutritionPer100g: [
      { nutrient: 'Energy (Placeholder)', per100g: '282 kcal', note: 'Sample reference value' },
      { nutrient: 'Dietary Fiber', per100g: '34.8 g' },
      { nutrient: 'Protein', per100g: '13.4 g' },
      { nutrient: 'Total Fat', per100g: '14.3 g' },
      { nutrient: 'Carbohydrates', per100g: '49.7 g' },
    ],
    highlights: [
      'Zero Sudan dye, artificial colourants, or anti-caking powders',
      'Handpicked stemless chillies for uniform texture',
      'Cool-ground in hygienic small batches',
    ],
    relatedIds: ['turmeric-powder', 'black-pepper', 'groundnut-oil'],
  },
  {
    id: 'cold-pressed-sunflower-oil',
    slug: 'cold-pressed-sunflower-oil',
    name: 'Cold-Pressed Virgin Sunflower Oil',
    subtitle: 'Natural Oils • Single-Press Wooden Ghani Extraction',
    category: 'Natural Oils',
    featuredOnHome: true,
    homeOrder: 4,
    badge: 'Cold Pressed <45°C',
    shortDescription: 'Unrefined sunflower seed oil extracted slowly under 45°C without hexane solvents, bleaching, or deodorisation.',
    description:
      'Pressed gently from clean sun-dried sunflower kernels using traditional low-RPM expellers, DorReach Cold-Pressed Sunflower Oil delivers light, delicate cooking versatility while retaining natural Vitamin E tocopherols.',
    price: 345,
    defaultPackSize: '500 ml',
    packOptions: [
      { label: '500 ml Glass Bottle', price: 345, mrp: 380, weightGramsOrMl: '500 ml', inStock: true },
      { label: '1 L Glass Bottle', price: 660, mrp: 720, weightGramsOrMl: '1 L', inStock: true },
      { label: '2 L Twin Pack', price: 1270, mrp: 1400, weightGramsOrMl: '2 L', inStock: true },
    ],
    images: [sunflowerOilImg, qualityInspectionImg, produceLotBagsImg],
    galleryCaptions: [
      '1L Virgin Cold-Pressed Sunflower Oil in crystal glass bottle',
      'Raw seed cleanliness & moisture verification',
      'Gravity-settled unrefined oil storage lot',
    ],
    ingredients: ['100% Pure Cold-Pressed Sunflower Seed Oil (Zero mineral oil or chemical preservatives)'],
    sourcingDetails:
      'Seeds procured from Karnataka and Maharashtra sunflower belts and cleaned thoroughly to remove husk dust before pressing.',
    processingInfo:
      'Single-stage cold mechanical pressing kept below 45°C, followed by 48-hour natural gravity sedimentation and cloth filtration — completely free from chemical refining.',
    storageInstructions:
      'Store tightly capped in a cool pantry cabinet away from direct sunlight. Use within 6 months of opening for freshest aroma.',
    nutritionPer100g: [
      { nutrient: 'Energy (Placeholder)', per100g: '884 kcal', note: 'Sample reference value' },
      { nutrient: 'Total Fat', per100g: '100 g' },
      { nutrient: 'Polyunsaturated Fat (PUFA)', per100g: '65.7 g' },
      { nutrient: 'Monounsaturated Fat (MUFA)', per100g: '19.5 g' },
      { nutrient: 'Vitamin E (Sample Ref)', per100g: '41.1 mg' },
    ],
    highlights: [
      'Zero hexane solvent extraction or chemical bleaching',
      'Single cold press retains natural Vitamin E',
      'Light neutral aroma ideal for everyday sautéing & baking',
    ],
    relatedIds: ['groundnut-oil', 'coconut-oil', 'desi-cow-ghee'],
  },
  {
    id: 'groundnut-oil',
    slug: 'cold-pressed-groundnut-oil',
    name: 'Cold-Pressed Groundnut Oil',
    subtitle: 'Natural Oils • Rich Nutty Aroma & High Smoke Point',
    category: 'Natural Oils',
    featuredOnHome: false,
    badge: 'Wood-Pressed',
    shortDescription: 'Unrefined wood-pressed peanut oil made from sorted bold kernels with authentic roasted-nut richness.',
    description:
      'Extracted from carefully graded pink-skinned Indian groundnuts without high-heat friction or chemical refining, our Cold-Pressed Groundnut Oil brings natural nutty depth and excellent thermal stability for traditional Indian cooking.',
    price: 360,
    defaultPackSize: '500 ml',
    packOptions: [
      { label: '500 ml Glass Bottle', price: 360, mrp: 395, weightGramsOrMl: '500 ml', inStock: true },
      { label: '1 L Glass Bottle', price: 690, mrp: 750, weightGramsOrMl: '1 L', inStock: true },
      { label: '2 L Family Pack', price: 1320, mrp: 1450, weightGramsOrMl: '2 L', inStock: true },
    ],
    images: [sunflowerOilImg, qualityInspectionImg, produceLotBagsImg],
    galleryCaptions: [
      'Unrefined cold-pressed edible oil bottle',
      'Hand-sorted bold groundnut kernel inspection',
      'Clean raw kernel storage before wood-press extraction',
    ],
    ingredients: ['100% Pure Cold-Pressed Groundnut (Peanut) Oil'],
    sourcingDetails:
      'Crafted from sorted Java and Bold variety groundnuts sourced from Anantapur and Saurashtra grower collectives.',
    processingInfo:
      'Shelled kernels are moisture-checked, lightly cleaned, and pressed in slow wooden/steel cold expellers, then settled naturally without chemical deodorisers.',
    storageInstructions:
      'Keep in a cool dark cupboard tightly closed. Natural sediment at the bottom is harmless unfiltered nut particulate.',
    nutritionPer100g: [
      { nutrient: 'Energy (Placeholder)', per100g: '884 kcal', note: 'Sample reference value' },
      { nutrient: 'Total Fat', per100g: '100 g' },
      { nutrient: 'Monounsaturated Fat (MUFA)', per100g: '46.2 g' },
      { nutrient: 'Polyunsaturated Fat (PUFA)', per100g: '32.0 g' },
      { nutrient: 'Trans Fat', per100g: '0.0 g' },
    ],
    highlights: [
      'Rich in natural monounsaturated fatty acids (MUFA)',
      'Zero palm oil blending or solvent extraction',
      'Ideal for tadka, roasting, and traditional frying',
    ],
    relatedIds: ['cold-pressed-sunflower-oil', 'coconut-oil', 'natural-red-chilli-powder'],
  },
  {
    id: 'coconut-oil',
    slug: 'virgin-coconut-oil',
    name: 'Virgin Cold-Pressed Coconut Oil',
    subtitle: 'Natural Oils • Crisp Aroma from Fresh Sun-Cured Copra',
    category: 'Natural Oils',
    featuredOnHome: false,
    badge: 'Cold Pressed',
    shortDescription: 'Crystal-clear cold-pressed coconut oil pressed from fresh dried white copra for culinary and wellness use.',
    description:
      'Pressed from spotless white edible-grade coconut copra sourced from coastal groves, DorReach Virgin Coconut Oil retains sweet natural coconut fragrance, medium-chain triglycerides, and zero chemical refining.',
    price: 405,
    defaultPackSize: '500 ml',
    packOptions: [
      { label: '500 ml Glass Bottle', price: 405, mrp: 445, weightGramsOrMl: '500 ml', inStock: true },
      { label: '1 L Glass Bottle', price: 780, mrp: 850, weightGramsOrMl: '1 L', inStock: true },
      { label: '2 L Family Pack', price: 1490, mrp: 1640, weightGramsOrMl: '2 L', inStock: true },
    ],
    images: [coconutOilImg, copraImg, qualityInspectionImg],
    galleryCaptions: [
      '1L Virgin Coconut Oil in glass bottle',
      'Edible white copra halves prior to cold pressing',
      'Visual purity & moisture verification check',
    ],
    ingredients: ['100% Pure Cold-Pressed Coconut Oil'],
    sourcingDetails:
      'Harvested from mature coastal coconut palms in Konaseema and Kerala partner groves.',
    processingInfo:
      'Dry white copra kernels are cold-pressed below 42°C and triple-filtered through micro-cotton pads. Free from sulfur drying or chemical bleaching.',
    storageInstructions:
      'Store in a cool dry spot. Naturally solidifies below 24°C — place bottle in warm water for a minute to turn crystal clear.',
    nutritionPer100g: [
      { nutrient: 'Energy (Placeholder)', per100g: '862 kcal', note: 'Sample reference value' },
      { nutrient: 'Total Fat', per100g: '99.9 g' },
      { nutrient: 'Lauric Acid (MCT Ref)', per100g: '47.5 g' },
      { nutrient: 'Cholesterol', per100g: '0.0 mg' },
    ],
    highlights: [
      'Pressed from sulfur-free edible white copra',
      'Dual suitability for culinary cooking & personal care',
      'Zero hydrogenation or artificial fragrance',
    ],
    relatedIds: ['cold-pressed-sunflower-oil', 'groundnut-oil', 'copra'],
  },
  {
    id: 'turmeric-powder',
    slug: 'turmeric',
    name: 'High-Curcumin Farm Turmeric Powder',
    subtitle: 'Turmeric • Sun-Cured Whole Fingers Ground Cool',
    category: 'Turmeric',
    featuredOnHome: false,
    badge: 'High Curcumin',
    shortDescription: 'Single-origin sun-cured turmeric fingers milled at low temperature to preserve rich curcumin and earthy fragrance.',
    description:
      'Grown in mineral-rich soils of Telangana and Maharashtra, our single-origin turmeric rhizomes are harvested at full maturity, boiled cleanly, sun-dried without chemical polishing, and slow-milled to retain vibrant saffron-gold colour and natural curcuminoids.',
    price: 300,
    defaultPackSize: '500 g',
    packOptions: [
      { label: '250 g Kraft Pouch', price: 165, mrp: 190, weightGramsOrMl: '250 g', inStock: true },
      { label: '500 g Kraft Pouch', price: 300, mrp: 340, weightGramsOrMl: '500 g', inStock: true },
      { label: '1 kg Pantry Pack', price: 580, mrp: 650, weightGramsOrMl: '1 kg', inStock: true },
      { label: '2 kg Kitchen Value', price: 1110, mrp: 1240, weightGramsOrMl: '2 kg', inStock: true },
    ],
    images: [turmericPowderImg, qualityInspectionImg, produceLotBagsImg],
    galleryCaptions: [
      'DorReach Natural Turmeric Powder in kraft barrier pouch',
      'Moisture & rhizome cleanliness check',
      'Whole sun-cured fingers awaiting small-batch grinding',
    ],
    ingredients: ['100% Pure Single-Origin Cured Turmeric Rhizomes (Curcuma longa)'],
    sourcingDetails:
      'Procured directly from Nizamabad and Sangli turmeric farming communities after full 9-month crop maturity.',
    processingInfo:
      'Unpolished cured fingers are cleaned, tested for moisture under 9%, and cool-milled in food-grade stainless chambers to preserve volatile turmerone oils.',
    storageInstructions:
      'Keep sealed in an opaque airtight jar away from sunlight and moisture to protect natural curcumin vibrancy.',
    nutritionPer100g: [
      { nutrient: 'Energy (Placeholder)', per100g: '312 kcal', note: 'Sample reference value' },
      { nutrient: 'Dietary Fiber', per100g: '22.7 g' },
      { nutrient: 'Protein', per100g: '9.7 g' },
      { nutrient: 'Natural Iron (Sample Ref)', per100g: '41.4 mg' },
    ],
    highlights: [
      'Zero lead chromate, metanil yellow, or starch dilution',
      'Rich earthy golden-orange colour & aroma',
      'Low-temperature milled to lock in essential oils',
    ],
    relatedIds: ['natural-red-chilli-powder', 'black-pepper', 'farm-fresh-honey'],
  },
  {
    id: 'black-pepper',
    slug: 'malabar-black-pepper',
    name: 'Malabar Bold Whole Black Pepper',
    subtitle: 'Spices • Hand-Picked High-Piperine Peppercorns',
    category: 'Spices',
    featuredOnHome: false,
    badge: 'Single Origin',
    shortDescription: 'Dense, aromatic sun-dried Malabar black peppercorns sorted for bold berry size and sharp natural piperine bite.',
    description:
      'Hand-harvested from shade-grown spice estates in the Western Ghats, DorReach Whole Black Peppercorns are uniformly graded for heavy berry density, crisp wrinkling, and lingering woody warmth.',
    price: 480,
    defaultPackSize: '500 g',
    packOptions: [
      { label: '250 g Kraft Pouch', price: 255, mrp: 290, weightGramsOrMl: '250 g', inStock: true },
      { label: '500 g Kraft Pouch', price: 480, mrp: 540, weightGramsOrMl: '500 g', inStock: true },
      { label: '1 kg Whole Spice Pack', price: 920, mrp: 1040, weightGramsOrMl: '1 kg', inStock: true },
    ],
    images: [blackPepperImg, qualityInspectionImg, produceLotBagsImg],
    galleryCaptions: [
      'Bold Malabar Whole Black Pepper kraft pack',
      'Berry size & foreign-matter cleaning inspection',
      'Moisture-safe spice storage lot',
    ],
    ingredients: ['100% Whole Dried Black Peppercorns (Piper nigrum)'],
    sourcingDetails:
      'Harvested from small-holder estate growers across Idukki and Wayanad hills.',
    processingInfo:
      'Cleaned mechanically via spiral separators and gravity graders to remove pinheads and chaff; naturally sun-dried without mineral oil polishing.',
    storageInstructions:
      'Store whole in a tightly sealed jar; grind freshly before cooking for peak citrusy-pine aroma.',
    nutritionPer100g: [
      { nutrient: 'Energy (Placeholder)', per100g: '251 kcal', note: 'Sample reference value' },
      { nutrient: 'Dietary Fiber', per100g: '25.3 g' },
      { nutrient: 'Protein', per100g: '10.4 g' },
      { nutrient: 'Total Fat', per100g: '3.3 g' },
    ],
    highlights: [
      'Zero mineral oil coating or papaya seed adulteration',
      'Uniform bold berry grading with rich piperine kick',
      'Packed fresh in aroma-lock craft pouches',
    ],
    relatedIds: ['elaichi', 'nutmeg', 'turmeric-powder'],
  },
  {
    id: 'elaichi',
    slug: 'green-cardamom-elaichi',
    name: 'Bold Green Cardamom (Elaichi)',
    subtitle: 'Spices • 8mm Plump Aromatic Pods with Dark Seeds',
    category: 'Spices',
    featuredOnHome: false,
    badge: '8mm Bold Grade',
    shortDescription: 'Vibrant naturally green cardamom pods packed with essential-oil-rich black seeds for chai, mithai, and biryanis.',
    description:
      'Carefully graded 7.5–8mm whole green cardamom pods cured slowly under controlled shade temperatures to retain vibrant chlorophyll green hue and intense sweet floral aroma.',
    price: 1090,
    defaultPackSize: '500 g',
    packOptions: [
      { label: '100 g Aroma Pack', price: 245, mrp: 280, weightGramsOrMl: '100 g', inStock: true },
      { label: '250 g Kraft Pouch', price: 590, mrp: 660, weightGramsOrMl: '250 g', inStock: true },
      { label: '500 g Chef Pack', price: 1090, mrp: 1220, weightGramsOrMl: '500 g', inStock: true },
    ],
    images: [elaichiImg, qualityInspectionImg, produceLotBagsImg],
    galleryCaptions: [
      '8mm Bold Green Cardamom in moisture-lock pouch',
      'Pod diameter sieve & seed fill check',
      'Temperature-protected spice storage',
    ],
    ingredients: ['100% Whole Dried Green Cardamom Pods (Elettaria cardamomum)'],
    sourcingDetails:
      'Selected directly from high-elevation spice cooperatives in the Cardamom Hills of Kerala.',
    processingInfo:
      'Washed gently and kiln-cured on low controlled heat without artificial green dye, then sieve-graded by pod diameter.',
    storageInstructions:
      'Keep sealed in an airtight glass jar away from heat and moisture so volatile cineole oils remain bright.',
    nutritionPer100g: [
      { nutrient: 'Energy (Placeholder)', per100g: '311 kcal', note: 'Sample reference value' },
      { nutrient: 'Dietary Fiber', per100g: '28.0 g' },
      { nutrient: 'Protein', per100g: '10.8 g' },
      { nutrient: 'Carbohydrates', per100g: '68.5 g' },
    ],
    highlights: [
      'Plump pods packed with dark aromatic seeds',
      'Zero artificial green colouring',
      'Ideal for masala chai, desserts, and spice blends',
    ],
    relatedIds: ['black-pepper', 'nutmeg', 'farm-fresh-honey'],
  },
  {
    id: 'nutmeg',
    slug: 'whole-nutmeg-jaiphal',
    name: 'Whole Shelled Nutmeg (Jaiphal)',
    subtitle: 'Spices • Dense Aromatic Kernels from Western Ghats',
    category: 'Spices',
    featuredOnHome: false,
    badge: 'Estate Graded',
    shortDescription: 'Whole sound nutmeg kernels rich in warm, sweet-spicy essential oils for culinary and festive preparations.',
    description:
      'Selected for heavy kernel density and marble-textured interiors, DorReach Whole Shelled Nutmeg delivers unmistakable warm fragrance when freshly grated over desserts, gravies, and traditional tonics.',
    price: 650,
    defaultPackSize: '500 g',
    packOptions: [
      { label: '250 g Kraft Pouch', price: 350, mrp: 395, weightGramsOrMl: '250 g', inStock: true },
      { label: '500 g Kraft Pouch', price: 650, mrp: 720, weightGramsOrMl: '500 g', inStock: true },
      { label: '1 kg Pantry Pack', price: 1260, mrp: 1400, weightGramsOrMl: '1 kg', inStock: true },
    ],
    images: [nutmegImg, qualityInspectionImg, produceLotBagsImg],
    galleryCaptions: [
      'Whole Nutmeg (Jaiphal) kraft pouch',
      'Sound kernel density and moisture screening',
      'Cleaned spice batch prior to sealing',
    ],
    ingredients: ['100% Whole Dried Shelled Nutmeg Kernels (Myristica fragrans)'],
    sourcingDetails:
      'Collected from established homestead spice orchards across central Kerala.',
    processingInfo:
      'Sun-cured inside the outer shell, gently cracked, and visually hand-sorted to eliminate hollow or insect-damaged kernels.',
    storageInstructions:
      'Store whole kernels in an airtight jar; grate only the required amount per recipe to retain full fragrance.',
    nutritionPer100g: [
      { nutrient: 'Energy (Placeholder)', per100g: '525 kcal', note: 'Sample reference value' },
      { nutrient: 'Dietary Fiber', per100g: '20.8 g' },
      { nutrient: 'Total Fat', per100g: '36.3 g' },
      { nutrient: 'Protein', per100g: '5.8 g' },
    ],
    highlights: [
      'Sound whole kernels with rich marbling',
      'Zero bleaching or lime coating',
      'Long natural shelf life when stored whole',
    ],
    relatedIds: ['elaichi', 'black-pepper', 'copra'],
  },
  {
    id: 'copra',
    slug: 'edible-white-copra',
    name: 'Edible White Copra (Dried Coconut)',
    subtitle: 'Spices & Pantry • Sun-Cured Crisp Coconut Kernels',
    category: 'Spices',
    featuredOnHome: false,
    badge: 'Sulfur-Free',
    shortDescription: 'Sweet, crisp white dried coconut kernels cured cleanly without sulfur fumigation for chutneys, sweets, and oil pressing.',
    description:
      'Derived from mature, naturally fallen coastal coconuts, DorReach Edible Copra offers clean creamy-white kernel flesh with rich natural coconut sweetness and high lauric oil content.',
    price: 210,
    defaultPackSize: '500 g',
    packOptions: [
      { label: '500 g Kraft Pouch', price: 210, mrp: 240, weightGramsOrMl: '500 g', inStock: true },
      { label: '1 kg Family Pack', price: 390, mrp: 440, weightGramsOrMl: '1 kg', inStock: true },
    ],
    images: [copraImg, coconutOilImg, qualityInspectionImg],
    galleryCaptions: [
      'Edible dried white copra slices in kraft pouch',
      'Cold-pressed oil potential from pure white copra',
      'Moisture check (<6%) to prevent mold',
    ],
    ingredients: ['100% Pure Dried Mature Coconut Kernel'],
    sourcingDetails:
      'Grown and dried cleanly by coastal farming collectives in Andhra Pradesh and Tamil Nadu.',
    processingInfo:
      'Hot-air and solar-tunnel dried down below 6% moisture without sulfur smoke or optical brighteners.',
    storageInstructions:
      'Store in a cool dry container tightly closed; refrigerate in humid coastal weather for crisp crunch.',
    nutritionPer100g: [
      { nutrient: 'Energy (Placeholder)', per100g: '660 kcal', note: 'Sample reference value' },
      { nutrient: 'Dietary Fiber', per100g: '16.3 g' },
      { nutrient: 'Total Fat', per100g: '64.5 g' },
      { nutrient: 'Protein', per100g: '6.9 g' },
    ],
    highlights: [
      'Zero sulfur fumigation or bleaching',
      'Naturally sweet crunch for spice masalas & desserts',
      'Checked below 6% moisture for freshness',
    ],
    relatedIds: ['coconut-oil', 'nutmeg', 'elaichi'],
  },
];

export function getProductBySlug(slug: string): OwnProduct | undefined {
  return OWN_PRODUCTS.find((p) => p.slug === slug || p.id === slug);
}

export function getProductsByCategory(category: OwnProductCategory): OwnProduct[] {
  return OWN_PRODUCTS.filter((p) => p.category === category);
}
