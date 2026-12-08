import { NextResponse } from "next/server";
import { SUPABASE_STORAGE_BUCKET } from "@/lib/supabase/config";
import { requireDeveloper } from "@/lib/supabase/require-developer";

export const dynamic = "force-dynamic";

export interface MissingAssetEntry {
  asset_filename: string;
  entity: string;
  recordId: string;
  recordLabel: string;
}

const STORAGE_SCAN_PREFIXES = [
  "",
  "brand",
  "banners",
  "categories",
  "menu",
  "facilities",
];

export async function GET() {
  const gate = await requireDeveloper();
  if (!gate.authorized) return gate.response;

  try {
    const { serviceClient } = gate;

    // 1. Collect all existing file paths inside Supabase Storage bucket `brand-assets`
    const existingStorageKeys = new Set<string>();
    const storageFilesList: { name: string; size?: number }[] = [];

    for (const prefix of STORAGE_SCAN_PREFIXES) {
      const { data: listData } = await serviceClient.storage
        .from(SUPABASE_STORAGE_BUCKET)
        .list(prefix, { limit: 500 });

      for (const obj of listData ?? []) {
        // Folders returned by `.list("")` do not have metadata/id in Supabase Storage
        if (!obj.id) continue;
        const fullKey = prefix ? `${prefix}/${obj.name}` : obj.name;
        existingStorageKeys.add(fullKey);
        storageFilesList.push({
          name: fullKey,
          size: (obj.metadata as { size?: number } | null)?.size,
        });
      }
    }

    // 2. Scan all referenced `asset_filename` values across the 5 media-bearing tables
    const [brandRes, bannersRes, catRes, itemsRes, facRes] = await Promise.all([
      serviceClient.from("brand_config").select("id, brand_name, logo_asset"),
      serviceClient
        .from("home_banners")
        .select("banner_id, title, section_slot, asset_filename"),
      serviceClient
        .from("menu_categories")
        .select("category_id, category_name, home_cover_asset"),
      serviceClient
        .from("menu_items")
        .select("item_id, menu_name, asset_filename"),
      serviceClient
        .from("facilities")
        .select("facility_id, facility_name, asset_filename"),
    ]);

    const references: MissingAssetEntry[] = [];

    for (const row of brandRes.data ?? []) {
      if (row.logo_asset) {
        references.push({
          asset_filename: row.logo_asset,
          entity: "brand_config",
          recordId: String(row.id),
          recordLabel: `${row.brand_name} (Logo)`,
        });
      }
    }

    for (const row of bannersRes.data ?? []) {
      if (row.asset_filename) {
        references.push({
          asset_filename: row.asset_filename,
          entity: "home_banners",
          recordId: row.banner_id,
          recordLabel: `${row.title || row.banner_id} (${row.section_slot})`,
        });
      }
    }

    for (const row of catRes.data ?? []) {
      if (row.home_cover_asset) {
        references.push({
          asset_filename: row.home_cover_asset,
          entity: "menu_categories",
          recordId: row.category_id,
          recordLabel: `${row.category_name} (Category Cover)`,
        });
      }
    }

    for (const row of itemsRes.data ?? []) {
      if (row.asset_filename) {
        references.push({
          asset_filename: row.asset_filename,
          entity: "menu_items",
          recordId: row.item_id,
          recordLabel: row.menu_name,
        });
      }
    }

    for (const row of facRes.data ?? []) {
      if (row.asset_filename) {
        references.push({
          asset_filename: row.asset_filename,
          entity: "facilities",
          recordId: row.facility_id,
          recordLabel: row.facility_name,
        });
      }
    }

    const missingAssets: MissingAssetEntry[] = [];
    let presentCount = 0;

    for (const ref of references) {
      const cleaned = ref.asset_filename.trim().replace(/^\/+/, "");
      if (
        !cleaned ||
        cleaned === "default-fallback.webp" ||
        cleaned.startsWith("http://") ||
        cleaned.startsWith("https://")
      ) {
        continue;
      }

      if (existingStorageKeys.has(cleaned)) {
        presentCount += 1;
      } else {
        missingAssets.push({
          ...ref,
          asset_filename: cleaned,
        });
      }
    }

    return NextResponse.json({
      ok: true,
      totalReferenced: presentCount + missingAssets.length,
      presentInStorage: presentCount,
      missingAssets,
      storageFiles: storageFilesList,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal melakukan audit aset.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
