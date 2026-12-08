/**
 * Single Source of Truth Schema Definitions
 * Aligned 100% with Live Supabase PostgreSQL Schema & 6 Master Relational Tabs
 */

export type AppRole = "admin" | "developer";

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  role: AppRole;
  created_at?: string;
  updated_at?: string;
}

/** Table 1: public.brand_config */
export interface BrandConfig {
  id: number;
  brand_name: string;
  tagline: string | null;
  story_text: string;
  primary_hex: string;
  accent_hex: string;
  surface_dark_hex: string | null;
  open_hours: string;
  address: string;
  maps_lat: number | null;
  maps_lng: number | null;
  maps_place_id: string | null;
  maps_direct_url: string | null;
  ig_url: string | null;
  tiktok_url: string | null;
  wa_number: string | null;
  logo_asset: string | null;
  terms_url: string | null;
  privacy_url: string | null;
  updated_at?: string;
}

/** Table 2: public.home_banners */
export type BannerSectionSlot = "hero" | "promo" | "event";
export type BannerMediaType = "image" | "video";

export interface HomeBanner {
  banner_id: string;
  section_slot: BannerSectionSlot;
  media_type: BannerMediaType;
  asset_filename: string;
  title: string | null;
  subtitle: string | null;
  cta_label: string | null;
  cta_link: string | null;
  sort_order: number;
  is_active: boolean;
  updated_at?: string;
}

/** Table 3: public.menu_categories */
export interface MenuCategory {
  category_id: string;
  category_name: string;
  slug: string;
  home_cover_asset: string;
  sort_order: number;
  is_active: boolean;
  updated_at?: string;
}

/** Table 4: public.menu_items */
export interface MenuItem {
  item_id: string;
  category_id: string;
  menu_name: string;
  /** Integer IDR value, e.g. 24000 -> formatted as Rp 24.000 */
  price: number;
  /** Optional promotional price; null if not discounted */
  discount_price: number | null;
  description: string | null;
  /** Native PostgreSQL text[] array (helper also accepts CSV string seamlessly) */
  tags: string[] | string;
  /** Cutout WebP/PNG filename in `brand-assets` bucket */
  asset_filename: string;
  is_barista_pick: boolean;
  is_available: boolean;
  sort_order: number;
  updated_at?: string;
}

/** Table 5: public.tags_master */
export type TagGroup = "flavor" | "temperature" | "dietary" | "promo";

export interface TagMaster {
  tag_id: string;
  tag_label: string;
  tag_group: TagGroup;
  show_in_quick_bar: boolean;
  sort_order: number;
  updated_at?: string;
}

/** Table 6: public.facilities */
export interface Facility {
  facility_id: string;
  facility_name: string;
  short_desc: string | null;
  asset_filename: string;
  sort_order: number;
  is_active: boolean;
  updated_at?: string;
}

/** Supported Entities for PATCH /api/admin/content */
export type EditableEntity =
  | "brand_config"
  | "home_banners"
  | "menu_categories"
  | "menu_items"
  | "facilities";

/** All 6 Structural Entities managed by Developer Studio */
export type StructuralEntity = EditableEntity | "tags_master";

export type SyncQueueStatus = "pending" | "synced" | "failed";

/** Table: public.sheet_sync_queue */
export interface SheetSyncQueueItem {
  id: number;
  target_sheet_tab: string;
  table_name: string;
  record_id: string;
  operation: "INSERT" | "UPDATE" | "DELETE" | string;
  payload: Record<string, unknown> | null;
  changed_by: string | null;
  changed_role: AppRole | null;
  status: SyncQueueStatus;
  error_message: string | null;
  created_at: string;
  synced_at: string | null;
}

/** Table: public.developer_sync_meta */
export interface DeveloperSyncMeta {
  id: number;
  asset_base_url: string | null;
  last_import_from_sheet_at: string | null;
  last_push_to_sheet_at: string | null;
  notes: string | null;
  updated_at?: string;
}

/** Client-side Filter State for /menu */
export type PriceRangeKey = "all" | "under_25k" | "25k_to_35k" | "over_35k";

export interface MenuFilterState {
  categoryId: string | "ALL";
  selectedTags: string[];
  priceRange: PriceRangeKey;
  onlyPromo: boolean;
  onlyBaristaPick: boolean;
}
