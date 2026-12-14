import { getSupabaseUrl, SUPABASE_STORAGE_BUCKET } from "@/lib/supabase/config";

const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");

export const DEFAULT_FALLBACK_ASSET = `${BASE_PATH}/assets/placeholders/default-fallback.webp`;

/** Official local starter filenames in `public/assets/` */
const LOCAL_STARTER_ASSETS = new Set([
  // Official Gardu Coffee Assets from /aset
  "banner_hero_01.webp",
  "banner_pertama.webp",
  "banner_promo_slide_01.webp",
  "banner_promo_slide_02.webp",
  "banner_promo_slide_03.webp",
  "banner_promo_slide_04.webp",
  "banner_terakhir.webp",
  "banner_promo_01.webp",
  "banner_promo_02.webp",
  "banner_event_01.webp",
  "banner_event_02.webp",
  "banner_ending.webp",
  "brand_logo_gardu.png",
  "brand_logo_gardu_bawah.png",
  "cat_cover_coffee.webp",
  "cat_cover_drinks.webp",
  "cat_cover_festive.webp",
  "cat_cover_food.webp",
  "fac_free_wifi.webp",
  "fac_meeting_room.webp",
  "fac_mushola.webp",
  "fac_non_smoking.webp",
  "fac_outdoor_seating.webp",
  "fac_smoking_area.webp",
  "menu_coffee_iced-americano.webp",
  "menu_drinks_iced-matcha.webp",
  "menu_festive_cheese-cake.webp",
  "menu_food_mie-kuah.webp",

  // Legacy aliases if referenced by older records
  "banner_event_community-table.webp",
  "banner_event_evening-facade.webp",
  "banner_event_run-club.webp",
  "banner_hero_storefront.webp",
  "banner_promo_courtyard-hangout.webp",
  "banner_promo_morning-pair.webp",
  "banner_promo_sweet-pairing.webp",
  "brand_logo-emblem.webp",
  "fac_free-wifi.webp",
  "fac_meeting-room.webp",
  "fac_non-smoking-area.webp",
  "fac_outdoor-seating.webp",
  "fac_smoking-area.webp",
  "menu_coffee_kopi-susu-gardu.webp",
  "menu_drinks_yuzu-mocktail.webp",
  "menu_festive_basque-cheesecake.webp",
]);

/**
 * Resolves `asset_filename` from any database record into a valid image/video URL.
 * - Official starter assets in `public/assets/` resolve locally with 0ms latency.
 * - Newly uploaded files via Admin MediaUploader or Bulk Upload (`banners/...`, `menu/...`, etc.)
 *   resolve directly to the public Supabase Storage `brand-assets` CDN URL.
 */
export function resolveAssetUrl(
  assetFilename: string | undefined | null,
): string {
  if (!assetFilename || assetFilename.trim().length === 0) {
    return DEFAULT_FALLBACK_ASSET;
  }

  const trimmed = assetFilename.trim();

  if (trimmed.startsWith("/assets/")) {
    return `${BASE_PATH}${trimmed}`;
  }

  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("data:")
  ) {
    return trimmed;
  }

  const cleanKey = trimmed.replace(/^\/+/, "");

  if (LOCAL_STARTER_ASSETS.has(cleanKey)) {
    return `${BASE_PATH}/assets/${cleanKey}`;
  }

  const supabaseUrl = getSupabaseUrl();

  if (!supabaseUrl) {
    const baseName = cleanKey.split("/").pop() ?? cleanKey;
    return LOCAL_STARTER_ASSETS.has(baseName)
      ? `${BASE_PATH}/assets/${baseName}`
      : DEFAULT_FALLBACK_ASSET;
  }

  const encodedPath = cleanKey
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  return `${supabaseUrl}/storage/v1/object/public/${SUPABASE_STORAGE_BUCKET}/${encodedPath}`;
}

/**
 * Computes a graceful secondary fallback URL if an object hasn't been uploaded
 * to Supabase Storage `brand-assets` yet.
 */
export function getSecondaryFallbackUrl(
  assetFilename: string | undefined | null,
): string {
  if (!assetFilename) return DEFAULT_FALLBACK_ASSET;
  const cleanKey = assetFilename.trim().replace(/^\/+/, "");
  const baseName = cleanKey.split("/").pop() ?? cleanKey;
  if (LOCAL_STARTER_ASSETS.has(baseName)) {
    return `${BASE_PATH}/assets/${baseName}`;
  }
  return DEFAULT_FALLBACK_ASSET;
}

/**
 * Sanitizes an arbitrary label or filename into lowercase kebab-case slug per Section 8 guideline
 */
export function toAssetSlug(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/\.[^/.]+$/, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "asset"
  );
}
