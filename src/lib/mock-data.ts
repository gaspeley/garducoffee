import {
  BrandConfig,
  Facility,
  HomeBanner,
  MenuCategory,
  MenuItem,
  TagMaster,
} from "@/types/schema";
import { DEFAULT_FALLBACK_ASSET, resolveAssetUrl } from "@/lib/assets";

export { DEFAULT_FALLBACK_ASSET, resolveAssetUrl };

/** Markers identifying specialized Homepage banner slots within `public.home_banners` */
export const STACKED_SUB_BANNER_MARKER = "STACKED_SUB_BANNER";
export const BANNER_SLOT_MARKERS = {
  SINGLE_ROW_2: "SINGLE_ROW_2",
  DUAL_COL_LEFT: "DUAL_COL_LEFT",
  DUAL_COL_RIGHT: "DUAL_COL_RIGHT",
  SINGLE_ROW_4: "SINGLE_ROW_4",
  PROMO_CAROUSEL: "PROMO_CAROUSEL",
  EVENT_CAROUSEL: "EVENT_CAROUSEL",
  SINGLE_ENDING: "SINGLE_ENDING",
} as const;

export function isStackedSubBanner(banner: HomeBanner): boolean {
  return (
    banner.cta_label === STACKED_SUB_BANNER_MARKER ||
    banner.cta_label === BANNER_SLOT_MARKERS.SINGLE_ROW_2 ||
    banner.cta_label === BANNER_SLOT_MARKERS.SINGLE_ROW_4 ||
    banner.cta_label === BANNER_SLOT_MARKERS.SINGLE_ENDING ||
    banner.banner_id.endsWith("-SUB")
  );
}

/**
 * Tab 1 / Table: public.brand_config
 * Reference Pilot: Gardu Coffee (Official Assets)
 */
export const MOCK_BRAND_CONFIG: BrandConfig = {
  id: 1,
  brand_name: "Gardu Coffee",
  tagline: null,
  story_text:
    "Sebuah sudut teduh di tengah ritme kota—menyeduh kopi nusantara pilihan, percakapan hangat, dan kudapan pendamping dari pagi hingga malam.",
  primary_hex: "#0F3D39",
  accent_hex: "#DF5A28",
  surface_dark_hex: "#1F2423",
  open_hours: "08.00 - 22.00",
  address:
    "Jl. Jatihandap Timur No.35\nRT.03/RW.15, Jatihandap, Kec. Mandalajati\nKota Bandung, Jawa Barat 40195",
  maps_lat: -6.8977717,
  maps_lng: 107.6603547,
  maps_place_id: "JmJbmgwLNUVnsfEr9",
  maps_direct_url: "https://maps.app.goo.gl/EFBAfc2j8CqQ5EFm8",
  ig_url: "https://instagram.com/garducoffee",
  tiktok_url: "https://tiktok.com/@garducoffee",
  wa_number: "6281223456789",
  logo_asset: "brand_logo_gardu.png",
  terms_url: "/#terms",
  privacy_url: "/#privacy",
};

/**
 * Tab 2 / Table: public.home_banners
 * Exact Editorial Homepage Sequence (Gambar02 & Video02):
 * 1. Hero (`banner_hero_01.webp` with subtle Gaussian blur)
 * 2. Row 2 Single Static Banner (`banner_pertama.webp`)
 * 3. Row 3 Dual-Column Alternating Banner (`banner_promo_slide_01..04.webp`)
 * 4. Row 4 Single Static Banner (`banner_terakhir.webp`)
 * 5. Row 5 Promo Slide Carousel (`banner_promo_01.webp` & `banner_promo_02.webp`)
 * 6. [Menu Preview + Facilities]
 * 7. Row 8 Event Slide Carousel (`banner_event_01.webp` & `banner_event_02.webp`)
 * 8. Row 9 Ending Single Static Banner (`banner_ending.webp`)
 */
export const MOCK_HOME_BANNERS: HomeBanner[] = [
  // Row 1: Hero Storefront (Gaussian Blur)
  {
    banner_id: "BNR-HERO-01",
    section_slot: "hero",
    media_type: "image",
    asset_filename: "banner_hero_01.webp",
    title: "Gardu Coffee Storefront",
    subtitle: null,
    cta_label: null,
    cta_link: null,
    sort_order: 1,
    is_active: true,
  },

  // Row 2: Single Static Banner 1 (`banner_pertama.webp`)
  {
    banner_id: "BNR-PERTAMA",
    section_slot: "promo",
    media_type: "image",
    asset_filename: "banner_pertama.webp",
    title: null,
    subtitle: null,
    cta_label: BANNER_SLOT_MARKERS.SINGLE_ROW_2,
    cta_link: null,
    sort_order: 1,
    is_active: true,
  },

  // Row 3: Dual-Column Alternating Banner (`banner_promo_slide_01..04.webp`)
  {
    banner_id: "BNR-DUAL-01",
    section_slot: "promo",
    media_type: "image",
    asset_filename: "banner_promo_slide_01.webp",
    title: null,
    subtitle: null,
    cta_label: BANNER_SLOT_MARKERS.DUAL_COL_LEFT,
    cta_link: null,
    sort_order: 2,
    is_active: true,
  },
  {
    banner_id: "BNR-DUAL-02",
    section_slot: "promo",
    media_type: "image",
    asset_filename: "banner_promo_slide_02.webp",
    title: null,
    subtitle: null,
    cta_label: BANNER_SLOT_MARKERS.DUAL_COL_RIGHT,
    cta_link: null,
    sort_order: 3,
    is_active: true,
  },
  {
    banner_id: "BNR-DUAL-03",
    section_slot: "promo",
    media_type: "image",
    asset_filename: "banner_promo_slide_03.webp",
    title: null,
    subtitle: null,
    cta_label: BANNER_SLOT_MARKERS.DUAL_COL_LEFT,
    cta_link: null,
    sort_order: 4,
    is_active: true,
  },
  {
    banner_id: "BNR-DUAL-04",
    section_slot: "promo",
    media_type: "image",
    asset_filename: "banner_promo_slide_04.webp",
    title: null,
    subtitle: null,
    cta_label: BANNER_SLOT_MARKERS.DUAL_COL_RIGHT,
    cta_link: null,
    sort_order: 5,
    is_active: true,
  },

  // Row 4: Single Static Banner 2 (`banner_terakhir.webp`)
  {
    banner_id: "BNR-TERAKHIR",
    section_slot: "promo",
    media_type: "image",
    asset_filename: "banner_terakhir.webp",
    title: null,
    subtitle: null,
    cta_label: BANNER_SLOT_MARKERS.SINGLE_ROW_4,
    cta_link: null,
    sort_order: 6,
    is_active: true,
  },

  // Row 5: Promo Slide Carousel (`banner_promo_01.webp` & `banner_promo_02.webp`)
  {
    banner_id: "BNR-PROMO-01",
    section_slot: "promo",
    media_type: "image",
    asset_filename: "banner_promo_01.webp",
    title: null,
    subtitle: null,
    cta_label: BANNER_SLOT_MARKERS.PROMO_CAROUSEL,
    cta_link: "/menu#cat-coffee",
    sort_order: 7,
    is_active: true,
  },
  {
    banner_id: "BNR-PROMO-02",
    section_slot: "promo",
    media_type: "image",
    asset_filename: "banner_promo_02.webp",
    title: null,
    subtitle: null,
    cta_label: BANNER_SLOT_MARKERS.PROMO_CAROUSEL,
    cta_link: "/menu#cat-coffee",
    sort_order: 8,
    is_active: true,
  },

  // Row 8 (Below Facilities): Event Slide Carousel (`banner_event_01.webp` & `banner_event_02.webp`)
  {
    banner_id: "BNR-EVENT-01",
    section_slot: "event",
    media_type: "image",
    asset_filename: "banner_event_01.webp",
    title: null,
    subtitle: null,
    cta_label: BANNER_SLOT_MARKERS.EVENT_CAROUSEL,
    cta_link: "/menu",
    sort_order: 1,
    is_active: true,
  },
  {
    banner_id: "BNR-EVENT-02",
    section_slot: "event",
    media_type: "image",
    asset_filename: "banner_event_02.webp",
    title: null,
    subtitle: null,
    cta_label: BANNER_SLOT_MARKERS.EVENT_CAROUSEL,
    cta_link: null,
    sort_order: 2,
    is_active: true,
  },

  // Row 9 (Below Event Slide, Above Footer): Ending Single Static Banner (`banner_ending.webp`)
  {
    banner_id: "BNR-ENDING",
    section_slot: "event",
    media_type: "image",
    asset_filename: "banner_ending.webp",
    title: null,
    subtitle: null,
    cta_label: BANNER_SLOT_MARKERS.SINGLE_ENDING,
    cta_link: null,
    sort_order: 10,
    is_active: true,
  },
];

/**
 * Resolves all 8 Homepage banner visual slots cleanly from live Supabase or runtime-store records,
 * with graceful fallback to official Gambar02 defaults if new slot rows haven't been synced yet.
 */
export function resolveHomepageBannerLayout(banners: HomeBanner[]) {
  const active = banners
    .filter((b) => b.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);

  const findMock = (id: string) =>
    MOCK_HOME_BANNERS.find((b) => b.banner_id === id)!;

  const heroBanner =
    active.find((b) => b.section_slot === "hero") ?? findMock("BNR-HERO-01");

  const singlePertama =
    active.find(
      (b) =>
        b.cta_label === BANNER_SLOT_MARKERS.SINGLE_ROW_2 ||
        b.banner_id === "BNR-PERTAMA",
    ) ?? findMock("BNR-PERTAMA");

  const matchedLeft = active.filter(
    (b) =>
      b.cta_label === BANNER_SLOT_MARKERS.DUAL_COL_LEFT ||
      b.banner_id === "BNR-DUAL-01" ||
      b.banner_id === "BNR-DUAL-03",
  );
  const dualLeftSlides =
    matchedLeft.length > 0
      ? matchedLeft
      : [findMock("BNR-DUAL-01"), findMock("BNR-DUAL-03")];

  const matchedRight = active.filter(
    (b) =>
      b.cta_label === BANNER_SLOT_MARKERS.DUAL_COL_RIGHT ||
      b.banner_id === "BNR-DUAL-02" ||
      b.banner_id === "BNR-DUAL-04",
  );
  const dualRightSlides =
    matchedRight.length > 0
      ? matchedRight
      : [findMock("BNR-DUAL-02"), findMock("BNR-DUAL-04")];

  const singleTerakhir =
    active.find(
      (b) =>
        b.cta_label === BANNER_SLOT_MARKERS.SINGLE_ROW_4 ||
        b.banner_id === "BNR-TERAKHIR",
    ) ?? findMock("BNR-TERAKHIR");

  const hasExplicitPromoMarkers = active.some(
    (b) => b.cta_label === BANNER_SLOT_MARKERS.PROMO_CAROUSEL,
  );
  const matchedPromoCarousel = hasExplicitPromoMarkers
    ? active.filter(
        (b) =>
          b.section_slot === "promo" &&
          b.cta_label === BANNER_SLOT_MARKERS.PROMO_CAROUSEL,
      )
    : [];
  const promoSlides =
    matchedPromoCarousel.length > 0
      ? matchedPromoCarousel
      : [findMock("BNR-PROMO-01"), findMock("BNR-PROMO-02")];

  const hasExplicitEventMarkers = active.some(
    (b) => b.cta_label === BANNER_SLOT_MARKERS.EVENT_CAROUSEL,
  );
  const matchedEventCarousel = hasExplicitEventMarkers
    ? active.filter(
        (b) =>
          b.section_slot === "event" &&
          b.cta_label === BANNER_SLOT_MARKERS.EVENT_CAROUSEL,
      )
    : [];
  const eventSlides =
    matchedEventCarousel.length > 0
      ? matchedEventCarousel
      : [findMock("BNR-EVENT-01"), findMock("BNR-EVENT-02")];

  const singleEnding =
    active.find(
      (b) =>
        b.cta_label === BANNER_SLOT_MARKERS.SINGLE_ENDING ||
        b.banner_id === "BNR-ENDING",
    ) ?? findMock("BNR-ENDING");

  return {
    heroBanner,
    singlePertama,
    dualLeftSlides,
    dualRightSlides,
    singleTerakhir,
    promoSlides,
    eventSlides,
    singleEnding,
  };
}

/**
 * Tab 3 / Table: public.menu_categories
 */
export const MOCK_MENU_CATEGORIES: MenuCategory[] = [
  {
    category_id: "CAT-COFFEE",
    category_name: "Coffee",
    slug: "coffee",
    home_cover_asset: "cat_cover_coffee.webp",
    sort_order: 1,
    is_active: true,
  },
  {
    category_id: "CAT-DRINKS",
    category_name: "Drinks",
    slug: "drinks",
    home_cover_asset: "cat_cover_drinks.webp",
    sort_order: 2,
    is_active: true,
  },
  {
    category_id: "CAT-FOOD",
    category_name: "Food",
    slug: "food",
    home_cover_asset: "cat_cover_food.webp",
    sort_order: 3,
    is_active: true,
  },
  {
    category_id: "CAT-FESTIVE",
    category_name: "Festive",
    slug: "festive",
    home_cover_asset: "cat_cover_festive.webp",
    sort_order: 4,
    is_active: true,
  },
];

/**
 * Tab 4 / Table: public.menu_items
 * Expanded Catalog (41 Total Items):
 * - Coffee: 14 items (4 base + 10 additional) using `menu_coffee_iced-americano.webp`
 * - Drinks (Non-Coffee): 9 items (4 base + 5 additional) using `menu_drinks_iced-matcha.webp`
 * - Food: 9 items (4 base + 5 additional) using `menu_food_mie-kuah.webp`
 * - Festive: 9 items (4 base + 5 additional) using `menu_festive_cheese-cake.webp`
 */
export const MOCK_MENU_ITEMS: MenuItem[] = [
  // ==========================================================================
  // 1. COFFEE (14 ITEMS — Dummy Image: menu_coffee_iced-americano.webp)
  // ==========================================================================
  {
    item_id: "MNU-001",
    category_id: "CAT-COFFEE",
    menu_name: "Iced Gardu Americano",
    price: 24000,
    discount_price: 20000,
    description:
      "Double ristretto house blend Jawa Barat di atas es kristal jernih dengan aroma citrus dan dark cacao bersih.",
    tags: ["Iced", "Strong", "No-Milk", "Best-Seller"],
    asset_filename: "menu_coffee_iced-americano.webp",
    is_barista_pick: true,
    is_available: true,
    sort_order: 1,
  },
  {
    item_id: "MNU-002",
    category_id: "CAT-COFFEE",
    menu_name: "Es Kopi Susu Gardu",
    price: 26000,
    discount_price: null,
    description:
      "Espresso full-bodied berpadu susu segar dingin dan gula aren organik sangrai tipis khas racikan rumah.",
    tags: ["Iced", "Creamy", "Sweet", "Best-Seller"],
    asset_filename: "menu_coffee_iced-americano.webp",
    is_barista_pick: true,
    is_available: true,
    sort_order: 2,
  },
  {
    item_id: "MNU-003",
    category_id: "CAT-COFFEE",
    menu_name: "Smoked Butterscotch Latte",
    price: 32000,
    discount_price: 28000,
    description:
      "Karamel butterscotch buatan dapur sendiri dengan sentuhan sea salt tipis di atas silky oat-milk espresso.",
    tags: ["Iced", "Sweet", "Creamy", "Oat-Option"],
    asset_filename: "menu_coffee_iced-americano.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 3,
  },
  {
    item_id: "MNU-004",
    category_id: "CAT-COFFEE",
    menu_name: "Japanese Citrus Cold Drip",
    price: 30000,
    discount_price: null,
    description:
      "Filter manual single-origin Malabar yang diseduh langsung ke atas es dengan kulit jeruk sunkist segar.",
    tags: ["Iced", "Strong", "No-Milk", "Refreshing"],
    asset_filename: "menu_coffee_iced-americano.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 4,
  },
  {
    item_id: "MNU-005",
    category_id: "CAT-COFFEE",
    menu_name: "Classic Hot Cappuccino",
    price: 28000,
    discount_price: null,
    description:
      "Keseimbangan klasik satu shot espresso pekat dengan microfoam susu hangat yang manis alami.",
    tags: ["Hot", "Creamy", "Best-Seller"],
    asset_filename: "menu_coffee_iced-americano.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 5,
  },
  {
    item_id: "MNU-006",
    category_id: "CAT-COFFEE",
    menu_name: "Iced Salted Caramel Macchiato",
    price: 33000,
    discount_price: null,
    description:
      "Susu dingin lembut berlapis vanilla bean, dituang espresso hangat di atasnya dan saus salted caramel.",
    tags: ["Iced", "Sweet", "Creamy"],
    asset_filename: "menu_coffee_iced-americano.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 6,
  },
  {
    item_id: "MNU-007",
    category_id: "CAT-COFFEE",
    menu_name: "Malabar Honey V60 Manual Brew",
    price: 32000,
    discount_price: null,
    description:
      "Seduhan pour-over biji kopi Gunung Puntang proses natural honey dengan notes teh hitam dan jeruk manis.",
    tags: ["Hot", "Strong", "No-Milk"],
    asset_filename: "menu_coffee_iced-americano.webp",
    is_barista_pick: true,
    is_available: true,
    sort_order: 7,
  },
  {
    item_id: "MNU-008",
    category_id: "CAT-COFFEE",
    menu_name: "Gayo Wine Cold Brew 18H",
    price: 34000,
    discount_price: null,
    description:
      "Ekstraksi dingin 18 jam biji Aceh Gayo fermentasi terukur dengan aroma berry matang yang bersih.",
    tags: ["Iced", "Strong", "No-Milk", "Refreshing"],
    asset_filename: "menu_coffee_iced-americano.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 8,
  },
  {
    item_id: "MNU-009",
    category_id: "CAT-COFFEE",
    menu_name: "Iced Hazelnut Praline Latte",
    price: 31000,
    discount_price: null,
    description:
      "Perpaduan kacang hazelnut panggang harum dengan espresso lembut dan susu segar dingin.",
    tags: ["Iced", "Sweet", "Creamy"],
    asset_filename: "menu_coffee_iced-americano.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 9,
  },
  {
    item_id: "MNU-010",
    category_id: "CAT-COFFEE",
    menu_name: "Double Ristretto Flat White",
    price: 29000,
    discount_price: null,
    description:
      "Dua shot pendek ristretto kaya crema disatukan lapisan tipis susu steamed bertekstur beludru.",
    tags: ["Hot", "Strong", "Creamy"],
    asset_filename: "menu_coffee_iced-americano.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 10,
  },
  {
    item_id: "MNU-011",
    category_id: "CAT-COFFEE",
    menu_name: "Dirty Oat Shakerato",
    price: 35000,
    discount_price: 31000,
    description:
      "Espresso dikocok cepat bersama es batu dan brown sugar hingga berbusa halus, disajikan di atas oat milk dingin.",
    tags: ["Iced", "Creamy", "Oat-Option", "Best-Seller"],
    asset_filename: "menu_coffee_iced-americano.webp",
    is_barista_pick: true,
    is_available: true,
    sort_order: 11,
  },
  {
    item_id: "MNU-012",
    category_id: "CAT-COFFEE",
    menu_name: "Iced Mocha Dark Cacao 70%",
    price: 32000,
    discount_price: null,
    description:
      "Lelehan cokelat hitam Bali 70% diseduh bersama espresso house blend dan susu dingin creamy.",
    tags: ["Iced", "Sweet", "Creamy"],
    asset_filename: "menu_coffee_iced-americano.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 12,
  },
  {
    item_id: "MNU-013",
    category_id: "CAT-COFFEE",
    menu_name: "Espresso Tonic Rosemary",
    price: 30000,
    discount_price: null,
    description:
      "Kesegaran sparkling tonic water dan perasan lemon di bawah tuangan espresso serta tangkai rosemary segar.",
    tags: ["Iced", "Refreshing", "No-Milk", "Mocktail"],
    asset_filename: "menu_coffee_iced-americano.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 13,
  },
  {
    item_id: "MNU-014",
    category_id: "CAT-COFFEE",
    menu_name: "Kopi Tubruk Nusantara",
    price: 22000,
    discount_price: null,
    description:
      "Seduhan tradisional biji single-origin pilihan giling medium-fine untuk karakter body tebal dan jujur.",
    tags: ["Hot", "Strong", "No-Milk"],
    asset_filename: "menu_coffee_iced-americano.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 14,
  },

  // ==========================================================================
  // 2. DRINKS / NON-COFFEE (9 ITEMS — Dummy Image: menu_drinks_iced-matcha.webp)
  // ==========================================================================
  {
    item_id: "MNU-015",
    category_id: "CAT-DRINKS",
    menu_name: "Uji Ceremonial Iced Matcha",
    price: 32000,
    discount_price: null,
    description:
      "Matcha Uji first-harvest dikocok hangat menggunakan chasen bambu lalu dituang perlahan ke susu dingin creamy.",
    tags: ["Iced", "Creamy", "Sweet", "Best-Seller"],
    asset_filename: "menu_drinks_iced-matcha.webp",
    is_barista_pick: true,
    is_available: true,
    sort_order: 1,
  },
  {
    item_id: "MNU-016",
    category_id: "CAT-DRINKS",
    menu_name: "Cascara Yuzu Spritz",
    price: 29000,
    discount_price: 25000,
    description:
      "Seduhan kulit ceri kopi kering dengan reduksi yuzu madu, soda halus, dan daun rosemary panggang.",
    tags: ["Iced", "Mocktail", "Refreshing", "No-Milk"],
    asset_filename: "menu_drinks_iced-matcha.webp",
    is_barista_pick: true,
    is_available: true,
    sort_order: 2,
  },
  {
    item_id: "MNU-017",
    category_id: "CAT-DRINKS",
    menu_name: "Spiced Rosella Berry Fizz",
    price: 28000,
    discount_price: null,
    description:
      "Infusi bunga rosella merah, kayu manis tipis, dan jeruk nipis segar dengan sparkling tonic dingin.",
    tags: ["Iced", "Mocktail", "Refreshing", "Sweet", "No-Milk"],
    asset_filename: "menu_drinks_iced-matcha.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 3,
  },
  {
    item_id: "MNU-018",
    category_id: "CAT-DRINKS",
    menu_name: "Hojicha Roasted Oat Latte",
    price: 33000,
    discount_price: null,
    description:
      "Teh hijau panggang Jepang beraroma nutty smoky yang dipadukan oat milk lembut tanpa susu sapi.",
    tags: ["Iced", "Creamy", "Oat-Option"],
    asset_filename: "menu_drinks_iced-matcha.webp",
    is_barista_pick: false,
    is_available: false,
    sort_order: 4,
  },
  {
    item_id: "MNU-019",
    category_id: "CAT-DRINKS",
    menu_name: "Signature Dark Chocolate",
    price: 32000,
    discount_price: null,
    description:
      "Cokelat pekat artisan dengan tekstur kental lembut, disajikan dingin atau hangat sesuai suasana hati.",
    tags: ["Iced", "Sweet", "Creamy", "Best-Seller"],
    asset_filename: "menu_drinks_iced-matcha.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 5,
  },
  {
    item_id: "MNU-020",
    category_id: "CAT-DRINKS",
    menu_name: "Strawberry Matcha Cloud",
    price: 35000,
    discount_price: 31000,
    description:
      "Kompot stroberi segar buatan dapur di dasar gelas, susu dingin, dan foam matcha Uji lembut di atasnya.",
    tags: ["Iced", "Sweet", "Creamy", "Best-Seller"],
    asset_filename: "menu_drinks_iced-matcha.webp",
    is_barista_pick: true,
    is_available: true,
    sort_order: 6,
  },
  {
    item_id: "MNU-021",
    category_id: "CAT-DRINKS",
    menu_name: "Lychee Peach Artisan Tea",
    price: 26000,
    discount_price: null,
    description:
      "Seduhan teh melati dingin dengan buah leci utuh, sari persik harum, dan daun mint segar.",
    tags: ["Iced", "Refreshing", "Sweet", "No-Milk"],
    asset_filename: "menu_drinks_iced-matcha.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 7,
  },
  {
    item_id: "MNU-022",
    category_id: "CAT-DRINKS",
    menu_name: "Passionfruit Lemongrass Cooler",
    price: 29000,
    discount_price: null,
    description:
      "Mocktail tropis markisa asli, serai geprek wangi, madu hutan, dan soda dingin menyegarkan.",
    tags: ["Iced", "Mocktail", "Refreshing", "No-Milk"],
    asset_filename: "menu_drinks_iced-matcha.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 8,
  },
  {
    item_id: "MNU-023",
    category_id: "CAT-DRINKS",
    menu_name: "Charcoal Vanilla Cream Milk",
    price: 28000,
    discount_price: null,
    description:
      "Susu segar dingin dengan activated bamboo charcoal dan sirup biji vanila Madagaskar yang harum lembut.",
    tags: ["Iced", "Creamy", "Sweet"],
    asset_filename: "menu_drinks_iced-matcha.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 9,
  },

  // ==========================================================================
  // 3. FOOD (9 ITEMS — Dummy Image: menu_food_mie-kuah.webp)
  // ==========================================================================
  {
    item_id: "MNU-024",
    category_id: "CAT-FOOD",
    menu_name: "Mie Kuah Rempah Gardu",
    price: 34000,
    discount_price: null,
    description:
      "Mie kenyal dengan kaldu ayam kampung gurih hangat, telur rebus setengah matang, sawi hijau, dan sambal bawang.",
    tags: ["Hot", "Savory", "Best-Seller"],
    asset_filename: "menu_food_mie-kuah.webp",
    is_barista_pick: true,
    is_available: true,
    sort_order: 1,
  },
  {
    item_id: "MNU-025",
    category_id: "CAT-FOOD",
    menu_name: "Truffle Tori Karaage Don",
    price: 38000,
    discount_price: 34000,
    description:
      "Nasi hangat pulen dengan ayam goreng renyah jahe-bawang, telur omega lembut, dan saus aioli jamur.",
    tags: ["Hot", "Savory", "Best-Seller"],
    asset_filename: "menu_food_mie-kuah.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 2,
  },
  {
    item_id: "MNU-026",
    category_id: "CAT-FOOD",
    menu_name: "Sourdough Kaya & Smoked Butter",
    price: 26000,
    discount_price: null,
    description:
      "Roti sourdough panggang renyah dengan olesan srikaya pandan rumahan dan irisan cold salted butter.",
    tags: ["Hot", "Sweet", "Savory"],
    asset_filename: "menu_food_mie-kuah.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 3,
  },
  {
    item_id: "MNU-027",
    category_id: "CAT-FOOD",
    menu_name: "Spiced Potato Wedges & Dip",
    price: 25000,
    discount_price: null,
    description:
      "Kentang potong kulit renyah berbumbu paprika asap dan bawang putih panggang, disajikan bersama garlic herb dip.",
    tags: ["Hot", "Savory", "No-Milk"],
    asset_filename: "menu_food_mie-kuah.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 4,
  },
  {
    item_id: "MNU-028",
    category_id: "CAT-FOOD",
    menu_name: "Mie Nyemek Pedas Daun Jeruk",
    price: 35000,
    discount_price: null,
    description:
      "Mie masak kuah kental berbumbu kemiri, cabai rawit merah, irisan ayam suwir, dan aroma daun jeruk purut.",
    tags: ["Hot", "Savory", "Best-Seller"],
    asset_filename: "menu_food_mie-kuah.webp",
    is_barista_pick: true,
    is_available: true,
    sort_order: 5,
  },
  {
    item_id: "MNU-029",
    category_id: "CAT-FOOD",
    menu_name: "Beef Gyudon Onsen Egg",
    price: 44000,
    discount_price: 39000,
    description:
      "Irisan tipis shortplate sapi masak saus shoyu-mirin manis gurih dengan bawang bombay karamel dan telur onsen.",
    tags: ["Hot", "Savory", "Best-Seller"],
    asset_filename: "menu_food_mie-kuah.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 6,
  },
  {
    item_id: "MNU-030",
    category_id: "CAT-FOOD",
    menu_name: "Crispy Chicken Nanban Rice",
    price: 38000,
    discount_price: null,
    description:
      "Fillet paha ayam goreng saus asam-manis Jepang dengan limpahan tartar telur rumahan di atas nasi hangat.",
    tags: ["Hot", "Savory", "Creamy"],
    asset_filename: "menu_food_mie-kuah.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 7,
  },
  {
    item_id: "MNU-031",
    category_id: "CAT-FOOD",
    menu_name: "Grilled Tuna Melt Panini",
    price: 36000,
    discount_price: null,
    description:
      "Roti ciabatta panggang isi olahan tuna herb, lelehan cheddar merah, jalapeño ringan, dan keripik singkong.",
    tags: ["Hot", "Savory", "Creamy"],
    asset_filename: "menu_food_mie-kuah.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 8,
  },
  {
    item_id: "MNU-032",
    category_id: "CAT-FOOD",
    menu_name: "Tahu Lada Garam Cabai Rawit",
    price: 24000,
    discount_price: null,
    description:
      "Potongan tahu sutra goreng garing di luar lembut di dalam dengan tumisan bawang putih renyah dan cabai iris.",
    tags: ["Hot", "Savory", "No-Milk"],
    asset_filename: "menu_food_mie-kuah.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 9,
  },

  // ==========================================================================
  // 4. FESTIVE (9 ITEMS — Dummy Image: menu_festive_cheese-cake.webp)
  // ==========================================================================
  {
    item_id: "MNU-033",
    category_id: "CAT-FESTIVE",
    menu_name: "Burnt Basque Cheese Cake",
    price: 36000,
    discount_price: null,
    description:
      "Cheesecake panggang suhu tinggi dengan permukaan karamel kecokelatan dan bagian tengah creamy lumer di mulut.",
    tags: ["Sweet", "Creamy", "Best-Seller", "Seasonal"],
    asset_filename: "menu_festive_cheese-cake.webp",
    is_barista_pick: true,
    is_available: true,
    sort_order: 1,
  },
  {
    item_id: "MNU-034",
    category_id: "CAT-FESTIVE",
    menu_name: "Salted Caramel Tiramisu Box",
    price: 39000,
    discount_price: 34000,
    description:
      "Ladyfinger celup espresso house blend berlapis mascarpone ringan dan taburan dark cocoa 70%.",
    tags: ["Sweet", "Creamy", "Seasonal"],
    asset_filename: "menu_festive_cheese-cake.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 2,
  },
  {
    item_id: "MNU-035",
    category_id: "CAT-FESTIVE",
    menu_name: "Cinnamon Brioche Roll",
    price: 28000,
    discount_price: null,
    description:
      "Brioche lembut gulung kayu manis Korintje hangat dengan glaze vanilla cream cheese tipis.",
    tags: ["Hot", "Sweet", "Seasonal"],
    asset_filename: "menu_festive_cheese-cake.webp",
    is_barista_pick: true,
    is_available: true,
    sort_order: 3,
  },
  {
    item_id: "MNU-036",
    category_id: "CAT-FESTIVE",
    menu_name: "Hampers Kopi Literan Gardu",
    price: 95000,
    discount_price: 85000,
    description:
      "Paket botol kaca 1 Liter Es Kopi Susu Gardu lengkap dengan kartu ucapan edisi musiman untuk berbagi.",
    tags: ["Iced", "Sweet", "Creamy", "Seasonal"],
    asset_filename: "menu_festive_cheese-cake.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 4,
  },
  {
    item_id: "MNU-037",
    category_id: "CAT-FESTIVE",
    menu_name: "Matcha Ganache Tartlet",
    price: 34000,
    discount_price: null,
    description:
      "Kulit tart mentega renyah berisi ganache cokelat putih dan bubuk matcha Uji pekat sedikit pahit-manis.",
    tags: ["Sweet", "Creamy", "Seasonal"],
    asset_filename: "menu_festive_cheese-cake.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 5,
  },
  {
    item_id: "MNU-038",
    category_id: "CAT-FESTIVE",
    menu_name: "Fudgy Sea Salt Brownie Bites",
    price: 27000,
    discount_price: null,
    description:
      "Potongan brownies cokelat hitam padat nan lembut dengan taburan flaky sea salt Bali di permukaannya.",
    tags: ["Sweet", "Best-Seller"],
    asset_filename: "menu_festive_cheese-cake.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 6,
  },
  {
    item_id: "MNU-039",
    category_id: "CAT-FESTIVE",
    menu_name: "Lemon Yuzu Meringue Slice",
    price: 35000,
    discount_price: null,
    description:
      "Curd lemon-yuzu segar asam manis di atas shortcrust renyah dengan puncak torched meringue lembut.",
    tags: ["Sweet", "Refreshing", "Seasonal"],
    asset_filename: "menu_festive_cheese-cake.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 7,
  },
  {
    item_id: "MNU-040",
    category_id: "CAT-FESTIVE",
    menu_name: "Almond Butter Croissant",
    price: 30000,
    discount_price: null,
    description:
      "Croissant berlapis French butter dipanggang dua kali dengan krim frangipane dan irisan kacang almond.",
    tags: ["Hot", "Sweet"],
    asset_filename: "menu_festive_cheese-cake.webp",
    is_barista_pick: false,
    is_available: true,
    sort_order: 8,
  },
  {
    item_id: "MNU-041",
    category_id: "CAT-FESTIVE",
    menu_name: "Festive Sharing Pastry Platter",
    price: 78000,
    discount_price: 69000,
    description:
      "Piring berbagi isi potongan Basque Cheesecake, Cinnamon Roll, dan Fudgy Brownies untuk teman ngopi berdua.",
    tags: ["Sweet", "Creamy", "Seasonal", "Best-Seller"],
    asset_filename: "menu_festive_cheese-cake.webp",
    is_barista_pick: true,
    is_available: true,
    sort_order: 9,
  },
];

/**
 * Tab 5 / Table: public.tags_master
 */
export const MOCK_TAGS_MASTER: TagMaster[] = [
  {
    tag_id: "TAG-SWEET",
    tag_label: "Sweet",
    tag_group: "flavor",
    show_in_quick_bar: true,
    sort_order: 1,
  },
  {
    tag_id: "TAG-MOCKTAIL",
    tag_label: "Mocktail",
    tag_group: "flavor",
    show_in_quick_bar: true,
    sort_order: 2,
  },
  {
    tag_id: "TAG-STRONG",
    tag_label: "Strong",
    tag_group: "flavor",
    show_in_quick_bar: false,
    sort_order: 3,
  },
  {
    tag_id: "TAG-CREAMY",
    tag_label: "Creamy",
    tag_group: "flavor",
    show_in_quick_bar: false,
    sort_order: 4,
  },
  {
    tag_id: "TAG-SAVORY",
    tag_label: "Savory",
    tag_group: "flavor",
    show_in_quick_bar: false,
    sort_order: 5,
  },
  {
    tag_id: "TAG-REFRESHING",
    tag_label: "Refreshing",
    tag_group: "flavor",
    show_in_quick_bar: false,
    sort_order: 6,
  },
  {
    tag_id: "TAG-ICED",
    tag_label: "Iced",
    tag_group: "temperature",
    show_in_quick_bar: false,
    sort_order: 7,
  },
  {
    tag_id: "TAG-HOT",
    tag_label: "Hot",
    tag_group: "temperature",
    show_in_quick_bar: false,
    sort_order: 8,
  },
  {
    tag_id: "TAG-NOMILK",
    tag_label: "No-Milk",
    tag_group: "dietary",
    show_in_quick_bar: false,
    sort_order: 9,
  },
  {
    tag_id: "TAG-OAT",
    tag_label: "Oat-Option",
    tag_group: "dietary",
    show_in_quick_bar: false,
    sort_order: 10,
  },
  {
    tag_id: "TAG-BESTSELLER",
    tag_label: "Best-Seller",
    tag_group: "promo",
    show_in_quick_bar: false,
    sort_order: 11,
  },
  {
    tag_id: "TAG-SEASONAL",
    tag_label: "Seasonal",
    tag_group: "promo",
    show_in_quick_bar: false,
    sort_order: 12,
  },
];

/**
 * Tab 6 / Table: public.facilities
 * Uses official facility assets from /aset
 */
export const MOCK_FACILITIES: Facility[] = [
  {
    facility_id: "FAC-001",
    facility_name: "Outdoor Seating",
    short_desc: null,
    asset_filename: "fac_outdoor_seating.webp",
    sort_order: 1,
    is_active: true,
  },
  {
    facility_id: "FAC-002",
    facility_name: "Smoking Area",
    short_desc: null,
    asset_filename: "fac_smoking_area.webp",
    sort_order: 2,
    is_active: true,
  },
  {
    facility_id: "FAC-003",
    facility_name: "Non-Smoking Area",
    short_desc: null,
    asset_filename: "fac_non_smoking.webp",
    sort_order: 3,
    is_active: true,
  },
  {
    facility_id: "FAC-004",
    facility_name: "Meeting Room",
    short_desc: null,
    asset_filename: "fac_meeting_room.webp",
    sort_order: 4,
    is_active: true,
  },
  {
    facility_id: "FAC-005",
    facility_name: "Free Wi-Fi",
    short_desc: null,
    asset_filename: "fac_free_wifi.webp",
    sort_order: 5,
    is_active: true,
  },
  {
    facility_id: "FAC-006",
    facility_name: "Mushola",
    short_desc: null,
    asset_filename: "fac_mushola.webp",
    sort_order: 6,
    is_active: true,
  },
];

/**
 * Formats integer Rupiah into clean editorial Indonesian price display matching Gambar01: "Rp.15.000,-"
 */
export function formatRupiah(amount: number): string {
  const formatted = amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `Rp.${formatted},-`;
}

/**
 * Normalizes `tags` whether stored as PostgreSQL `text[]` array or CSV string
 */
export function parseMenuTags(
  tagsInput: string[] | string | null | undefined,
): string[] {
  if (!tagsInput) return [];
  if (Array.isArray(tagsInput)) {
    return tagsInput.map((t) => String(t).trim()).filter(Boolean);
  }
  return tagsInput
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

/**
 * Converts a WhatsApp phone string ("0812...", "+62812...", "62812...", or full URL) into https://wa.me/...
 */
export function formatWhatsAppUrl(waNumber: string | null | undefined): string {
  if (!waNumber) return "https://wa.me/";
  const trimmed = waNumber.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  let digits = trimmed.replace(/[^0-9]/g, "");
  if (digits.startsWith("0")) {
    digits = `62${digits.slice(1)}`;
  }
  return digits ? `https://wa.me/${digits}` : "https://wa.me/";
}

/**
 * Helper to create deterministic DOM anchor slug for a category (e.g. "CAT-COFFEE" -> "cat-coffee")
 */
export function getCategoryAnchorId(categoryId: string): string {
  return categoryId.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}
