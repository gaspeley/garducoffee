import { toAssetSlug } from "@/lib/assets";
import { StructuralEntity } from "@/types/schema";

export type CanonicalSheetTab =
  | "01_Brand_Config"
  | "02_Home_Banners"
  | "03_Menu_Categories"
  | "04_Menu_Items"
  | "05_Tags_Master"
  | "06_Facilities";

export interface SheetTabMapping {
  tabName: CanonicalSheetTab;
  tableName: StructuralEntity;
  pkColumn: string;
  headers: readonly string[];
  headerAliases?: Record<string, string>;
}

export const SHEET_TAB_MAPPINGS: readonly SheetTabMapping[] = [
  {
    tabName: "01_Brand_Config",
    tableName: "brand_config",
    pkColumn: "id",
    headers: [
      "id",
      "brand_name",
      "tagline",
      "story_text",
      "primary_hex",
      "accent_hex",
      "surface_dark_hex",
      "open_hours",
      "address",
      "maps_lat",
      "maps_lng",
      "maps_place_id",
      "maps_direct_url",
      "ig_url",
      "tiktok_url",
      "wa_number",
      "logo_asset",
      "terms_url",
      "privacy_url",
    ],
    headerAliases: {
      brewing_hours: "open_hours",
      address_full: "address",
      wa_url: "wa_number",
    },
  },
  {
    tabName: "02_Home_Banners",
    tableName: "home_banners",
    pkColumn: "banner_id",
    headers: [
      "banner_id",
      "section_slot",
      "media_type",
      "asset_filename",
      "title",
      "subtitle",
      "cta_label",
      "cta_link",
      "sort_order",
      "is_active",
    ],
  },
  {
    tabName: "03_Menu_Categories",
    tableName: "menu_categories",
    pkColumn: "category_id",
    headers: [
      "category_id",
      "category_name",
      "slug",
      "home_cover_asset",
      "sort_order",
      "is_active",
    ],
  },
  {
    tabName: "04_Menu_Items",
    tableName: "menu_items",
    pkColumn: "item_id",
    headers: [
      "item_id",
      "category_id",
      "menu_name",
      "price",
      "discount_price",
      "description",
      "tags",
      "asset_filename",
      "is_barista_pick",
      "is_available",
      "sort_order",
    ],
  },
  {
    tabName: "05_Tags_Master",
    tableName: "tags_master",
    pkColumn: "tag_id",
    headers: [
      "tag_id",
      "tag_label",
      "tag_group",
      "show_in_quick_bar",
      "sort_order",
    ],
  },
  {
    tabName: "06_Facilities",
    tableName: "facilities",
    pkColumn: "facility_id",
    headers: [
      "facility_id",
      "facility_name",
      "short_desc",
      "asset_filename",
      "sort_order",
      "is_active",
    ],
    headerAliases: {
      description: "short_desc",
    },
  },
];

export const CANONICAL_TAB_NAMES: readonly CanonicalSheetTab[] =
  SHEET_TAB_MAPPINGS.map((m) => m.tabName);

export function getMappingByTable(
  tableName: StructuralEntity
): SheetTabMapping {
  const found = SHEET_TAB_MAPPINGS.find((m) => m.tableName === tableName);
  if (!found) {
    throw new Error(`Unmapped Supabase table: ${tableName}`);
  }
  return found;
}

export function resolveMappingFromQueueItem(
  targetSheetTab?: string | null,
  tableName?: string | null
): SheetTabMapping | null {
  const cleanTab = (targetSheetTab ?? "").trim().toLowerCase();
  const cleanTable = (tableName ?? "").trim().toLowerCase();

  return (
    SHEET_TAB_MAPPINGS.find(
      (m) =>
        m.tabName.toLowerCase() === cleanTab ||
        m.tableName.toLowerCase() === cleanTable ||
        m.tableName.toLowerCase() === cleanTab
    ) ?? null
  );
}

export interface SheetValidationError {
  tab: CanonicalSheetTab;
  rowNumber: number;
  recordId: string;
  message: string;
}

// ============================================================================
// Primitive Type Parsers & Serializers
// ============================================================================

export function parseSheetBoolean(raw: unknown, defaultValue = true): boolean {
  if (typeof raw === "boolean") return raw;
  if (raw === null || raw === undefined || String(raw).trim() === "") {
    return defaultValue;
  }
  const normalized = String(raw).trim().toUpperCase();
  if (["TRUE", "1", "YES", "Y", "AKTIF", "ON"].includes(normalized)) {
    return true;
  }
  if (["FALSE", "0", "NO", "N", "TIDAK", "OFF"].includes(normalized)) {
    return false;
  }
  return defaultValue;
}

export function parseSheetInteger(raw: unknown): number | null {
  if (raw === null || raw === undefined || String(raw).trim() === "") {
    return null;
  }
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return Math.round(raw);
  }
  // Strip currency formatting like "Rp. 24.000,-" -> "24000"
  const cleaned = String(raw)
    .replace(/rp\.?/gi, "")
    .replace(/,-$/g, "")
    .replace(/[^\d-]/g, "");
  if (!cleaned || cleaned === "-") return null;
  const parsed = Number.parseInt(cleaned, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseSheetFloat(raw: unknown): number | null {
  if (raw === null || raw === undefined || String(raw).trim() === "") {
    return null;
  }
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return raw;
  }
  // Handle Indonesian locale decimal comma (e.g. "-6,906472" -> "-6.906472")
  const str = String(raw).trim().replace(",", ".");
  const parsed = Number.parseFloat(str);
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseSheetTags(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map((t) => String(t).trim()).filter(Boolean);
  }
  return String(raw)
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

export function serializeTagsToSheet(tags: unknown): string {
  if (!tags) return "";
  if (Array.isArray(tags)) {
    return tags
      .map((t) => String(t).trim())
      .filter(Boolean)
      .join(", ");
  }
  return String(tags).trim();
}

function nullableStr(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;
  const trimmed = String(raw).trim();
  return trimmed.length > 0 ? trimmed : null;
}

function requiredStr(raw: unknown, fallback = ""): string {
  if (raw === null || raw === undefined) return fallback;
  return String(raw).trim() || fallback;
}

// ============================================================================
// Row Parsing (Google Sheets 2D Values -> Typed Supabase Row Objects)
// ============================================================================

export function parseSheetTabRows(
  mapping: SheetTabMapping,
  rawGrid: string[][] | undefined | null
): {
  records: Record<string, unknown>[];
  errors: SheetValidationError[];
} {
  const errors: SheetValidationError[] = [];
  const records: Record<string, unknown>[] = [];

  if (!rawGrid || rawGrid.length < 2) {
    return { records, errors };
  }

  const rawHeaderRow = rawGrid[0].map((cell) =>
    String(cell ?? "")
      .trim()
      .toLowerCase()
  );

  // Support legacy `01_Brand_Config` Key-Value 2-column layout (`key | value`) if user arranged vertically
  if (
    mapping.tableName === "brand_config" &&
    rawHeaderRow.length >= 2 &&
    (rawHeaderRow[0] === "key" || rawHeaderRow[0] === "column_name") &&
    !rawHeaderRow.includes("brand_name")
  ) {
    const kvObj: Record<string, string> = {};
    for (let i = 1; i < rawGrid.length; i++) {
      const k = String(rawGrid[i]?.[0] ?? "")
        .trim()
        .toLowerCase();
      const v = String(rawGrid[i]?.[1] ?? "").trim();
      if (k) kvObj[k] = v;
    }
    const parsed = convertRowDictToEntity(mapping, kvObj, 2, errors);
    if (parsed) records.push(parsed);
    return { records, errors };
  }

  const seenPks = new Set<string>();

  for (let rowIdx = 1; rowIdx < rawGrid.length; rowIdx++) {
    const rowCells = rawGrid[rowIdx] ?? [];
    // Skip completely empty rows
    const hasAnyContent = rowCells.some(
      (cell) => String(cell ?? "").trim().length > 0
    );
    if (!hasAnyContent) continue;

    const rowNumber = rowIdx + 1;
    const rowDict: Record<string, string> = {};

    for (let colIdx = 0; colIdx < rawHeaderRow.length; colIdx++) {
      const rawKey = rawHeaderRow[colIdx];
      if (!rawKey) continue;
      const mappedKey = mapping.headerAliases?.[rawKey] ?? rawKey;
      rowDict[mappedKey] = String(rowCells[colIdx] ?? "").trim();
    }

    // Special legacy helper: split `maps_lat_lng` ("-6.906,107.624") into maps_lat & maps_lng
    if (
      mapping.tableName === "brand_config" &&
      rowDict.maps_lat_lng &&
      (!rowDict.maps_lat || !rowDict.maps_lng)
    ) {
      const [latPart, lngPart] = rowDict.maps_lat_lng.split(",");
      if (latPart && !rowDict.maps_lat) rowDict.maps_lat = latPart.trim();
      if (lngPart && !rowDict.maps_lng) rowDict.maps_lng = lngPart.trim();
    }

    const record = convertRowDictToEntity(
      mapping,
      rowDict,
      rowNumber,
      errors
    );
    if (!record) continue;

    const pkVal = String(record[mapping.pkColumn] ?? "");
    if (seenPks.has(pkVal)) {
      errors.push({
        tab: mapping.tabName,
        rowNumber,
        recordId: pkVal,
        message: `Primary Key duplikat "${pkVal}" pada tab ${mapping.tabName}.`,
      });
      continue;
    }

    seenPks.add(pkVal);
    records.push(record);
  }

  return { records, errors };
}

function convertRowDictToEntity(
  mapping: SheetTabMapping,
  d: Record<string, string>,
  rowNumber: number,
  errors: SheetValidationError[]
): Record<string, unknown> | null {
  switch (mapping.tableName) {
    case "brand_config": {
      const id = parseSheetInteger(d.id) ?? 1;
      const brandName = requiredStr(d.brand_name);
      if (!brandName) {
        errors.push({
          tab: mapping.tabName,
          rowNumber,
          recordId: String(id),
          message: "Kolom wajib `brand_name` kosong pada 01_Brand_Config.",
        });
        return null;
      }
      return {
        id,
        brand_name: brandName,
        tagline: nullableStr(d.tagline),
        story_text: requiredStr(d.story_text, brandName),
        primary_hex: requiredStr(d.primary_hex, "#133A34"),
        accent_hex: requiredStr(d.accent_hex, "#D9531E"),
        surface_dark_hex: nullableStr(d.surface_dark_hex) ?? "#232323",
        open_hours: requiredStr(d.open_hours, "08.00 - 22.00"),
        address: requiredStr(d.address, "-"),
        maps_lat: parseSheetFloat(d.maps_lat),
        maps_lng: parseSheetFloat(d.maps_lng),
        maps_place_id: nullableStr(d.maps_place_id),
        maps_direct_url: nullableStr(d.maps_direct_url),
        ig_url: nullableStr(d.ig_url),
        tiktok_url: nullableStr(d.tiktok_url),
        wa_number: nullableStr(d.wa_number),
        logo_asset: nullableStr(d.logo_asset),
        terms_url: nullableStr(d.terms_url),
        privacy_url: nullableStr(d.privacy_url),
      };
    }

    case "home_banners": {
      const bannerId = requiredStr(d.banner_id);
      if (!bannerId) {
        errors.push({
          tab: mapping.tabName,
          rowNumber,
          recordId: `Row-${rowNumber}`,
          message: "Kolom `banner_id` wajib diisi.",
        });
        return null;
      }
      const slot = requiredStr(d.section_slot, "promo").toLowerCase();
      if (!["hero", "promo", "event"].includes(slot)) {
        errors.push({
          tab: mapping.tabName,
          rowNumber,
          recordId: bannerId,
          message: `Nilai section_slot "${d.section_slot}" tidak valid (gunakan hero, promo, atau event).`,
        });
        return null;
      }
      const mediaType = requiredStr(d.media_type, "image").toLowerCase();
      if (!["image", "video"].includes(mediaType)) {
        errors.push({
          tab: mapping.tabName,
          rowNumber,
          recordId: bannerId,
          message: `Nilai media_type "${d.media_type}" tidak valid (gunakan image atau video).`,
        });
        return null;
      }
      return {
        banner_id: bannerId,
        section_slot: slot,
        media_type: mediaType,
        asset_filename: requiredStr(
          d.asset_filename,
          "default-fallback.webp"
        ),
        title: nullableStr(d.title),
        subtitle: nullableStr(d.subtitle),
        cta_label: nullableStr(d.cta_label),
        cta_link: nullableStr(d.cta_link),
        sort_order: parseSheetInteger(d.sort_order) ?? rowNumber - 1,
        is_active: parseSheetBoolean(d.is_active, true),
      };
    }

    case "menu_categories": {
      const categoryId = requiredStr(d.category_id);
      const categoryName = requiredStr(d.category_name);
      if (!categoryId || !categoryName) {
        errors.push({
          tab: mapping.tabName,
          rowNumber,
          recordId: categoryId || `Row-${rowNumber}`,
          message: "Kolom `category_id` dan `category_name` wajib diisi.",
        });
        return null;
      }
      return {
        category_id: categoryId,
        category_name: categoryName,
        slug: requiredStr(d.slug, toAssetSlug(categoryName)),
        home_cover_asset: requiredStr(
          d.home_cover_asset,
          "default-fallback.webp"
        ),
        sort_order: parseSheetInteger(d.sort_order) ?? rowNumber - 1,
        is_active: parseSheetBoolean(d.is_active, true),
      };
    }

    case "menu_items": {
      const itemId = requiredStr(d.item_id);
      const categoryId = requiredStr(d.category_id);
      const menuName = requiredStr(d.menu_name);
      const price = parseSheetInteger(d.price);

      if (!itemId || !categoryId || !menuName) {
        errors.push({
          tab: mapping.tabName,
          rowNumber,
          recordId: itemId || `Row-${rowNumber}`,
          message:
            "Kolom `item_id`, `category_id`, dan `menu_name` wajib diisi.",
        });
        return null;
      }

      if (price === null || price < 0) {
        errors.push({
          tab: mapping.tabName,
          rowNumber,
          recordId: itemId,
          message: `Harga menu "${menuName}" tidak valid.`,
        });
        return null;
      }

      const discountPrice = parseSheetInteger(d.discount_price);

      return {
        item_id: itemId,
        category_id: categoryId,
        menu_name: menuName,
        price,
        discount_price:
          discountPrice !== null && discountPrice > 0 ? discountPrice : null,
        description: nullableStr(d.description),
        tags: parseSheetTags(d.tags),
        asset_filename: requiredStr(
          d.asset_filename,
          "default-fallback.webp"
        ),
        is_barista_pick: parseSheetBoolean(d.is_barista_pick, false),
        is_available: parseSheetBoolean(d.is_available, true),
        sort_order: parseSheetInteger(d.sort_order) ?? rowNumber - 1,
      };
    }

    case "tags_master": {
      const tagId = requiredStr(d.tag_id);
      const tagLabel = requiredStr(d.tag_label);
      if (!tagId || !tagLabel) {
        errors.push({
          tab: mapping.tabName,
          rowNumber,
          recordId: tagId || `Row-${rowNumber}`,
          message: "Kolom `tag_id` dan `tag_label` wajib diisi.",
        });
        return null;
      }
      const rawGroup = requiredStr(d.tag_group, "flavor").toLowerCase();
      const validGroup = ["flavor", "temperature", "dietary", "promo"].includes(
        rawGroup
      )
        ? rawGroup
        : "flavor";

      return {
        tag_id: tagId,
        tag_label: tagLabel,
        tag_group: validGroup,
        show_in_quick_bar: parseSheetBoolean(d.show_in_quick_bar, false),
        sort_order: parseSheetInteger(d.sort_order) ?? rowNumber - 1,
      };
    }

    case "facilities": {
      const facilityId = requiredStr(d.facility_id);
      const facilityName = requiredStr(d.facility_name);
      if (!facilityId || !facilityName) {
        errors.push({
          tab: mapping.tabName,
          rowNumber,
          recordId: facilityId || `Row-${rowNumber}`,
          message: "Kolom `facility_id` dan `facility_name` wajib diisi.",
        });
        return null;
      }
      return {
        facility_id: facilityId,
        facility_name: facilityName,
        short_desc: nullableStr(d.short_desc),
        asset_filename: requiredStr(
          d.asset_filename,
          "default-fallback.webp"
        ),
        sort_order: parseSheetInteger(d.sort_order) ?? rowNumber - 1,
        is_active: parseSheetBoolean(d.is_active, true),
      };
    }
  }
}

// ============================================================================
// Row Serialization (Supabase Record -> Google Sheets Ordered Row Cells)
// ============================================================================

export function serializeEntityToSheetRow(
  mapping: SheetTabMapping,
  record: Record<string, unknown>,
  sheetHeaders?: readonly string[]
): (string | number | boolean)[] {
  const targetHeaders =
    sheetHeaders && sheetHeaders.length > 0 ? sheetHeaders : mapping.headers;

  return targetHeaders.map((rawCol) => {
    const colKey =
      mapping.headerAliases?.[rawCol.toLowerCase()] ?? rawCol.toLowerCase();
    const val = record[colKey];

    if (colKey === "tags") {
      return serializeTagsToSheet(val);
    }

    if (typeof val === "boolean") {
      return val ? "TRUE" : "FALSE";
    }

    if (typeof val === "number") {
      return Number.isFinite(val) ? val : "";
    }

    if (val === null || val === undefined) {
      return "";
    }

    return String(val);
  });
}
