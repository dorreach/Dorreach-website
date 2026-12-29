"""Seed DorReach's 6 retail categories and 11 own products idempotently.

Copies existing product images from client/src/assets into server/uploads/products/
so the backend serves real local media URLs under /uploads/products/...
"""

import argparse
import asyncio
import shutil
import sys
from pathlib import Path
from typing import Any

SERVER_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = SERVER_ROOT.parent
if str(SERVER_ROOT) not in sys.path:
    sys.path.insert(0, str(SERVER_ROOT))

from app.core.config import get_settings
from app.core.database import db_manager
from app.modules.categories.schemas import CategoryCreateRequest
from app.modules.categories.service import CategoriesService
from app.modules.products.schemas import (
    NutritionRowInput,
    ProductCreateRequest,
    ProductUpdateRequest,
    ProductVariantInput,
)
from app.modules.products.service import ProductsService

ASSETS_PRODUCTS_DIR = REPO_ROOT / "client" / "src" / "assets" / "Products"
ASSETS_GENERATED_DIR = REPO_ROOT / "client" / "src" / "assets" / "generated"

ASSET_MAP: dict[str, tuple[Path, str]] = {
    "honey_main": (ASSETS_PRODUCTS_DIR / "Farm Fresh Honey.jpg", "farm-fresh-honey.jpg"),
    "honey_apiary": (ASSETS_PRODUCTS_DIR / "Honey Apiary Harvest.jpg", "honey-apiary-harvest.jpg"),
    "ghee_main": (ASSETS_PRODUCTS_DIR / "Cow Ghee.png", "cow-ghee.png"),
    "red_chilli_main": (ASSETS_PRODUCTS_DIR / "Red Chilli.png", "red-chilli.png"),
    "sunflower_oil_main": (ASSETS_PRODUCTS_DIR / "Sun Flower Oil.png", "sunflower-oil.png"),
    "coconut_oil_main": (ASSETS_PRODUCTS_DIR / "Coconut oil.png", "coconut-oil.png"),
    "turmeric_main": (ASSETS_PRODUCTS_DIR / "Turmeric Powder.png", "turmeric-powder.png"),
    "black_pepper_main": (ASSETS_PRODUCTS_DIR / "Black Pepper.png", "black-pepper.png"),
    "elaichi_main": (ASSETS_PRODUCTS_DIR / "Elachi.png", "elaichi.png"),
    "nutmeg_main": (ASSETS_PRODUCTS_DIR / "Nutmeg.png", "nutmeg.png"),
    "copra_main": (ASSETS_PRODUCTS_DIR / "Copra.png", "copra.png"),
    "quality_check": (ASSETS_GENERATED_DIR / "quality-inspection.jpg", "quality-inspection.jpg"),
    "produce_bags": (ASSETS_GENERATED_DIR / "produce-lot-bags.jpg", "produce-lot-bags.jpg"),
}

SEED_CATEGORIES: list[dict[str, Any]] = [
    {
        "name": "Honey",
        "slug": "honey",
        "description": "Raw, unfiltered multi-flora honey from seasonal rural apiaries.",
        "image_key": "honey_main",
        "sort_order": 1,
    },
    {
        "name": "Ghee",
        "slug": "ghee",
        "description": "Slow-simmered bilona-style Desi Cow Ghee with golden Danedar texture.",
        "image_key": "ghee_main",
        "sort_order": 2,
    },
    {
        "name": "Red Chilli",
        "slug": "red-chilli",
        "description": "Stemless sun-dried red chillies milled cold without artificial dyes.",
        "image_key": "red_chilli_main",
        "sort_order": 3,
    },
    {
        "name": "Natural Oils",
        "slug": "natural-oils",
        "description": "Cold-pressed unrefined edible oils extracted below 45°C.",
        "image_key": "sunflower_oil_main",
        "sort_order": 4,
    },
    {
        "name": "Turmeric",
        "slug": "turmeric",
        "description": "High-curcumin single-origin sun-cured turmeric rhizomes.",
        "image_key": "turmeric_main",
        "sort_order": 5,
    },
    {
        "name": "Spices",
        "slug": "spices",
        "description": "Single-origin whole aromatic spices and edible dried white copra.",
        "image_key": "black_pepper_main",
        "sort_order": 6,
    },
]

SEED_PRODUCTS: list[dict[str, Any]] = [
    {
        "slug": "honey",
        "name": "Farm Fresh Multi-Flora Honey",
        "subtitle": "Pure & Natural • Unheated Wild & Farm Apiary Harvest",
        "category_slug": "honey",
        "featured": True,
        "featured_order": 1,
        "badge": "Pure & Unfiltered",
        "short_description": "Raw, unfiltered multi-flora honey harvested gently from seasonal apiary belts with natural pollen and enzymes intact.",
        "description": (
            "Harvested directly from trusted rural beekeepers and seasonal orchard belts, "
            "DorReach Farm Fresh Honey is raw, unpasteurised, and gently mesh-filtered to remove "
            "hive wax while preserving delicate floral enzymes, antioxidants, and natural golden aroma."
        ),
        "default_pack_size": "500 g",
        "image_keys": ["honey_main", "honey_apiary"],
        "gallery_captions": [
            "DorReach Farms Raw Natural Honey — 100% pure, unprocessed & unpasteurised",
            "Real apiary harvest — inspecting raw honeycomb frame at our partner bee farm",
        ],
        "variants": [
            {"sku": "DR-HNY-500G", "pack_size": "500 g", "label": "500 g Glass Jar", "price": 430, "mrp": None, "stock": 40},
            {"sku": "DR-HNY-1KG", "pack_size": "1 kg", "label": "1 kg Family Jar", "price": 800, "mrp": None, "stock": 25},
            {"sku": "DR-HNY-2KG", "pack_size": "2 kg", "label": "2 kg Twin Pack", "price": 1540, "mrp": None, "stock": 12},
        ],
        "ingredients": ["100% Pure Raw Multi-Flora Honey (Single-ingredient, zero added sugar syrup or glucose)"],
        "sourcing_details": "Sourced directly from seasonal bee boxes placed near sunflower, mustard, neem, and wild forest blossom corridors across Andhra Pradesh and Telangana.",
        "processing_info": "Cold-extracted using hand centrifuges and strained through double food-grade muslin mesh. Never ultra-filtered or flash-heated above ambient hive temperatures.",
        "storage_instructions": "Store in a cool, dry place away from direct sunlight. Do not refrigerate. Natural crystallization is a normal sign of raw, unheated honey — warm gently in a water bath to liquefy.",
        "nutrition_per_100g": [
            {"nutrient": "Energy", "per_100g": "304 kcal", "note": "Reference value"},
            {"nutrient": "Total Carbohydrates", "per_100g": "82.4 g"},
            {"nutrient": "Natural Sugars (Fructose/Glucose)", "per_100g": "80.1 g"},
            {"nutrient": "Protein", "per_100g": "0.3 g"},
            {"nutrient": "Total Fat", "per_100g": "0.0 g"},
        ],
        "highlights": [
            "Unheated & unpasteurised to keep natural enzymes alive",
            "No artificial flavouring, corn syrup, or invert sugar",
            "Packed in recyclable food-grade amber-sealed glass jars",
        ],
        "related_slugs": ["ghee", "turmeric", "red-chilli"],
    },
    {
        "slug": "ghee",
        "name": "Traditional Desi Cow Ghee",
        "subtitle": "Rich & Healthy • Slow-Simmered Granular Danedar Craft",
        "category_slug": "ghee",
        "featured": True,
        "featured_order": 2,
        "badge": "Bilona Craft",
        "short_description": "Slow-cooked clarified butter from cultured indigenous cow curd with rich golden granules and warm nutty aroma.",
        "description": (
            "Prepared in small rural batches using the classic curd-churning bilona method, "
            "DorReach Traditional Desi Cow Ghee carries the unmistakable golden granular (Danedar) "
            "texture and soothing aroma of slow-simmered pure butterfat."
        ),
        "default_pack_size": "500 ml",
        "image_keys": ["ghee_main", "quality_check", "produce_bags"],
        "gallery_captions": [
            "Golden Danedar Desi Cow Ghee in sealed DorReach jar",
            "Batch consistency & moisture control inspection",
            "Hygienic batch-coded rural dairy dispatch",
        ],
        "variants": [
            {"sku": "DR-GHE-250ML", "pack_size": "250 ml", "label": "250 ml Glass Jar", "price": 510, "mrp": 560, "stock": 30},
            {"sku": "DR-GHE-500ML", "pack_size": "500 ml", "label": "500 ml Glass Jar", "price": 940, "mrp": 1020, "stock": 22},
            {"sku": "DR-GHE-1L", "pack_size": "1 L", "label": "1 L Heritage Jar", "price": 1799, "mrp": 1950, "stock": 14},
            {"sku": "DR-GHE-2L", "pack_size": "2 L", "label": "2 L Family Tin / Twin", "price": 3450, "mrp": 3750, "stock": 6},
        ],
        "ingredients": ["100% Pure Clarified Milk Fat from Cultured Indigenous Cow Curd"],
        "sourcing_details": "Prepared in partnership with small-holder dairy collectives rearing native grass-fed breeds in Telangana and Karnataka.",
        "processing_info": "Whole milk is cultured into curd overnight, churned bi-directionally to separate makkhan (white butter), and slow-simmered over gentle heat until golden aromatics bloom.",
        "storage_instructions": "Keep lid tightly sealed with a clean dry spoon. Store at cool room temperature away from moisture; stays fresh for up to 9 months unopened.",
        "nutrition_per_100g": [
            {"nutrient": "Energy", "per_100g": "897 kcal", "note": "Reference value"},
            {"nutrient": "Total Milk Fat", "per_100g": "99.6 g"},
            {"nutrient": "Saturated Fat", "per_100g": "62.0 g"},
            {"nutrient": "Carbohydrates & Sugar", "per_100g": "0.0 g"},
            {"nutrient": "Vitamin A", "per_100g": "680 mcg"},
        ],
        "highlights": [
            "Cultured curd-churned bilona butterfat",
            "Zero vegetable oil blending, preservatives, or artificial essence",
            "Rich Danedar grain structure and high cooking smoke point",
        ],
        "related_slugs": ["honey", "cold-pressed-sunflower-oil", "turmeric"],
    },
    {
        "slug": "red-chilli",
        "name": "Sun-Dried Natural Red Chilli Powder",
        "subtitle": "Bold & Pure • Stemless Guntur Chilli Ground Cold",
        "category_slug": "red-chilli",
        "featured": True,
        "featured_order": 3,
        "badge": "Stemless Single-Origin",
        "short_description": "Hand-sorted stemless red chillies sun-dried cleanly and stone-milled for natural colour and crisp balanced heat.",
        "description": (
            "Sourced directly from trusted red chilli growers in the Guntur and Khammam belts, "
            "our chillies are manually de-stemmed, sun-dried on clean elevated mats, and ground "
            "at controlled low temperatures so the natural capsaicin oil and deep crimson hue shine naturally."
        ),
        "default_pack_size": "500 g",
        "image_keys": ["red_chilli_main", "quality_check", "produce_bags"],
        "gallery_captions": [
            "Resealable moisture-barrier craft pouch with natural red chilli powder",
            "Manual stem-sorting and colour grading check",
            "Cleaned raw dried pods stored prior to cool milling",
        ],
        "variants": [
            {"sku": "DR-CHL-250G", "pack_size": "250 g", "label": "250 g Kraft Pouch", "price": 195, "mrp": 220, "stock": 45},
            {"sku": "DR-CHL-500G", "pack_size": "500 g", "label": "500 g Kraft Pouch", "price": 365, "mrp": 410, "stock": 35},
            {"sku": "DR-CHL-1KG", "pack_size": "1 kg", "label": "1 kg Pantry Pack", "price": 699, "mrp": 780, "stock": 20},
            {"sku": "DR-CHL-2KG", "pack_size": "2 kg", "label": "2 kg Bulk Kitchen Pack", "price": 1340, "mrp": 1500, "stock": 10},
        ],
        "ingredients": ["100% Pure Sun-Dried Stemless Red Chillies (Zero artificial dyes or brick/starch fillers)"],
        "sourcing_details": "Procured directly from single-harvest farmer lots in Andhra Pradesh and Telangana known for clean colour value and aroma.",
        "processing_info": "Whole dried pods undergo mechanical destoning, manual sorting, and low-RPM cool milling to preserve volatile aromatics without scorching.",
        "storage_instructions": "Reseal zipper tightly after each use or transfer to an airtight glass spice jar. Keep away from stove steam and direct light.",
        "nutrition_per_100g": [
            {"nutrient": "Energy", "per_100g": "282 kcal"},
            {"nutrient": "Dietary Fiber", "per_100g": "34.8 g"},
            {"nutrient": "Protein", "per_100g": "13.4 g"},
            {"nutrient": "Total Fat", "per_100g": "14.3 g"},
            {"nutrient": "Carbohydrates", "per_100g": "49.7 g"},
        ],
        "highlights": [
            "Zero Sudan dye, artificial colourants, or anti-caking powders",
            "Handpicked stemless chillies for uniform texture",
            "Cool-ground in hygienic small batches",
        ],
        "related_slugs": ["turmeric", "malabar-black-pepper", "cold-pressed-groundnut-oil"],
    },
    {
        "slug": "cold-pressed-sunflower-oil",
        "name": "Cold-Pressed Virgin Sunflower Oil",
        "subtitle": "Natural Oils • Single-Press Wooden Ghani Extraction",
        "category_slug": "natural-oils",
        "featured": True,
        "featured_order": 4,
        "badge": "Cold Pressed <45°C",
        "short_description": "Unrefined sunflower seed oil extracted slowly under 45°C without hexane solvents, bleaching, or deodorisation.",
        "description": (
            "Pressed gently from clean sun-dried sunflower kernels using traditional low-RPM expellers, "
            "DorReach Cold-Pressed Sunflower Oil delivers light, delicate cooking versatility while "
            "retaining natural Vitamin E tocopherols."
        ),
        "default_pack_size": "500 ml",
        "image_keys": ["sunflower_oil_main", "quality_check", "produce_bags"],
        "gallery_captions": [
            "1L Virgin Cold-Pressed Sunflower Oil in crystal glass bottle",
            "Raw seed cleanliness & moisture verification",
            "Gravity-settled unrefined oil storage lot",
        ],
        "variants": [
            {"sku": "DR-SFO-500ML", "pack_size": "500 ml", "label": "500 ml Glass Bottle", "price": 345, "mrp": 380, "stock": 38},
            {"sku": "DR-SFO-1L", "pack_size": "1 L", "label": "1 L Glass Bottle", "price": 660, "mrp": 720, "stock": 28},
            {"sku": "DR-SFO-2L", "pack_size": "2 L", "label": "2 L Twin Pack", "price": 1270, "mrp": 1400, "stock": 15},
        ],
        "ingredients": ["100% Pure Cold-Pressed Sunflower Seed Oil (Zero mineral oil or chemical preservatives)"],
        "sourcing_details": "Seeds procured from Karnataka and Maharashtra sunflower belts and cleaned thoroughly to remove husk dust before pressing.",
        "processing_info": "Single-stage cold mechanical pressing kept below 45°C, followed by 48-hour natural gravity sedimentation and cloth filtration.",
        "storage_instructions": "Store tightly capped in a cool pantry cabinet away from direct sunlight. Use within 6 months of opening for freshest aroma.",
        "nutrition_per_100g": [
            {"nutrient": "Energy", "per_100g": "884 kcal"},
            {"nutrient": "Total Fat", "per_100g": "100 g"},
            {"nutrient": "Polyunsaturated Fat (PUFA)", "per_100g": "65.7 g"},
            {"nutrient": "Monounsaturated Fat (MUFA)", "per_100g": "19.5 g"},
            {"nutrient": "Vitamin E", "per_100g": "41.1 mg"},
        ],
        "highlights": [
            "Zero hexane solvent extraction or chemical bleaching",
            "Single cold press retains natural Vitamin E",
            "Light neutral aroma ideal for everyday sautéing & baking",
        ],
        "related_slugs": ["cold-pressed-groundnut-oil", "virgin-coconut-oil", "ghee"],
    },
    {
        "slug": "cold-pressed-groundnut-oil",
        "name": "Cold-Pressed Groundnut Oil",
        "subtitle": "Natural Oils • Rich Nutty Aroma & High Smoke Point",
        "category_slug": "natural-oils",
        "featured": False,
        "badge": "Wood-Pressed",
        "short_description": "Unrefined wood-pressed peanut oil made from sorted bold kernels with authentic roasted-nut richness.",
        "description": (
            "Extracted from carefully graded pink-skinned Indian groundnuts without high-heat friction "
            "or chemical refining, our Cold-Pressed Groundnut Oil brings natural nutty depth and "
            "excellent thermal stability for traditional Indian cooking."
        ),
        "default_pack_size": "500 ml",
        "image_keys": ["sunflower_oil_main", "quality_check", "produce_bags"],
        "gallery_captions": [
            "Unrefined cold-pressed edible oil bottle",
            "Hand-sorted bold groundnut kernel inspection",
            "Clean raw kernel storage before wood-press extraction",
        ],
        "variants": [
            {"sku": "DR-GNO-500ML", "pack_size": "500 ml", "label": "500 ml Glass Bottle", "price": 360, "mrp": 395, "stock": 30},
            {"sku": "DR-GNO-1L", "pack_size": "1 L", "label": "1 L Glass Bottle", "price": 690, "mrp": 750, "stock": 24},
            {"sku": "DR-GNO-2L", "pack_size": "2 L", "label": "2 L Family Pack", "price": 1320, "mrp": 1450, "stock": 11},
        ],
        "ingredients": ["100% Pure Cold-Pressed Groundnut (Peanut) Oil"],
        "sourcing_details": "Crafted from sorted Java and Bold variety groundnuts sourced from Anantapur and Saurashtra grower collectives.",
        "processing_info": "Shelled kernels are moisture-checked, lightly cleaned, and pressed in slow wooden/steel cold expellers without chemical deodorisers.",
        "storage_instructions": "Keep in a cool dark cupboard tightly closed. Natural sediment at the bottom is harmless unfiltered nut particulate.",
        "nutrition_per_100g": [
            {"nutrient": "Energy", "per_100g": "884 kcal"},
            {"nutrient": "Total Fat", "per_100g": "100 g"},
            {"nutrient": "Monounsaturated Fat (MUFA)", "per_100g": "46.2 g"},
            {"nutrient": "Polyunsaturated Fat (PUFA)", "per_100g": "32.0 g"},
            {"nutrient": "Trans Fat", "per_100g": "0.0 g"},
        ],
        "highlights": [
            "Rich in natural monounsaturated fatty acids (MUFA)",
            "Zero palm oil blending or solvent extraction",
            "Ideal for tadka, roasting, and traditional frying",
        ],
        "related_slugs": ["cold-pressed-sunflower-oil", "virgin-coconut-oil", "red-chilli"],
    },
    {
        "slug": "virgin-coconut-oil",
        "name": "Virgin Cold-Pressed Coconut Oil",
        "subtitle": "Natural Oils • Crisp Aroma from Fresh Sun-Cured Copra",
        "category_slug": "natural-oils",
        "featured": False,
        "badge": "Cold Pressed",
        "short_description": "Crystal-clear cold-pressed coconut oil pressed from fresh dried white copra for culinary and wellness use.",
        "description": (
            "Pressed from spotless white edible-grade coconut copra sourced from coastal groves, "
            "DorReach Virgin Coconut Oil retains sweet natural coconut fragrance, medium-chain "
            "triglycerides, and zero chemical refining."
        ),
        "default_pack_size": "500 ml",
        "image_keys": ["coconut_oil_main", "copra_main", "quality_check"],
        "gallery_captions": [
            "1L Virgin Coconut Oil in glass bottle",
            "Edible white copra halves prior to cold pressing",
            "Visual purity & moisture verification check",
        ],
        "variants": [
            {"sku": "DR-CCO-500ML", "pack_size": "500 ml", "label": "500 ml Glass Bottle", "price": 405, "mrp": 445, "stock": 32},
            {"sku": "DR-CCO-1L", "pack_size": "1 L", "label": "1 L Glass Bottle", "price": 780, "mrp": 850, "stock": 19},
            {"sku": "DR-CCO-2L", "pack_size": "2 L", "label": "2 L Family Pack", "price": 1490, "mrp": 1640, "stock": 8},
        ],
        "ingredients": ["100% Pure Cold-Pressed Coconut Oil"],
        "sourcing_details": "Harvested from mature coastal coconut palms in Konaseema and Kerala partner groves.",
        "processing_info": "Dry white copra kernels are cold-pressed below 42°C and triple-filtered through micro-cotton pads.",
        "storage_instructions": "Store in a cool dry spot. Naturally solidifies below 24°C — place bottle in warm water for a minute to liquefy.",
        "nutrition_per_100g": [
            {"nutrient": "Energy", "per_100g": "862 kcal"},
            {"nutrient": "Total Fat", "per_100g": "99.9 g"},
            {"nutrient": "Lauric Acid (MCT)", "per_100g": "47.5 g"},
            {"nutrient": "Cholesterol", "per_100g": "0.0 mg"},
        ],
        "highlights": [
            "Pressed from sulfur-free edible white copra",
            "Dual suitability for culinary cooking & personal care",
            "Zero hydrogenation or artificial fragrance",
        ],
        "related_slugs": ["cold-pressed-sunflower-oil", "cold-pressed-groundnut-oil", "edible-white-copra"],
    },
    {
        "slug": "turmeric",
        "name": "High-Curcumin Farm Turmeric Powder",
        "subtitle": "Turmeric • Sun-Cured Whole Fingers Ground Cool",
        "category_slug": "turmeric",
        "featured": False,
        "badge": "High Curcumin",
        "short_description": "Single-origin sun-cured turmeric fingers milled at low temperature to preserve rich curcumin and earthy fragrance.",
        "description": (
            "Grown in mineral-rich soils of Telangana and Maharashtra, our single-origin turmeric "
            "rhizomes are harvested at full maturity, boiled cleanly, sun-dried without chemical polishing, "
            "and slow-milled to retain vibrant saffron-gold colour and natural curcuminoids."
        ),
        "default_pack_size": "500 g",
        "image_keys": ["turmeric_main", "quality_check", "produce_bags"],
        "gallery_captions": [
            "DorReach Natural Turmeric Powder in kraft barrier pouch",
            "Moisture & rhizome cleanliness check",
            "Whole sun-cured fingers awaiting small-batch grinding",
        ],
        "variants": [
            {"sku": "DR-TUR-250G", "pack_size": "250 g", "label": "250 g Kraft Pouch", "price": 165, "mrp": 190, "stock": 50},
            {"sku": "DR-TUR-500G", "pack_size": "500 g", "label": "500 g Kraft Pouch", "price": 300, "mrp": 340, "stock": 40},
            {"sku": "DR-TUR-1KG", "pack_size": "1 kg", "label": "1 kg Pantry Pack", "price": 580, "mrp": 650, "stock": 22},
            {"sku": "DR-TUR-2KG", "pack_size": "2 kg", "label": "2 kg Kitchen Value", "price": 1110, "mrp": 1240, "stock": 12},
        ],
        "ingredients": ["100% Pure Single-Origin Cured Turmeric Rhizomes (Curcuma longa)"],
        "sourcing_details": "Procured directly from Nizamabad and Sangli turmeric farming communities after full 9-month crop maturity.",
        "processing_info": "Unpolished cured fingers are cleaned, tested for moisture under 9%, and cool-milled in food-grade stainless chambers.",
        "storage_instructions": "Keep sealed in an opaque airtight jar away from sunlight and moisture to protect natural curcumin vibrancy.",
        "nutrition_per_100g": [
            {"nutrient": "Energy", "per_100g": "312 kcal"},
            {"nutrient": "Dietary Fiber", "per_100g": "22.7 g"},
            {"nutrient": "Protein", "per_100g": "9.7 g"},
            {"nutrient": "Natural Iron", "per_100g": "41.4 mg"},
        ],
        "highlights": [
            "Zero lead chromate, metanil yellow, or starch dilution",
            "Rich earthy golden-orange colour & aroma",
            "Low-temperature milled to lock in essential oils",
        ],
        "related_slugs": ["red-chilli", "malabar-black-pepper", "honey"],
    },
    {
        "slug": "malabar-black-pepper",
        "name": "Malabar Bold Whole Black Pepper",
        "subtitle": "Spices • Hand-Picked High-Piperine Peppercorns",
        "category_slug": "spices",
        "featured": False,
        "badge": "Single Origin",
        "short_description": "Dense, aromatic sun-dried Malabar black peppercorns sorted for bold berry size and sharp natural piperine bite.",
        "description": (
            "Hand-harvested from shade-grown spice estates in the Western Ghats, DorReach Whole "
            "Black Peppercorns are uniformly graded for heavy berry density, crisp wrinkling, and lingering woody warmth."
        ),
        "default_pack_size": "500 g",
        "image_keys": ["black_pepper_main", "quality_check", "produce_bags"],
        "gallery_captions": [
            "Bold Malabar Whole Black Pepper kraft pack",
            "Berry size & foreign-matter cleaning inspection",
            "Moisture-safe spice storage lot",
        ],
        "variants": [
            {"sku": "DR-PEP-250G", "pack_size": "250 g", "label": "250 g Kraft Pouch", "price": 255, "mrp": 290, "stock": 35},
            {"sku": "DR-PEP-500G", "pack_size": "500 g", "label": "500 g Kraft Pouch", "price": 480, "mrp": 540, "stock": 26},
            {"sku": "DR-PEP-1KG", "pack_size": "1 kg", "label": "1 kg Whole Spice Pack", "price": 920, "mrp": 1040, "stock": 14},
        ],
        "ingredients": ["100% Whole Dried Black Peppercorns (Piper nigrum)"],
        "sourcing_details": "Harvested from small-holder estate growers across Idukki and Wayanad hills.",
        "processing_info": "Cleaned mechanically via spiral separators and gravity graders to remove pinheads and chaff; naturally sun-dried.",
        "storage_instructions": "Store whole in a tightly sealed jar; grind freshly before cooking for peak citrusy-pine aroma.",
        "nutrition_per_100g": [
            {"nutrient": "Energy", "per_100g": "251 kcal"},
            {"nutrient": "Dietary Fiber", "per_100g": "25.3 g"},
            {"nutrient": "Protein", "per_100g": "10.4 g"},
            {"nutrient": "Total Fat", "per_100g": "3.3 g"},
        ],
        "highlights": [
            "Zero mineral oil coating or papaya seed adulteration",
            "Uniform bold berry grading with rich piperine kick",
            "Packed fresh in aroma-lock craft pouches",
        ],
        "related_slugs": ["green-cardamom-elaichi", "whole-nutmeg-jaiphal", "turmeric"],
    },
    {
        "slug": "green-cardamom-elaichi",
        "name": "Bold Green Cardamom (Elaichi)",
        "subtitle": "Spices • 8mm Plump Aromatic Pods with Dark Seeds",
        "category_slug": "spices",
        "featured": False,
        "badge": "8mm Bold Grade",
        "short_description": "Vibrant naturally green cardamom pods packed with essential-oil-rich black seeds for chai, mithai, and biryanis.",
        "description": (
            "Carefully graded 7.5–8mm whole green cardamom pods cured slowly under controlled shade "
            "temperatures to retain vibrant chlorophyll green hue and intense sweet floral aroma."
        ),
        "default_pack_size": "500 g",
        "image_keys": ["elaichi_main", "quality_check", "produce_bags"],
        "gallery_captions": [
            "8mm Bold Green Cardamom in moisture-lock pouch",
            "Pod diameter sieve & seed fill check",
            "Temperature-protected spice storage",
        ],
        "variants": [
            {"sku": "DR-ELA-100G", "pack_size": "100 g", "label": "100 g Aroma Pack", "price": 245, "mrp": 280, "stock": 40},
            {"sku": "DR-ELA-250G", "pack_size": "250 g", "label": "250 g Kraft Pouch", "price": 590, "mrp": 660, "stock": 18},
            {"sku": "DR-ELA-500G", "pack_size": "500 g", "label": "500 g Chef Pack", "price": 1090, "mrp": 1220, "stock": 5},
        ],
        "ingredients": ["100% Whole Dried Green Cardamom Pods (Elettaria cardamomum)"],
        "sourcing_details": "Selected directly from high-elevation spice cooperatives in the Cardamom Hills of Kerala.",
        "processing_info": "Washed gently and kiln-cured on low controlled heat without artificial green dye, then sieve-graded by pod diameter.",
        "storage_instructions": "Keep sealed in an airtight glass jar away from heat and moisture so volatile cineole oils remain bright.",
        "nutrition_per_100g": [
            {"nutrient": "Energy", "per_100g": "311 kcal"},
            {"nutrient": "Dietary Fiber", "per_100g": "28.0 g"},
            {"nutrient": "Protein", "per_100g": "10.8 g"},
            {"nutrient": "Carbohydrates", "per_100g": "68.5 g"},
        ],
        "highlights": [
            "Plump pods packed with dark aromatic seeds",
            "Zero artificial green colouring",
            "Ideal for masala chai, desserts, and spice blends",
        ],
        "related_slugs": ["malabar-black-pepper", "whole-nutmeg-jaiphal", "honey"],
    },
    {
        "slug": "whole-nutmeg-jaiphal",
        "name": "Whole Shelled Nutmeg (Jaiphal)",
        "subtitle": "Spices • Dense Aromatic Kernels from Western Ghats",
        "category_slug": "spices",
        "featured": False,
        "badge": "Estate Graded",
        "short_description": "Whole sound nutmeg kernels rich in warm, sweet-spicy essential oils for culinary and festive preparations.",
        "description": (
            "Selected for heavy kernel density and marble-textured interiors, DorReach Whole Shelled "
            "Nutmeg delivers unmistakable warm fragrance when freshly grated over desserts, gravies, and traditional tonics."
        ),
        "default_pack_size": "500 g",
        "image_keys": ["nutmeg_main", "quality_check", "produce_bags"],
        "gallery_captions": [
            "Whole Nutmeg (Jaiphal) kraft pouch",
            "Sound kernel density and moisture screening",
            "Cleaned spice batch prior to sealing",
        ],
        "variants": [
            {"sku": "DR-NTM-250G", "pack_size": "250 g", "label": "250 g Kraft Pouch", "price": 350, "mrp": 395, "stock": 28},
            {"sku": "DR-NTM-500G", "pack_size": "500 g", "label": "500 g Kraft Pouch", "price": 650, "mrp": 720, "stock": 17},
            {"sku": "DR-NTM-1KG", "pack_size": "1 kg", "label": "1 kg Pantry Pack", "price": 1260, "mrp": 1400, "stock": 9},
        ],
        "ingredients": ["100% Whole Dried Shelled Nutmeg Kernels (Myristica fragrans)"],
        "sourcing_details": "Collected from established homestead spice orchards across central Kerala.",
        "processing_info": "Sun-cured inside the outer shell, gently cracked, and visually hand-sorted to eliminate hollow kernels.",
        "storage_instructions": "Store whole kernels in an airtight jar; grate only the required amount per recipe to retain full fragrance.",
        "nutrition_per_100g": [
            {"nutrient": "Energy", "per_100g": "525 kcal"},
            {"nutrient": "Dietary Fiber", "per_100g": "20.8 g"},
            {"nutrient": "Total Fat", "per_100g": "36.3 g"},
            {"nutrient": "Protein", "per_100g": "5.8 g"},
        ],
        "highlights": [
            "Sound whole kernels with rich marbling",
            "Zero bleaching or lime coating",
            "Long natural shelf life when stored whole",
        ],
        "related_slugs": ["green-cardamom-elaichi", "malabar-black-pepper", "edible-white-copra"],
    },
    {
        "slug": "edible-white-copra",
        "name": "Edible White Copra (Dried Coconut)",
        "subtitle": "Spices & Pantry • Sun-Cured Crisp Coconut Kernels",
        "category_slug": "spices",
        "featured": False,
        "badge": "Sulfur-Free",
        "short_description": "Sweet, crisp white dried coconut kernels cured cleanly without sulfur fumigation for chutneys, sweets, and oil pressing.",
        "description": (
            "Derived from mature, naturally fallen coastal coconuts, DorReach Edible Copra offers clean "
            "creamy-white kernel flesh with rich natural coconut sweetness and high lauric oil content."
        ),
        "default_pack_size": "500 g",
        "image_keys": ["copra_main", "coconut_oil_main", "quality_check"],
        "gallery_captions": [
            "Edible dried white copra slices in kraft pouch",
            "Cold-pressed oil potential from pure white copra",
            "Moisture check (<6%) to prevent mold",
        ],
        "variants": [
            {"sku": "DR-CPR-500G", "pack_size": "500 g", "label": "500 g Kraft Pouch", "price": 210, "mrp": 240, "stock": 42},
            {"sku": "DR-CPR-1KG", "pack_size": "1 kg", "label": "1 kg Family Pack", "price": 390, "mrp": 440, "stock": 24},
        ],
        "ingredients": ["100% Pure Dried Mature Coconut Kernel"],
        "sourcing_details": "Grown and dried cleanly by coastal farming collectives in Andhra Pradesh and Tamil Nadu.",
        "processing_info": "Hot-air and solar-tunnel dried down below 6% moisture without sulfur smoke or optical brighteners.",
        "storage_instructions": "Store in a cool dry container tightly closed; refrigerate in humid coastal weather for crisp crunch.",
        "nutrition_per_100g": [
            {"nutrient": "Energy", "per_100g": "660 kcal"},
            {"nutrient": "Dietary Fiber", "per_100g": "16.3 g"},
            {"nutrient": "Total Fat", "per_100g": "64.5 g"},
            {"nutrient": "Protein", "per_100g": "6.9 g"},
        ],
        "highlights": [
            "Zero sulfur fumigation or bleaching",
            "Naturally sweet crunch for spice masalas & desserts",
            "Checked below 6% moisture for freshness",
        ],
        "related_slugs": ["virgin-coconut-oil", "whole-nutmeg-jaiphal", "green-cardamom-elaichi"],
    },
]


def copy_seed_assets(uploads_dir: Path) -> dict[str, str]:
    target_dir = uploads_dir / "products"
    target_dir.mkdir(parents=True, exist_ok=True)
    url_map: dict[str, str] = {}

    for key, (src, dest_name) in ASSET_MAP.items():
        if not src.is_file():
            raise FileNotFoundError(f"Seed asset missing: {src}")
        dest = target_dir / dest_name
        if not dest.exists() or dest.stat().st_size != src.stat().st_size:
            shutil.copy2(src, dest)
        url_map[key] = f"/uploads/products/{dest_name}"

    return url_map


async def seed_catalog(*, update_existing: bool = False) -> None:
    settings = get_settings()
    asset_urls = copy_seed_assets(settings.uploads_path)
    print(f"[seed_products] Copied/verified {len(asset_urls)} product image asset(s).")

    await db_manager.connect()
    try:
        db = db_manager.get_database()
        categories_service = CategoriesService(db)
        products_service = ProductsService(db)

        category_ids: dict[str, str] = {}
        created_cats = 0
        for cat in SEED_CATEGORIES:
            existing = await categories_service.get_raw_by_id_or_slug(cat["slug"])
            image_url = asset_urls[cat["image_key"]]
            if existing is None:
                created = await categories_service.create(
                    CategoryCreateRequest(
                        name=cat["name"],
                        slug=cat["slug"],
                        description=cat["description"],
                        image=image_url,
                        sort_order=cat["sort_order"],
                        active=True,
                    )
                )
                category_ids[cat["slug"]] = created["id"]
                created_cats += 1
            else:
                category_ids[cat["slug"]] = str(existing["_id"])

        created_prods = 0
        updated_prods = 0
        skipped_prods = 0

        for prod in SEED_PRODUCTS:
            cat_id = category_ids[prod["category_slug"]]
            images = [asset_urls[k] for k in prod["image_keys"]]
            existing = await products_service.repo.find_by_slug(prod["slug"])

            if existing is None:
                await products_service.create(
                    ProductCreateRequest(
                        name=prod["name"],
                        slug=prod["slug"],
                        subtitle=prod["subtitle"],
                        badge=prod["badge"],
                        short_description=prod["short_description"],
                        description=prod["description"],
                        category_id=cat_id,
                        images=images,
                        gallery_captions=prod["gallery_captions"],
                        variants=[ProductVariantInput(**v) for v in prod["variants"]],
                        default_pack_size=prod["default_pack_size"],
                        active=True,
                        featured=prod["featured"],
                        featured_order=prod.get("featured_order"),
                        ingredients=prod["ingredients"],
                        sourcing_details=prod["sourcing_details"],
                        processing_info=prod["processing_info"],
                        storage_instructions=prod["storage_instructions"],
                        nutrition_per_100g=[NutritionRowInput(**n) for n in prod["nutrition_per_100g"]],
                        highlights=prod["highlights"],
                        related_slugs=prod["related_slugs"],
                    )
                )
                created_prods += 1
            elif update_existing:
                await products_service.update(
                    str(existing["_id"]),
                    ProductUpdateRequest(
                        name=prod["name"],
                        subtitle=prod["subtitle"],
                        badge=prod["badge"],
                        short_description=prod["short_description"],
                        description=prod["description"],
                        category_id=cat_id,
                        images=images,
                        gallery_captions=prod["gallery_captions"],
                        default_pack_size=prod["default_pack_size"],
                        featured=prod["featured"],
                        featured_order=prod.get("featured_order"),
                        ingredients=prod["ingredients"],
                        sourcing_details=prod["sourcing_details"],
                        processing_info=prod["processing_info"],
                        storage_instructions=prod["storage_instructions"],
                        nutrition_per_100g=[NutritionRowInput(**n) for n in prod["nutrition_per_100g"]],
                        highlights=prod["highlights"],
                        related_slugs=prod["related_slugs"],
                    ),
                )
                updated_prods += 1
            else:
                skipped_prods += 1

        print(
            f"[seed_products] Categories created={created_cats} (total={len(category_ids)}); "
            f"Products created={created_prods}, updated={updated_prods}, skipped={skipped_prods}."
        )
    finally:
        await db_manager.close()


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed DorReach categories and own products.")
    parser.add_argument(
        "--update",
        action="store_true",
        help="Refresh metadata/images for existing products without overwriting live variant stock.",
    )
    args = parser.parse_args()
    asyncio.run(seed_catalog(update_existing=args.update))


if __name__ == "__main__":
    main()
