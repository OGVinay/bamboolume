/**
 * BAMBOOLUME Home Patio & Hospitality Bulk Pricing Packs
 * 4-Pack Home Patio (4–5 units): 12% OFF
 * Tier 1 Venue Starter (6–11 units): 15% OFF • Tier 2 Full Terrace (12+ units): 25% OFF + Free Priority Shipping
 */
/**
 * Shared Shopify-exact discount helpers (cent-truncated per unit / order,
 * matching Storefront Checkout calculations to the penny).
 */
window.BAMBOOLUME_PRICING = {
  calcUnitDiscountTotal(unitPrice, units, discountPct) {
    const cleanUnits = Math.max(0, Number(units) || 0);
    const regularTotal = Number((Number(unitPrice || 0) * cleanUnits).toFixed(2));
    if (!discountPct || cleanUnits <= 0) {
      return { regularTotal, discountAmount: 0, netTotal: regularTotal };
    }
    const unitDiscCents = Math.floor(Number(unitPrice) * Number(discountPct) + 1e-6);
    const discountAmount = Number(((unitDiscCents * cleanUnits) / 100).toFixed(2));
    const netTotal = Math.max(0, Number((regularTotal - discountAmount).toFixed(2)));
    return { regularTotal, discountAmount, netTotal };
  },
  calcTruncatedPercentDiscount(amount, discountFraction) {
    return Math.floor(Number(amount || 0) * Number(discountFraction || 0) * 100 + 1e-6) / 100;
  },
  calcMixedKitTotals(items = [], products = []) {
    const resolveProduct = id => products.find(p => p.id === id);
    const totalUnits = items.reduce((sum, item) => sum + Math.max(0, Number(item.qty) || 0), 0);
    const tier = [...HOSPITALITY_BULK_PACKS]
      .sort((a, b) => b.qty - a.qty)
      .find(pack => totalUnits >= pack.qty) || HOSPITALITY_BULK_PACKS[0];
    const discountPct = tier?.discountPct || 0;

    let regularTotal = 0;
    let discountAmount = 0;
    let netTotal = 0;
    for (const item of items) {
      const product = resolveProduct(item.productId);
      const size = item.sizeId && product?.variants?.sizes
        ? product.variants.sizes.find(s => s.id === item.sizeId)
        : null;
      const unitPrice = size ? size.price : (product?.price || 0);
      const line = this.calcUnitDiscountTotal(unitPrice, item.qty, discountPct);
      regularTotal += line.regularTotal;
      discountAmount += line.discountAmount;
      netTotal += line.netTotal;
    }
    return {
      totalUnits,
      discountPct,
      tierName: tier?.tierName || "Standard",
      regularTotal: Number(regularTotal.toFixed(2)),
      discountAmount: Number(discountAmount.toFixed(2)),
      netTotal: Number(netTotal.toFixed(2))
    };
  }
};

const HOSPITALITY_BULK_PACKS = [
  {
    qty: 1,
    tierName: "Single Unit",
    title: "1 Lamp (Single Unit)",
    subtitle: "Standard price",
    discountPct: 0,
    badge: ""
  },
  {
    qty: 4,
    tierName: "Home Patio Pack",
    title: "4-Pack (Home Patio)",
    subtitle: "Save 12%",
    discountPct: 12,
    badge: "Home Patio Combo"
  },
  {
    qty: 6,
    tierName: "Venue Starter Pack",
    title: "6-Pack (Small Lounge / Pergola)",
    subtitle: "Save 15%",
    discountPct: 15,
    badge: "Most Popular for Cafes"
  },
  {
    qty: 12,
    tierName: "Full Terrace Pack",
    title: "12-Pack (Full Terrace / Venue)",
    subtitle: "Save 25%",
    discountPct: 25,
    badge: "Best Value • Free Priority Shipping"
  }
];
const STANDARD_COMBO_OFFERS = HOSPITALITY_BULK_PACKS;

const PRODUCTS_DATA = [
  {
    id: "lantern-1",
    slug: "zen-pavilion-hanging-solar-lantern",
    url: "/products/zen-pavilion-hanging-solar-lantern.html",
    name: "The Zen Pavilion Hanging Solar Lantern",
    category: "hanging",
    price: 67.99,
    rating: null,
    reviewsCount: 0,
    badge: "hot",
    badgeText: "2 SIZE OPTIONS",
    inStock: true,
    stockCount: 18,
    isFeatured: true,
    image: "/assets/bamboo_hanging_patio_primary.jpg",
    gallery: [
      "/assets/bamboo_hanging_patio_primary.jpg",
      "/assets/bamboo_hanging_dining_canopy.jpg",
      "/assets/bamboo_hanging_small_22cm.jpg",
      "/assets/bamboo_hanging_large_24cm.jpg",
      "/assets/bamboo_hanging_lantern.jpg"
    ],
    dimensionsText: "Small: 22 cm × 16 cm (8.7\" × 6.3\") • Large: 24 cm × 20 cm (9.4\" × 7.9\")",
    weightText: "370 g (0.82 lbs) / 510 g (1.12 lbs)",
    scaleNote: "Sized like a classic porch pendant — Small Cylinder (8.7\" tall) suits branches & pergolas; Large Teardrop Urn (9.4\" tall) anchors dining canopies.",
    description: "Woven bamboo-finish outdoor hanging lantern with a twisted natural jute rope handle and top-mounted solar cap. Available in Small Cylinder (22 cm / 8.7 in tall, 370 g) and Large Teardrop Urn (24 cm / 9.4 in tall, 510 g). Charges in 6–8 hours of direct sunlight for 6–10 hours of warm ambient evening light.",
    specs: [
      "Dimensions: Small Cylinder 22 cm H × 16 cm Dia (8.7\" × 6.3\") | Large Teardrop 24 cm H × 20 cm Dia (9.4\" × 7.9\")",
      "Weight: Small 370 g (13.1 oz / 0.82 lbs) | Large 510 g (18.0 oz / 1.12 lbs)",
      "Material: All-Weather Woven Bamboo-Look Rattan Shade with Natural Jute Hanging Rope",
      "Solar Panel & Battery: Polycrystalline Silicon Solar Lid with Replaceable 1.2V 600mAh Ni-MH AA Cell",
      "Light & Runtime: Warm 2700K Ambient LED • Auto Dusk Sensor • 6–10 Hours after 6–8 Hours Sun",
      "Weather Rating: IP65 Rain & Sprinkler Safe Outdoor Housing"
    ],
    solarSpecs: {
      panel: "Integrated Polycrystalline Solar Cap",
      battery: "Replaceable 1.2V 600mAh Ni-MH AA",
      runtime: "6 - 10 Hours (6-8h Direct Sun Charge)",
      dimensions: "22×16cm (8.7×6.3\") / 24×20cm (9.4×7.9\")",
      weight: "370 g (0.82 lbs) / 510 g (1.12 lbs)"
    },
    variants: {
      colors: ["Natural Golden Bamboo", "Smoked Teak Bamboo", "Antique Amber"],
      sizes: [
        {
          id: "small-cylinder",
          label: "Small Cylinder",
          dimension: "22cm × 16cm (8.7\" × 6.3\")",
          height: "22cm / 8.7\"",
          diameter: "16cm / 6.3\"",
          weight: "370 g (0.82 lbs)",
          price: 67.99,
          image: "/assets/bamboo_hanging_small_22cm.jpg",
          desc: "Compact cylindrical weave — 22 cm H × 16 cm Dia (8.7\" × 6.3\"), 370 g (0.82 lbs). Ideal for tree branches, porch hooks, and balcony railings."
        },
        {
          id: "large-teardrop",
          label: "Large Teardrop Urn",
          dimension: "24cm × 20cm (9.4\" × 7.9\")",
          height: "24cm / 9.4\"",
          diameter: "20cm / 7.9\"",
          weight: "510 g (1.12 lbs)",
          price: 109.99,
          image: "/assets/bamboo_hanging_large_24cm.jpg",
          desc: "Fuller teardrop basket weave — 24 cm H × 20 cm Dia (9.4\" × 7.9\"), 510 g (1.12 lbs). Statement silhouette for gazebos and patio eaves."
        }
      ]
    },
    comboOffers: STANDARD_COMBO_OFFERS
  },
  {
    id: "lantern-2",
    slug: "kyoto-kadomatsu-bamboo-stalk-solar",
    url: "/products/kyoto-kadomatsu-bamboo-stalk-solar.html",
    name: "The Kyoto Kadomatsu Bamboo Stalk Solar",
    category: "pathway",
    price: 117.99,
    rating: null,
    reviewsCount: 0,
    badge: "popular",
    badgeText: "3 SIZE OPTIONS",
    inStock: true,
    stockCount: 28,
    isFeatured: true,
    image: "/assets/bamboo_kadomatsu_pathway_primary.jpg",
    gallery: [
      "/assets/bamboo_kadomatsu_pathway_primary.jpg",
      "/assets/bamboo_kadomatsu_lawn_border.jpg",
      "/assets/bamboo_kadomatsu_trio.jpg",
      "/assets/bamboo_stalk_small_30cm.jpg",
      "/assets/bamboo_stalk_medium_40cm.jpg",
      "/assets/bamboo_stalk_large_50cm.jpg"
    ],
    dimensionsText: "30 cm (11.8\"), 40 cm (15.7\"), or 50 cm (19.7\") H × 9.5 cm (3.7\") Dia",
    weightText: "1.56 kg (3.4 lbs) to 3.06 kg (6.7 lbs)",
    scaleNote: "Heavyweight landscape bollards ranging from shin-height (11.8\") to knee-height (19.7\") — anchored solidly among ferns and pathway stones.",
    description: "Inspired by traditional Japanese Kadomatsu bamboo artistry, molded in heavyweight weather-resistant bamboo-textured resin for outdoor longevity. Available in 30 cm (11.8 in), 40 cm (15.7 in), 50 cm (19.7 in), or the 3-Stalk Garden Trio. Delivers a warm internal glow for 6–10 hours after daylight charging.",
    specs: [
      "Dimensions: 9.5 cm (3.7\") Diameter • Heights: Small 30 cm (11.8\"), Medium 40 cm (15.7\"), Large 50 cm (19.7\")",
      "Weight: Small 1.56 kg (3.44 lbs) | Medium 2.06 kg (4.54 lbs) | Large 3.06 kg (6.75 lbs) | Trio 6.68 kg (14.7 lbs)",
      "Material: Heavy-Duty Waterproof Bamboo-Textured Resin & Fiberglass Housing (Won't Split or Rot)",
      "Solar Panel & Battery: Integrated Silicon Solar Collector with Rechargeable Ni-MH / Li-ion Cell",
      "Light & Runtime: Internal Warm 2700K LED Glow • Auto Dusk Sensor • 6–10 Hours after 6–8 Hours Sun",
      "Weather Rating: IP65 Outdoor Landscape Waterproof Construction"
    ],
    solarSpecs: {
      panel: "Top-Integrated Silicon Solar Collector",
      battery: "Rechargeable All-Weather Solar Pack",
      runtime: "6 - 10 Hours (6-8h Direct Sun Charge)",
      dimensions: "30/40/50cm H × 9.5cm Dia (11.8–19.7\" × 3.7\")",
      weight: "1.56 kg – 3.06 kg (3.44 – 6.75 lbs)"
    },
    variants: {
      sizes: [
        {
          id: "small",
          label: "Small",
          dimension: "30cm × 9.5cm (11.8\" × 3.7\")",
          height: "30cm / 11.8\"",
          diameter: "9.5cm / 3.7\"",
          weight: "1.56 kg (3.44 lbs)",
          price: 117.99,
          image: "/assets/bamboo_stalk_small_30cm.jpg",
          desc: "Compact 30 cm H × 9.5 cm Dia (11.8\" × 3.7\"), 1.56 kg (3.44 lbs). Great for stone steps, planters, and low borders."
        },
        {
          id: "medium",
          label: "Medium",
          dimension: "40cm × 9.5cm (15.7\" × 3.7\")",
          height: "40cm / 15.7\"",
          diameter: "9.5cm / 3.7\"",
          weight: "2.06 kg (4.54 lbs)",
          price: 143.99,
          image: "/assets/bamboo_stalk_medium_40cm.jpg",
          desc: "Balanced 40 cm H × 9.5 cm Dia (15.7\" × 3.7\"), 2.06 kg (4.54 lbs). Ideal for garden walkways and shrub beds."
        },
        {
          id: "large",
          label: "Large",
          dimension: "50cm × 9.5cm (19.7\" × 3.7\")",
          height: "50cm / 19.7\"",
          diameter: "9.5cm / 3.7\"",
          weight: "3.06 kg (6.75 lbs)",
          price: 188.99,
          image: "/assets/bamboo_stalk_large_50cm.jpg",
          desc: "Tall 50 cm H × 9.5 cm Dia (19.7\" × 3.7\"), 3.06 kg (6.75 lbs). Architectural focal light for entrances and garden corners."
        },
        {
          id: "trio",
          label: "Complete Trio Set",
          dimension: "30+40+50cm (11.8\"/15.7\"/19.7\")",
          height: "11.8\", 15.7\" & 19.7\"",
          diameter: "9.5cm / 3.7\" each",
          weight: "6.68 kg (14.7 lbs) set",
          price: 383.35,
          originalPrice: 450.97,
          image: "/assets/bamboo_kadomatsu_trio.jpg",
          desc: "All 3 staggered heights (11.8\", 15.7\" & 19.7\" × 3.7\" Dia; 6.68 kg / 14.7 lbs combined) — saves 15% as a cluster."
        }
      ]
    },
    comboOffers: HOSPITALITY_BULK_PACKS
  },
  {
    id: "lantern-3",
    slug: "riviera-terrace-honeycomb-tabletop-lantern",
    url: "/products/riviera-terrace-honeycomb-tabletop-lantern.html",
    name: "The Riviera Terrace Honeycomb Tabletop Solar Lantern",
    category: "tabletop",
    price: 64.99,
    rating: null,
    reviewsCount: 0,
    badge: "artisan",
    badgeText: "ARTISAN PICK",
    inStock: true,
    stockCount: 9,
    isFeatured: true,
    image: "/assets/bamboo_terrace_shadow_primary.jpg",
    gallery: [
      "/assets/bamboo_terrace_shadow_primary.jpg",
      "/assets/bamboo_terrace_dining_patio.jpg",
      "/assets/bamboo_terrace_tabletop.jpg"
    ],
    dimensionsText: "18 cm H × 14.5 cm Dia (7.1\" × 5.7\")",
    weightText: "350 g (12.3 oz / 0.77 lbs)",
    scaleNote: "Compact dining centerpiece size (7.1\" tall × 5.7\" wide) — fits comfortably on bistro tables without blocking dinner conversation.",
    description: "Open-lattice woven bamboo-texture tabletop lantern (18 cm / 7.1 in tall × 14.5 cm / 5.7 in wide, 350 g) engineered for al fresco dining tables and veranda ledges. Projects crisp honeycomb light patterns across table linens for 6–8 hours after daytime solar charging.",
    specs: [
      "Dimensions: 18 cm Height × 14.5 cm Diameter (7.1\" H × 5.7\" Dia)",
      "Weight: 350 g (12.3 oz / 0.77 lbs) — Easy to carry or hang by its twisted rope handle",
      "Material: Durable Weather-Resistant Imitation Bamboo Weave (ABS Polymer) with Twisted Rope Handle",
      "Solar Panel & Battery: Integrated Polycrystalline Solar Panel with Replaceable 1.2V 600mAh Ni-MH AA Battery",
      "Light & Runtime: Warm 2700K LED • Auto Dusk-to-Dawn Switch • 4–8 Hours after 6–8 Hours Sun",
      "Weather Rating: IP65 Splash & Outdoor Rain Resistant"
    ],
    solarSpecs: {
      panel: "Integrated Polycrystalline Solar Panel",
      battery: "Replaceable 1.2V 600mAh Ni-MH AA",
      runtime: "4 - 8 Hours (6-8h Direct Sun Charge)",
      dimensions: "18 cm H × 14.5 cm Dia (7.1\" × 5.7\")",
      weight: "350 g (12.3 oz / 0.77 lbs)"
    },
    variants: {
      colors: ["Natural Golden Bamboo", "Sun-Bleached Sand", "Deep Espresso"]
    },
    comboOffers: STANDARD_COMBO_OFFERS
  },
  {
    id: "lantern-4",
    slug: "taketora-patio-tripod-solar-floor-lantern",
    url: "/products/taketora-patio-tripod-solar-floor-lantern.html",
    name: "The Taketora Patio Tripod Solar Floor Lantern",
    category: "floor",
    price: 96.99,
    rating: null,
    reviewsCount: 0,
    badge: "new",
    badgeText: "NEW ARRIVAL",
    inStock: true,
    stockCount: 14,
    isFeatured: true,
    image: "/assets/bamboo_floor_tower_primary.jpg",
    gallery: [
      "/assets/bamboo_floor_tower_primary.jpg",
      "/assets/bamboo_floor_tower_dining_patio.jpg",
      "/assets/bamboo_floor_tower_night.jpg",
      "/assets/bamboo_floor_tower_dimensions.jpg"
    ],
    dimensionsText: "58 cm H × 22 cm Base × 12 cm Top (22.8\" × 8.7\" × 4.7\")",
    weightText: "750 g (1.65 lbs)",
    scaleNote: "Stands 22.8\" tall (just above outdoor armchair seat height) — anchors dining patio corners and stucco walls cleanly.",
    description: "Freestanding 58 cm (22.8 in) tall solar floor lantern weighing 750 g (1.65 lbs), raised on slender matte black tripod legs. Vertical woven reed slats encircle a warm filament-style LED to project 360° radial light beams across decks and patios.",
    specs: [
      "Dimensions: 58 cm Standing Height × 22 cm Base Dia × 12 cm Top Collar (22.8\" H × 8.7\" Base × 4.7\" Top)",
      "Weight: 750 g (1.65 lbs) — Lightweight & portable with stable 3-point stance",
      "Material: Vertical Woven Reed-Style Slats on Powder-Coated Matte Black Metal Tripod Frame",
      "Solar Panel & Battery: Top-Mounted Polycrystalline Solar Disc with Replaceable 1.2V 600mAh Ni-MH AA Cell",
      "Light & Runtime: Warm 2700K Ambient LED with Auto Dusk Sensor • 6–8 Hours Glow after 6–8 Hours Sun",
      "Weather Rating: IP65 Outdoor Patio & Deck Weather-Resistant"
    ],
    solarSpecs: {
      panel: "Top-Mounted Polycrystalline Solar Disc",
      battery: "Replaceable 1.2V 600mAh Ni-MH AA",
      runtime: "6 - 8 Hours (6-8h Direct Sun Charge)",
      dimensions: "58×22×12cm (22.8\" H × 8.7\" Base)",
      weight: "750 g (1.65 lbs)"
    },
    variants: {
      colors: ["Natural Blonde Bamboo", "Caramel Smoked Bamboo", "Weathered Driftwood"]
    },
    comboOffers: STANDARD_COMBO_OFFERS
  }
];

const SCENE_KITS = [
  {
    id: "sunset-patio-4",
    name: "Sunset Patio 4-Piece",
    subtitle: "For 2-table terraces & courtyard entryways",
    badge: "HOME PATIO • 12% OFF",
    specNote: "2× Riviera Honeycomb Tabletop + 2× Taketora 58cm Floor Towers • Warm 2700K • IP65",
    items: [
      { productId: "lantern-3", qty: 2, shortLabel: "2× Riviera Tabletop (18cm)" },
      { productId: "lantern-4", qty: 2, shortLabel: "2× Taketora Floor (58cm)" }
    ]
  },
  {
    id: "canopy-bistro-4",
    name: "Canopy & Bistro 4-Lamp",
    subtitle: "Overhead pergola glow paired with table light",
    badge: "MOST VERSATILE • 12% OFF",
    specNote: "2× Zen Pavilion Hanging (22cm) + 2× Riviera Honeycomb Tabletop • Replaceable AA",
    items: [
      { productId: "lantern-1", sizeId: "small-cylinder", qty: 2, shortLabel: "2× Zen Hanging (22cm)" },
      { productId: "lantern-3", qty: 2, shortLabel: "2× Riviera Tabletop (18cm)" }
    ]
  },
  {
    id: "venue-starter-6",
    name: "Full Venue Starter 6-Lamp",
    subtitle: "Four dining tables framed by two floor towers",
    badge: "VENUE STARTER • 15% OFF",
    specNote: "4× Riviera Honeycomb Tabletop + 2× Taketora 58cm Floor Towers • 6–10h Dusk Sensor",
    items: [
      { productId: "lantern-3", qty: 4, shortLabel: "4× Riviera Tabletop (18cm)" },
      { productId: "lantern-4", qty: 2, shortLabel: "2× Taketora Floor (58cm)" }
    ]
  }
];

// Export to global scope
window.PRODUCTS_DATA = PRODUCTS_DATA;
window.SCENE_KITS = SCENE_KITS;
