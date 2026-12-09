import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { SupabaseClient } from "@supabase/supabase-js";
import { toAssetSlug } from "@/lib/assets";
import { requireDeveloper } from "@/lib/supabase/require-developer";
import { syncSingleRecordDirectToSheet } from "@/lib/sync/direct-sheet-writer";
import { triggerSilentSheetSync } from "@/lib/sync/notify-sheet-worker";
import {
  readRuntimeStore,
  updateRuntimeEntityRecord,
  writeRuntimeStore,
} from "@/lib/sync/runtime-store";
import { getMappingByTable, parseSheetTags } from "@/lib/sync/schema-mapper";
import { StructuralEntity } from "@/types/schema";

export const dynamic = "force-dynamic";

const VALID_ENTITIES = new Set<StructuralEntity>([
  "brand_config",
  "home_banners",
  "menu_categories",
  "menu_items",
  "tags_master",
  "facilities",
]);

function isStructuralEntity(val: unknown): val is StructuralEntity {
  return typeof val === "string" && VALID_ENTITIES.has(val as StructuralEntity);
}

/**
 * Guarantees a `sheet_sync_queue` entry exists for Developer structural mutations
 * (covering tables that may not have DB triggers attached or Service-Role operations).
 */
async function ensureQueueEntry(options: {
  serviceClient: SupabaseClient;
  entity: StructuralEntity;
  recordId: string;
  operation: "INSERT" | "UPDATE" | "DELETE";
  payload: Record<string, unknown> | null;
  sinceIso: string;
}) {
  const { serviceClient, entity, recordId, operation, payload, sinceIso } =
    options;
  const mapping = getMappingByTable(entity);

  const { data: existing } = await serviceClient
    .from("sheet_sync_queue")
    .select("id")
    .eq("table_name", entity)
    .eq("record_id", recordId)
    .eq("status", "pending")
    .gte("created_at", sinceIso)
    .limit(1);

  if (existing && existing.length > 0) {
    return;
  }

  await serviceClient.from("sheet_sync_queue").insert({
    target_sheet_tab: mapping.tabName,
    table_name: entity,
    record_id: recordId,
    operation,
    payload,
    changed_role: "developer",
    status: "pending",
  });
}

/**
 * GET /api/dev/structure
 * Returns all 6 structural tables (including inactive rows) for Developer Studio
 */
export async function GET() {
  const gate = await requireDeveloper();
  if (!gate.authorized) return gate.response;

  try {
    const { serviceClient } = gate;

    const [brandRes, bannersRes, catRes, itemsRes, tagsRes, facRes] =
      await Promise.all([
        serviceClient
          .from("brand_config")
          .select("*")
          .order("id", { ascending: true })
          .limit(1)
          .maybeSingle(),
        serviceClient
          .from("home_banners")
          .select("*")
          .order("sort_order", { ascending: true }),
        serviceClient
          .from("menu_categories")
          .select("*")
          .order("sort_order", { ascending: true }),
        serviceClient
          .from("menu_items")
          .select("*")
          .order("sort_order", { ascending: true }),
        serviceClient
          .from("tags_master")
          .select("*")
          .order("sort_order", { ascending: true }),
        serviceClient
          .from("facilities")
          .select("*")
          .order("sort_order", { ascending: true }),
      ]);

    const runtime = readRuntimeStore();

    return NextResponse.json({
      ok: true,
      brand: brandRes.data ?? runtime.brand_config,
      banners:
        bannersRes.data && bannersRes.data.length > 0
          ? bannersRes.data
          : bannersRes.error
            ? runtime.home_banners
            : [],
      categories:
        catRes.data && catRes.data.length > 0
          ? catRes.data
          : catRes.error
            ? runtime.menu_categories
            : [],
      items:
        itemsRes.data && itemsRes.data.length > 0
          ? itemsRes.data
          : itemsRes.error
            ? runtime.menu_items
            : [],
      tags:
        tagsRes.data && tagsRes.data.length > 0
          ? tagsRes.data
          : tagsRes.error
            ? runtime.tags_master
            : [],
      facilities:
        facRes.data && facRes.data.length > 0
          ? facRes.data
          : facRes.error
            ? runtime.facilities
            : [],
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat data struktur.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * POST /api/dev/structure
 * Creates a new structural slot/record (Banner, Category, Menu Item, Tag, Facility)
 */
export async function POST(request: Request) {
  const gate = await requireDeveloper();
  if (!gate.authorized) return gate.response;

  try {
    const { serviceClient } = gate;
    const body = (await request.json()) as {
      entity?: unknown;
      payload?: Record<string, unknown>;
    };

    if (!isStructuralEntity(body.entity) || body.entity === "brand_config") {
      return NextResponse.json(
        { error: "Entitas penambahan struktur tidak valid." },
        { status: 400 },
      );
    }

    const entity = body.entity;
    const raw = body.payload ?? {};
    const mapping = getMappingByTable(entity);
    const stamp = Date.now().toString(36).toUpperCase();
    const startedAt = new Date().toISOString();

    let insertRecord: Record<string, unknown> = {};

    switch (entity) {
      case "home_banners": {
        const slot = String(raw.section_slot ?? "promo").toLowerCase();
        const bannerId =
          String(raw.banner_id ?? "").trim() ||
          `BNR-${slot.toUpperCase()}-${stamp}`;
        insertRecord = {
          banner_id: bannerId,
          section_slot: ["hero", "promo", "event"].includes(slot)
            ? slot
            : "promo",
          media_type: raw.media_type === "video" ? "video" : "image",
          asset_filename:
            String(raw.asset_filename ?? "").trim() || "default-fallback.webp",
          title: String(raw.title ?? "").trim() || null,
          subtitle: String(raw.subtitle ?? "").trim() || null,
          cta_label: String(raw.cta_label ?? "").trim() || null,
          cta_link: String(raw.cta_link ?? "").trim() || null,
          sort_order: Number(raw.sort_order ?? 99),
          is_active:
            raw.is_active !== undefined ? Boolean(raw.is_active) : true,
          updated_at: startedAt,
        };
        break;
      }

      case "menu_categories": {
        const name = String(raw.category_name ?? "").trim();
        if (!name) {
          return NextResponse.json(
            { error: "Nama kategori wajib diisi." },
            { status: 400 },
          );
        }
        const slug = String(raw.slug ?? "").trim() || toAssetSlug(name);
        const categoryId =
          String(raw.category_id ?? "").trim() ||
          `CAT-${slug.toUpperCase().replace(/[^A-Z0-9]+/g, "-")}`;
        insertRecord = {
          category_id: categoryId,
          category_name: name,
          slug,
          home_cover_asset:
            String(raw.home_cover_asset ?? "").trim() ||
            "cat_cover_coffee.webp",
          sort_order: Number(raw.sort_order ?? 99),
          is_active:
            raw.is_active !== undefined ? Boolean(raw.is_active) : true,
          updated_at: startedAt,
        };
        break;
      }

      case "menu_items": {
        const menuName = String(raw.menu_name ?? "").trim();
        const categoryId = String(raw.category_id ?? "").trim();
        const price = Number(raw.price ?? 0);
        if (!menuName || !categoryId) {
          return NextResponse.json(
            { error: "Nama menu dan kategori wajib diisi." },
            { status: 400 },
          );
        }
        const itemId = String(raw.item_id ?? "").trim() || `MNU-${stamp}`;
        const rawDiscount = raw.discount_price;
        const discountPrice =
          rawDiscount === null ||
          rawDiscount === undefined ||
          String(rawDiscount).trim() === "" ||
          Number(rawDiscount) <= 0
            ? null
            : Math.round(Number(rawDiscount));

        insertRecord = {
          item_id: itemId,
          category_id: categoryId,
          menu_name: menuName,
          price: Math.max(0, Math.round(price)),
          discount_price: discountPrice,
          description: String(raw.description ?? "").trim() || null,
          tags: parseSheetTags(raw.tags),
          asset_filename:
            String(raw.asset_filename ?? "").trim() ||
            "menu_coffee_iced-americano.webp",
          is_barista_pick: Boolean(raw.is_barista_pick),
          is_available:
            raw.is_available !== undefined ? Boolean(raw.is_available) : true,
          sort_order: Number(raw.sort_order ?? 99),
          updated_at: startedAt,
        };
        break;
      }

      case "tags_master": {
        const label = String(raw.tag_label ?? "").trim();
        if (!label) {
          return NextResponse.json(
            { error: "Label tag wajib diisi." },
            { status: 400 },
          );
        }
        const tagId =
          String(raw.tag_id ?? "").trim() ||
          `TAG-${toAssetSlug(label).toUpperCase()}`;
        const group = String(raw.tag_group ?? "flavor").toLowerCase();
        insertRecord = {
          tag_id: tagId,
          tag_label: label,
          tag_group: ["flavor", "temperature", "dietary", "promo"].includes(
            group,
          )
            ? group
            : "flavor",
          show_in_quick_bar: Boolean(raw.show_in_quick_bar),
          sort_order: Number(raw.sort_order ?? 99),
          updated_at: startedAt,
        };
        break;
      }

      case "facilities": {
        const facName = String(raw.facility_name ?? "").trim();
        if (!facName) {
          return NextResponse.json(
            { error: "Nama fasilitas wajib diisi." },
            { status: 400 },
          );
        }
        const facId = String(raw.facility_id ?? "").trim() || `FAC-${stamp}`;
        insertRecord = {
          facility_id: facId,
          facility_name: facName,
          short_desc: String(raw.short_desc ?? "").trim() || null,
          asset_filename:
            String(raw.asset_filename ?? "").trim() ||
            "fac_outdoor-seating.webp",
          sort_order: Number(raw.sort_order ?? 99),
          is_active:
            raw.is_active !== undefined ? Boolean(raw.is_active) : true,
          updated_at: startedAt,
        };
        break;
      }
    }

    const { data, error } = await serviceClient
      .from(entity)
      .insert(insertRecord)
      .select("*")
      .single();

    if (error) {
      if (error.code === "42501") {
        const store = readRuntimeStore();
        (store[entity] as unknown as Record<string, unknown>[]).push(
          insertRecord,
        );
        writeRuntimeStore(store);
        const fallbackId = String(insertRecord[mapping.pkColumn]);
        revalidatePath("/");
        revalidatePath("/menu");
        void syncSingleRecordDirectToSheet({
          entity,
          recordId: fallbackId,
          operation: "INSERT",
          record: insertRecord,
        });
        return NextResponse.json({ ok: true, data: insertRecord });
      }
      return NextResponse.json(
        { error: `Gagal menambah data ${entity}: ${error.message}` },
        { status: 500 },
      );
    }

    const recordId = String(
      (data as Record<string, unknown>)[mapping.pkColumn],
    );

    await ensureQueueEntry({
      serviceClient,
      entity,
      recordId,
      operation: "INSERT",
      payload: data as Record<string, unknown>,
      sinceIso: startedAt,
    });

    revalidatePath("/");
    revalidatePath("/menu");

    void triggerSilentSheetSync({
      entity,
      recordId,
      actorRole: "developer",
    });

    return NextResponse.json({ ok: true, data });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menambah struktur baru.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * PATCH /api/dev/structure
 * Full structural & theme update (including sort_order reorder, active toggle, hex colors, GPS coordinates)
 */
export async function PATCH(request: Request) {
  const gate = await requireDeveloper();
  if (!gate.authorized) return gate.response;

  try {
    const { serviceClient } = gate;
    const body = (await request.json()) as {
      entity?: unknown;
      id?: string | number;
      payload?: Record<string, unknown>;
    };

    if (!isStructuralEntity(body.entity)) {
      return NextResponse.json(
        { error: "Entitas struktur tidak valid." },
        { status: 400 },
      );
    }

    if (body.id === undefined || body.id === null || String(body.id) === "") {
      return NextResponse.json(
        { error: "ID record wajib diisi." },
        { status: 400 },
      );
    }

    const entity = body.entity;
    const mapping = getMappingByTable(entity);
    const rawPayload = body.payload ?? {};
    const startedAt = new Date().toISOString();

    const cleanUpdate: Record<string, unknown> = {};
    for (const col of mapping.headers) {
      if (col === mapping.pkColumn) continue;
      if (!(col in rawPayload)) continue;

      const val = rawPayload[col];
      if (col === "tags") {
        cleanUpdate.tags = parseSheetTags(val);
      } else if (col === "maps_lat" || col === "maps_lng") {
        cleanUpdate[col] = val === null || val === "" ? null : Number(val);
      } else if (col === "price" || col === "sort_order") {
        cleanUpdate[col] = Math.round(Number(val ?? 0));
      } else if (col === "discount_price") {
        cleanUpdate.discount_price =
          val === null || val === "" || Number(val) <= 0
            ? null
            : Math.round(Number(val));
      } else if (
        col === "is_active" ||
        col === "is_available" ||
        col === "is_barista_pick" ||
        col === "show_in_quick_bar"
      ) {
        cleanUpdate[col] = Boolean(val);
      } else {
        cleanUpdate[col] =
          typeof val === "string" && val.trim() === "" ? null : val;
      }
    }

    cleanUpdate.updated_at = startedAt;

    const pkFilter =
      entity === "brand_config" ? Number(body.id) || 1 : String(body.id);

    const { data, error } = await serviceClient
      .from(entity)
      .upsert(
        entity === "brand_config"
          ? { id: pkFilter, ...cleanUpdate }
          : { [mapping.pkColumn]: pkFilter, ...cleanUpdate },
        { onConflict: mapping.pkColumn },
      )
      .select("*")
      .single();

    if (error) {
      if (error.code === "42501") {
        const runtimeUpdated = updateRuntimeEntityRecord(
          entity,
          mapping.pkColumn,
          pkFilter,
          cleanUpdate,
        );
        revalidatePath("/");
        revalidatePath("/menu");
        void syncSingleRecordDirectToSheet({
          entity,
          recordId: String(pkFilter),
          operation: "UPDATE",
          record: runtimeUpdated,
        });
        return NextResponse.json({ ok: true, data: runtimeUpdated });
      }
      return NextResponse.json(
        { error: `Gagal memperbarui ${entity}: ${error.message}` },
        { status: 500 },
      );
    }

    await ensureQueueEntry({
      serviceClient,
      entity,
      recordId: String(pkFilter),
      operation: "UPDATE",
      payload: data as Record<string, unknown>,
      sinceIso: startedAt,
    });

    revalidatePath("/");
    revalidatePath("/menu");

    void triggerSilentSheetSync({
      entity,
      recordId: String(pkFilter),
      actorRole: "developer",
    });

    return NextResponse.json({ ok: true, data });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memperbarui struktur.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * DELETE /api/dev/structure
 * Deletes a structural record and enqueues row removal in Google Sheets
 */
export async function DELETE(request: Request) {
  const gate = await requireDeveloper();
  if (!gate.authorized) return gate.response;

  try {
    const { serviceClient } = gate;
    const body = (await request.json()) as {
      entity?: unknown;
      id?: string | number;
    };

    if (!isStructuralEntity(body.entity) || body.entity === "brand_config") {
      return NextResponse.json(
        { error: "Entitas tidak dapat dihapus." },
        { status: 400 },
      );
    }

    const entity = body.entity;
    const recordId = String(body.id ?? "").trim();
    if (!recordId) {
      return NextResponse.json(
        { error: "ID record yang akan dihapus wajib diisi." },
        { status: 400 },
      );
    }

    // Protect against deleting a category that still has child menu items
    if (entity === "menu_categories") {
      const { count } = await serviceClient
        .from("menu_items")
        .select("item_id", { count: "exact", head: true })
        .eq("category_id", recordId);

      if ((count ?? 0) > 0) {
        return NextResponse.json(
          {
            error: `Kategori ini masih memiliki ${count} item menu. Pindahkan atau hapus item menu terkait terlebih dahulu.`,
          },
          { status: 400 },
        );
      }
    }

    const mapping = getMappingByTable(entity);
    const startedAt = new Date().toISOString();

    const { error } = await serviceClient
      .from(entity)
      .delete()
      .eq(mapping.pkColumn, recordId);

    if (error) {
      if (error.code === "42501") {
        const store = readRuntimeStore();
        const filtered = (
          store[entity] as unknown as Record<string, unknown>[]
        ).filter((r) => String(r[mapping.pkColumn]) !== recordId);
        (store as unknown as Record<string, unknown>)[entity] = filtered;
        writeRuntimeStore(store);
        revalidatePath("/");
        revalidatePath("/menu");
        void syncSingleRecordDirectToSheet({
          entity,
          recordId,
          operation: "DELETE",
          record: null,
        });
        return NextResponse.json({ ok: true, deletedId: recordId });
      }
      return NextResponse.json(
        { error: `Gagal menghapus ${recordId}: ${error.message}` },
        { status: 500 },
      );
    }

    await ensureQueueEntry({
      serviceClient,
      entity,
      recordId,
      operation: "DELETE",
      payload: { [mapping.pkColumn]: recordId },
      sinceIso: startedAt,
    });

    revalidatePath("/");
    revalidatePath("/menu");

    void triggerSilentSheetSync({
      entity,
      recordId,
      actorRole: "developer",
    });

    return NextResponse.json({ ok: true, deletedId: recordId });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menghapus item struktur.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
