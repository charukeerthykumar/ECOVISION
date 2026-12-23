"""Smart waste segregation guidance mapped directly to YOLOv8 model classes."""

from __future__ import annotations

from typing import Any, Dict, List

SEGREGATION_GUIDE: Dict[str, Dict[str, Any]] = {
    "cardboard": {
        "model_class": "cardboard",
        "class_id": 0,
        "display_name": "Cardboard",
        "stream_type": "Dry Recyclable (Fiber)",
        "recyclability": "Highly Recyclable",
        "color": "#B45309",
        "badge_bg": "#FEF3C7",
        "badge_text": "#92400E",
        "summary": "Corrugated shipping boxes, packaging cartons, and clean paperboard.",
        "examples": [
            "Corrugated delivery and shipping boxes",
            "Cereal, shoe, and dry-food cartons",
            "Clean cardboard sleeves and dividers",
            "Paperboard packaging inserts",
        ],
        "disposal_method": (
            "Remove packing tape, staples, and plastic liners where possible. Flatten boxes "
            "completely to save collection space and keep them dry until pickup or drop-off."
        ),
        "recycling_info": (
            "Clean, dry cardboard can be pulped and recycled 5 to 7 times into new boxes, "
            "paperboard, and molded fiber packaging. Grease-soaked cardboard (such as heavily "
            "soiled pizza boxes) degrades pulp quality and usually belongs in organics or residual waste."
        ),
        "environmental_benefits": (
            "Recycling 1 metric ton of cardboard saves approximately 17 trees, 7,000 gallons "
            "of water, and significant landfill methane emissions compared to virgin pulp."
        ),
        "precautions": [
            "Keep dry — wet or moldy cardboard is often rejected by material recovery facilities.",
            "Separate food-contaminated sections before placing clean parts in recycling.",
            "Remove polystyrene foam inserts and bubble wrap prior to disposal.",
        ],
        "municipal_note": (
            "Bin colors and curbside rules vary by municipality; verify local dry-recyclable or "
            "paper-stream guidelines in your city or campus."
        ),
    },
    "glass": {
        "model_class": "glass",
        "class_id": 1,
        "display_name": "Glass",
        "stream_type": "Dry Recyclable (Inert Container)",
        "recyclability": "Infinitely Recyclable",
        "color": "#0284C7",
        "badge_bg": "#E0F2FE",
        "badge_text": "#075985",
        "summary": "Glass beverage bottles, food jars, and non-heat-treated container glass.",
        "examples": [
            "Clear, green, and amber beverage bottles",
            "Sauce, jam, and pickle jars",
            "Cosmetic and condiment glass containers",
        ],
        "disposal_method": (
            "Empty and lightly rinse food or beverage residue. Remove metal or plastic caps "
            "(recycle caps separately if accepted locally) and place containers intact in glass "
            "recycling or designated drop-off points."
        ),
        "recycling_info": (
            "Container glass can be melted and remade endlessly into cullet without loss of "
            "purity or structural strength. Heat-resistant borosilicate glass, mirrors, window "
            "panes, and ceramics have different melting points and must NOT be mixed with bottle glass."
        ),
        "environmental_benefits": (
            "Using recycled glass cullet lowers furnace melting temperatures, cutting energy "
            "consumption by roughly 20–30% and reducing raw silica sand, soda ash, and limestone mining."
        ),
        "precautions": [
            "Handle cracked or broken glass with puncture-resistant gloves; wrap shards safely if local rules prohibit loose broken glass in recycling.",
            "Do not mix light bulbs, Pyrex bakeware, ceramics, or mirrors into container glass streams.",
        ],
        "municipal_note": (
            "Some municipalities require color-separated glass drop-off while others accept mixed "
            "containers; always check local collection rules."
        ),
    },
    "kitchen waste": {
        "model_class": "kitchen waste",
        "class_id": 2,
        "display_name": "Kitchen Waste",
        "stream_type": "Wet / Organic Compostable",
        "recyclability": "Compostable / Biogas Feedstock",
        "color": "#059669",
        "badge_bg": "#D1FAE5",
        "badge_text": "#065F46",
        "summary": "Biodegradable food scraps, peels, coffee grounds, and organic kitchen residue.",
        "examples": [
            "Fruit and vegetable peels, cores, and trimmings",
            "Coffee grounds, tea leaves (without plastic bags)",
            "Eggshells, stale bread, and cooked food scraps",
            "Garden clippings and wilted kitchen herbs",
        ],
        "disposal_method": (
            "Drain excess liquids and separate completely from plastic wrappers, foil, or "
            "rubber bands. Transfer to an organic compost bin, municipal green/wet waste bin, "
            "or anaerobic digester."
        ),
        "recycling_info": (
            "Organic kitchen waste decomposes aerobically into nutrient-rich compost soil "
            "amendment or anaerobically into biogas (renewable methane) and digestate fertilizer. "
            "Home composters typically avoid meat, dairy, and heavy oils, whereas municipal "
            "industrial composting often accepts them."
        ),
        "environmental_benefits": (
            "Diverting food waste from landfills prevents uncontrolled anaerobic methane generation "
            "and returns essential carbon and nutrients back into agricultural soils."
        ),
        "precautions": [
            "Remove produce stickers, twist ties, and cling film before composting.",
            "Keep organic bins covered to prevent odors and pests.",
            "Avoid putting pet waste, cooking oil batches, or synthetic materials into food compost.",
        ],
        "municipal_note": (
            "Accepted organic items (such as meat, bones, or compostable liners) and wet-bin "
            "colors differ across municipalities and campus facilities."
        ),
    },
    "metal": {
        "model_class": "metal",
        "class_id": 3,
        "display_name": "Metal",
        "stream_type": "Dry Recyclable (Ferrous & Non-Ferrous)",
        "recyclability": "Infinitely Recyclable",
        "color": "#475569",
        "badge_bg": "#F1F5F9",
        "badge_text": "#334155",
        "summary": "Aluminum beverage cans, steel food tins, clean foil, and household scrap metal.",
        "examples": [
            "Aluminum soda and energy-drink cans",
            "Tin-plated steel food and soup cans",
            "Clean aluminum foil and baking trays",
            "Metal jar lids and bottle caps",
        ],
        "disposal_method": (
            "Empty and rinse cans to remove food residue. Tuck sharp tin lids safely inside the "
            "can if crushed, and ball clean aluminum foil to at least golf-ball size so sorting "
            "machinery can capture it."
        ),
        "recycling_info": (
            "Both aluminum and steel can be remelted repeatedly without degrading metallurgical "
            "quality. Automated eddy-current separators recover aluminum while magnets easily "
            "pull ferrous steel cans from mixed streams."
        ),
        "environmental_benefits": (
            "Recycling aluminum saves up to 95% of the energy required to produce primary aluminum "
            "from bauxite ore, and recycling steel cuts iron-ore mining and CO2 emissions dramatically."
        ),
        "precautions": [
            "Watch for sharp edges on opened food tins and bent metal tabs.",
            "Pressurized aerosol cans or paint tins with hazardous contents require special hazardous-waste handling, not standard recycling.",
        ],
        "municipal_note": (
            "Check local municipal guidelines for scrap metal, aerosol cans, and small metal caps, as "
            "curbside acceptance and bin colors vary by locality."
        ),
    },
    "paper": {
        "model_class": "paper",
        "class_id": 4,
        "display_name": "Paper",
        "stream_type": "Dry Recyclable (Fiber)",
        "recyclability": "Recyclable (4–6 Cycles)",
        "color": "#2563EB",
        "badge_bg": "#DBEAFE",
        "badge_text": "#1E40AF",
        "summary": "Office paper, notebooks, newspapers, magazines, flyers, and clean paper bags.",
        "examples": [
            "Printed office sheets, exam papers, and notebooks",
            "Newspapers, catalogs, and magazines",
            "Envelopes (remove plastic windows if required locally)",
            "Clean kraft paper bags and flyers",
        ],
        "disposal_method": (
            "Keep paper clean, dry, and uncrumpled where possible. Remove plastic spiral bindings, "
            "laminated covers, and large metal clips before placing in paper or dry recycling."
        ),
        "recycling_info": (
            "Recovered paper is de-inked, screened, and repulped into newsprint, tissue, office "
            "paper, and packaging board. Shredded paper often falls through optical sorters unless "
            "contained in a sealed paper bag per local rules."
        ),
        "environmental_benefits": (
            "Paper recycling reduces deforestation pressure, cuts pulping water and energy demand "
            "by ~40–60%, and prevents organic fiber from generating methane in landfills."
        ),
        "precautions": [
            "Do not recycle thermal receipts (often coated with BPA/BPS), waxed paper, used tissues, or soiled paper plates.",
            "Keep paper separated from wet kitchen waste to prevent fiber contamination.",
        ],
        "municipal_note": (
            "Some cities collect paper separately from containers while others use single-stream "
            "bins; follow your local municipal or institutional sorting chart."
        ),
    },
    "plastic": {
        "model_class": "plastic",
        "class_id": 5,
        "display_name": "Plastic",
        "stream_type": "Dry Recyclable / Polymer-Dependent",
        "recyclability": "Resin-Dependent (Check #1–#7 Code)",
        "color": "#0D9488",
        "badge_bg": "#CCFBF1",
        "badge_text": "#115E59",
        "summary": "PET bottles, HDPE jugs, rigid containers, and everyday polymer packaging.",
        "examples": [
            "PET (#1) water and soda bottles",
            "HDPE (#2) milk jugs, detergent, and shampoo bottles",
            "PP (#5) yogurt tubs, food containers, and bottle caps",
            "Rigid plastic packaging and trays",
        ],
        "disposal_method": (
            "Empty, rinse food or chemical residues, and dry containers. Check the resin "
            "identification code (#1–#7) stamped on the bottom; leave caps on PET/HDPE bottles "
            "if recommended locally so small caps are not lost during sorting."
        ),
        "recycling_info": (
            "PET (#1) and HDPE (#2) have the strongest global recycling markets and are reprocessed "
            "into textiles, strapping, and new containers. Thin plastic films, multi-layer snack "
            "pouches, and polystyrene (#6) typically require specialized drop-off rather than curbside bins."
        ),
        "environmental_benefits": (
            "Properly segregating plastics lowers petroleum feedstock extraction, cuts marine and "
            "soil microplastic pollution, and reduces greenhouse gas emissions from incineration."
        ),
        "precautions": [
            "Never burn waste plastic—open burning releases toxic dioxins and furans.",
            "Containers that held motor oil, pesticides, or hazardous chemicals must go to hazardous waste collection.",
            "Keep flexible plastic bags out of curbside carts where they jam sorting rollers.",
        ],
        "municipal_note": (
            "Accepted resin numbers (#1, #2, #5, etc.) and bin designations differ significantly "
            "between municipal recycling programs; always check local rules."
        ),
    },
    "rubber": {
        "model_class": "rubber",
        "class_id": 6,
        "display_name": "Rubber",
        "stream_type": "Special / Non-Curbside Recyclable",
        "recyclability": "Specialized Recycling Only",
        "color": "#7C3AED",
        "badge_bg": "#EDE9FE",
        "badge_text": "#5B21B6",
        "summary": "Tires, rubber bands, footwear soles, hoses, gaskets, and elastomer products.",
        "examples": [
            "Scrap rubber bands, seals, and gaskets",
            "Worn rubber gloves, mats, and footwear soles",
            "Bicycle tubes and automotive tires",
            "Rubber hoses and industrial elastomer offcuts",
        ],
        "disposal_method": (
            "Do NOT place rubber items in standard curbside paper/plastic/metal recycling bins. "
            "Take tires and large rubber goods to authorized tire dealers, municipal bulk-waste "
            "centers, or specialized rubber recyclers; small non-recyclable scraps go to residual waste."
        ),
        "recycling_info": (
            "Vulcanized rubber cannot simply be melted like thermoplastics. Specialized facilities "
            "shred and devulcanize rubber into crumb rubber used for playground surfacing, athletic "
            "tracks, molded mats, and rubberized asphalt."
        ),
        "environmental_benefits": (
            "Diverting rubber from landfills and illegal dumps prevents persistent soil pollution, "
            "mosquito breeding in water-trapping scrap tires, and toxic tire fires."
        ),
        "precautions": [
            "Never burn rubber waste—combustion produces hazardous smoke, heavy metals, and toxic gases.",
            "Wash off chemical or oil contamination before dropping off rubber mats or industrial parts.",
        ],
        "municipal_note": (
            "Municipalities handle rubber and end-of-life tires through dedicated take-back or "
            "civic amenity depots rather than standard household bins."
        ),
    },
}


def get_all_segregation_guides() -> List[Dict[str, Any]]:
    """Return segregation guidance for all 7 supported waste categories in class ID order."""
    return sorted(SEGREGATION_GUIDE.values(), key=lambda item: item["class_id"])


def get_segregation_for_category(category_name: str) -> Dict[str, Any] | None:
    """Lookup segregation guidance by exact or case-insensitive model class name."""
    if not category_name:
        return None
    normalized = category_name.strip().lower()
    return SEGREGATION_GUIDE.get(normalized)
