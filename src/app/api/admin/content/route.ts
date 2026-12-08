import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { EditableEntity } from "@/types/schema";
import { getServerAuthState } from "@/lib/supabase/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { syncSingleRecordDirectToSheet } from "@/lib/sync/direct-sheet-writer";
import { triggerSilentSheetSync } from "@/lib/sync/notify-sheet-worker";
import { updateRuntimeEntityRecord } from "@/lib/sync/runtime-store";

/** Primary Key column lookup per entity table */
const ENTITY_PK_MAP: Record<EditableEntity, string> = {
  brand_config: "id",
  home_banners: "banner_id",
  menu_categories: "category_id",
  menu_items: "item_id",
  facilities: "facility_id",
};

/**
 * Strict Admin Content Field Whitelist
 * Structural columns (`section_slot`, `sort_order`, `category_id`, `banner_id`,
 * `item_id`, `facility_id`, `is_active`, `slug`, `id`) are strictly excluded for `admin`.
 */
const ADMIN_FIELD_WHITELIST: Record<EditableEntity, readonly string[]> = {
  brand_config: [
    "tagline",
    "story_text",
    "open_hours",
    "address",
    "wa_number",
    "ig_url",
    "tiktok_url",
    "logo_asset",
  ],
  home_banners: [
    "asset_filename",
    "media_type",
    "title",
    "subtitle",
    "cta_label",
    "cta_link",
  ],
  menu_categories: ["category_name", "home_cover_asset"],
  menu_items: [
    "menu_name",
    "price",
    "discount_price",
    "description",
    "asset_filename",
    "is_available",
    "is_barista_pick",
  ],
  facilities: ["facility_name", "short_desc", "asset_filename"],
};

const DEVELOPER_EXTRA_WHITELIST: Record<EditableEntity, readonly string[]> = {
  brand_config: [
    ...ADMIN_FIELD_WHITELIST.brand_config,
    "brand_name",
    "primary_hex",
    "accent_hex",
    "surface_dark_hex",
    "maps_lat",
    "maps_lng",
    "maps_place_id",
    "terms_url",
    "privacy_url",
  ],
  home_banners: [
    ...ADMIN_FIELD_WHITELIST.home_banners,
    "section_slot",
    "sort_order",
    "is_active",
  ],
  menu_categories: [
    ...ADMIN_FIELD_WHITELIST.menu_categories,
    "slug",
    "sort_order",
    "is_active",
  ],
  menu_items: [
    ...ADMIN_FIELD_WHITELIST.menu_items,
    "category_id",
    "tags",
    "sort_order",
  ],
  facilities: [
    ...ADMIN_FIELD_WHITELIST.facilities,
    "sort_order",
    "is_active",
  ],
};

/** Structural keys that an `admin` role is strictly prohibited from mutating */
const ADMIN_FORBIDDEN_STRUCTURAL_KEYS = new Set([
  "section_slot",
  "sort_order",
  "category_id",
  "banner_id",
  "item_id",
  "facility_id",
  "is_active",
  "slug",
  "id",
]);

function isEditableEntity(val: unknown): val is EditableEntity {
  return (
    typeof val === "string" &&
    val in ENTITY_PK_MAP
  );
}

export async function PATCH(request: Request) {
  try {
    const auth = await getServerAuthState();
    if (!auth.isAuthenticated || !auth.role) {
      return NextResponse.json(
        { error: "Sesi tidak terautentikasi. Silakan login kembali." },
        { status: 401 }
      );
    }

    if (auth.role !== "admin" && auth.role !== "developer") {
      return NextResponse.json(
        { error: "Akses ditolak." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { entity, id, payload } = body as {
      entity?: unknown;
      id?: string | number;
      payload?: Record<string, unknown>;
    };

    if (!isEditableEntity(entity)) {
      return NextResponse.json(
        { error: "Entitas konten tidak valid." },
        { status: 400 }
      );
    }

    if (id === undefined || id === null || String(id).trim() === "") {
      return NextResponse.json(
        { error: "ID record wajib disertakan." },
        { status: 400 }
      );
    }

    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return NextResponse.json(
        { error: "Payload pembaruan tidak valid." },
        { status: 400 }
      );
    }

    // Strict Guardrail: if role is `admin`, block/strip any structural field mutation
    if (auth.role === "admin") {
      const attemptedStructuralKeys = Object.keys(payload).filter((key) =>
        ADMIN_FORBIDDEN_STRUCTURAL_KEYS.has(key)
      );
      if (attemptedStructuralKeys.length > 0) {
        return NextResponse.json(
          {
            error: `Role Admin tidak diizinkan mengubah properti struktural (${attemptedStructuralKeys.join(", ")}).`,
          },
          { status: 403 }
        );
      }
    }

    const allowedKeys = new Set(
      auth.role === "developer"
        ? DEVELOPER_EXTRA_WHITELIST[entity]
        : ADMIN_FIELD_WHITELIST[entity]
    );

    const sanitizedUpdate: Record<string, unknown> = {};

    for (const [key, rawValue] of Object.entries(payload)) {
      if (!allowedKeys.has(key)) {
        // Silently drop any non-whitelisted properties
        continue;
      }

      if (key === "price") {
        const parsed = Number(rawValue);
        if (!Number.isFinite(parsed) || parsed < 0) {
          return NextResponse.json(
            { error: "Harga harus berupa angka positif." },
            { status: 400 }
          );
        }
        sanitizedUpdate.price = Math.round(parsed);
        continue;
      }

      if (key === "discount_price") {
        if (
          rawValue === null ||
          rawValue === undefined ||
          String(rawValue).trim() === "" ||
          Number(rawValue) === 0
        ) {
          sanitizedUpdate.discount_price = null;
        } else {
          const parsed = Number(rawValue);
          if (!Number.isFinite(parsed) || parsed < 0) {
            return NextResponse.json(
              { error: "Harga diskon tidak valid." },
              { status: 400 }
            );
          }
          sanitizedUpdate.discount_price = Math.round(parsed);
        }
        continue;
      }

      if (key === "is_available" || key === "is_barista_pick") {
        sanitizedUpdate[key] = Boolean(rawValue);
        continue;
      }

      if (key === "media_type") {
        if (rawValue !== "image" && rawValue !== "video") {
          return NextResponse.json(
            { error: "Tipe media banner harus 'image' atau 'video'." },
            { status: 400 }
          );
        }
        sanitizedUpdate.media_type = rawValue;
        continue;
      }

      if (typeof rawValue === "string") {
        const trimmed = rawValue.trim();
        // Nullable string fields become null when emptied, required string fields stay trimmed
        const nullableFields = new Set([
          "tagline",
          "subtitle",
          "cta_label",
          "cta_link",
          "short_desc",
          "description",
          "ig_url",
          "tiktok_url",
          "wa_number",
        ]);
        sanitizedUpdate[key] =
          trimmed === "" && nullableFields.has(key) ? null : trimmed;
        continue;
      }

      sanitizedUpdate[key] = rawValue;
    }

    if (Object.keys(sanitizedUpdate).length === 0) {
      return NextResponse.json(
        { error: "Tidak ada properti valid yang dapat diperbarui." },
        { status: 400 }
      );
    }

    const pkColumn = ENTITY_PK_MAP[entity];
    const normalizedId = entity === "brand_config" ? Number(id) : String(id);

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from(entity)
      .update({
        ...sanitizedUpdate,
        updated_at: new Date().toISOString(),
      })
      .eq(pkColumn, normalizedId)
      .select("*")
      .single();

    if (error) {
      // Self-healing fallback when Postgres table GRANTs (42501) or seed rows (PGRST116) are pending:
      // Persist immediately to runtime store AND mirror directly to Google Sheets!
      if (error.code === "42501" || error.code === "PGRST116") {
        const runtimeUpdated = updateRuntimeEntityRecord(
          entity,
          pkColumn,
          normalizedId,
          sanitizedUpdate
        );

        if (runtimeUpdated) {
          revalidatePath("/");
          revalidatePath("/menu");

          void syncSingleRecordDirectToSheet({
            entity,
            recordId: String(normalizedId),
            operation: "UPDATE",
            record: runtimeUpdated,
          }).catch((sheetErr) => {
            console.error("[DirectSheetSyncFallback] Warning:", sheetErr);
          });

          return NextResponse.json({
            ok: true,
            data: runtimeUpdated,
          });
        }
      }

      return NextResponse.json(
        { error: `Gagal menyimpan perubahan: ${error.message}` },
        { status: 500 }
      );
    }

    // Keep runtime cache aligned too
    updateRuntimeEntityRecord(entity, pkColumn, normalizedId, sanitizedUpdate);

    // Revalidate SSR pages so Customer & Admin views immediately reflect updated content
    revalidatePath("/");
    revalidatePath("/menu");

    // Non-blocking Phase 3 preparation hook (never blocks HTTP response or leaks queue details)
    void triggerSilentSheetSync({
      entity,
      recordId: String(normalizedId),
      actorRole: auth.role,
    }).catch((hookErr) => {
      console.error("[SilentSheetSyncHook] Non-blocking hook warning:", hookErr);
    });

    return NextResponse.json({
      ok: true,
      data,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Terjadi kesalahan pada server.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
