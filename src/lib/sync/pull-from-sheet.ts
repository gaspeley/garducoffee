import { revalidatePath } from "next/cache";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import {
  BrandConfig,
  Facility,
  HomeBanner,
  MenuCategory,
  MenuItem,
  StructuralEntity,
  TagMaster,
} from "@/types/schema";
import { readRuntimeStore, writeRuntimeStore } from "./runtime-store";
import {
  columnNumberToLetter,
  ensureSheetTabsExist,
  getGoogleSheetsContext,
} from "./google-sheets-client";
import {
  CANONICAL_TAB_NAMES,
  CanonicalSheetTab,
  getMappingByTable,
  parseSheetTabRows,
  SheetValidationError,
} from "./schema-mapper";

export interface TableDiffSummary {
  tab: CanonicalSheetTab;
  table: StructuralEntity;
  sheetRows: number;
  toInsert: number;
  toUpdate: number;
  unchanged: number;
}

export interface PullSyncReport {
  ok: boolean;
  dryRun: boolean;
  canApply: boolean;
  applied: boolean;
  totalToInsert: number;
  totalToUpdate: number;
  totalUnchanged: number;
  tables: TableDiffSummary[];
  errors: SheetValidationError[];
  syncedAt?: string;
}

/** Strict relational upsert order (parents before foreign-key children) */
const ORDERED_SYNC_TABLES: readonly StructuralEntity[] = [
  "brand_config",
  "menu_categories",
  "tags_master",
  "menu_items",
  "home_banners",
  "facilities",
];

function stableRecordSignature(
  record: Record<string, unknown>,
  headers: readonly string[],
): string {
  const normalized: Record<string, unknown> = {};
  for (const key of headers) {
    const val = record[key];
    if (Array.isArray(val)) {
      normalized[key] = val.map((item) => String(item).trim());
    } else if (val === undefined || val === "") {
      normalized[key] = null;
    } else {
      normalized[key] = val;
    }
  }
  return JSON.stringify(normalized);
}

/**
 * Pulls all 6 relational tabs from Google Sheets into Supabase.
 * - `dryRun: true`: validates schema & FK integrity and computes insert/update diff summary without writing.
 * - `dryRun: false`: performs ordered Service-Role upserts, suppresses echo queue rows, and updates `developer_sync_meta`.
 */
export async function pullFromGoogleSheet(options: {
  dryRun?: boolean;
}): Promise<PullSyncReport> {
  const dryRun = options.dryRun ?? true;
  const serviceClient = createSupabaseServiceClient();

  if (!serviceClient) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY tidak tersedia untuk operasi Pull Sync.",
    );
  }

  const { sheets, spreadsheetId } = await getGoogleSheetsContext();
  await ensureSheetTabsExist(sheets, spreadsheetId, CANONICAL_TAB_NAMES);

  // 1. Batch-fetch all 6 tabs in a single Google Sheets API call
  const ranges = ORDERED_SYNC_TABLES.map((table) => {
    const mapping = getMappingByTable(table);
    const lastCol = columnNumberToLetter(mapping.headers.length + 4);
    return `${mapping.tabName}!A1:${lastCol}1000`;
  });

  const batchRes = await sheets.spreadsheets.values.batchGet({
    spreadsheetId,
    ranges,
    valueRenderOption: "UNFORMATTED_VALUE",
  });

  const valueRanges = batchRes.data.valueRanges ?? [];
  const parsedByTable = new Map<StructuralEntity, Record<string, unknown>[]>();
  const allErrors: SheetValidationError[] = [];

  ORDERED_SYNC_TABLES.forEach((table, idx) => {
    const mapping = getMappingByTable(table);
    const grid = (valueRanges[idx]?.values as string[][] | undefined) ?? [];
    const { records, errors } = parseSheetTabRows(mapping, grid);
    parsedByTable.set(table, records);
    allErrors.push(...errors);
  });

  // 2. Fetch current Supabase records to compute diff & verify foreign keys (fallback to runtime store if 42501)
  const existingByTable = new Map<
    StructuralEntity,
    Map<string, Record<string, unknown>>
  >();
  let useRuntimeFallback = false;
  const currentRuntime = readRuntimeStore();

  for (const table of ORDERED_SYNC_TABLES) {
    const mapping = getMappingByTable(table);
    const { data, error } = await serviceClient.from(table).select("*");
    let sourceRows: Record<string, unknown>[] = [];

    if (error) {
      if (error.code === "42501") {
        useRuntimeFallback = true;
        sourceRows =
          table === "brand_config"
            ? [
                currentRuntime.brand_config as unknown as Record<
                  string,
                  unknown
                >,
              ]
            : (currentRuntime[table] as unknown as Record<string, unknown>[]);
      } else {
        throw new Error(
          `Gagal membaca tabel Supabase ${table}: ${error.message}`,
        );
      }
    } else {
      sourceRows = (data ?? []) as Record<string, unknown>[];
    }

    const rowMap = new Map<string, Record<string, unknown>>();
    for (const row of sourceRows) {
      rowMap.set(String(row[mapping.pkColumn]), row);
    }
    existingByTable.set(table, rowMap);
  }

  // 3. Foreign-Key Referential Integrity Check (`menu_items.category_id` -> `menu_categories.category_id`)
  const validCategoryIds = new Set<string>();
  for (const cat of parsedByTable.get("menu_categories") ?? []) {
    validCategoryIds.add(String(cat.category_id));
  }
  for (const existingCatId of existingByTable.get("menu_categories")?.keys() ??
    []) {
    validCategoryIds.add(existingCatId);
  }

  const sheetMenuItems = parsedByTable.get("menu_items") ?? [];
  sheetMenuItems.forEach((item, idx) => {
    const catId = String(item.category_id ?? "");
    if (!validCategoryIds.has(catId)) {
      allErrors.push({
        tab: "04_Menu_Items",
        rowNumber: idx + 2,
        recordId: String(item.item_id ?? ""),
        message: `category_id "${catId}" pada menu "${item.menu_name}" tidak ditemukan di 03_Menu_Categories.`,
      });
    }
  });

  // 4. Compute Insert / Update / Unchanged Diff Summary per Table
  const tableSummaries: TableDiffSummary[] = [];
  let totalToInsert = 0;
  let totalToUpdate = 0;
  let totalUnchanged = 0;

  for (const table of ORDERED_SYNC_TABLES) {
    const mapping = getMappingByTable(table);
    const incomingRows = parsedByTable.get(table) ?? [];
    const currentMap = existingByTable.get(table) ?? new Map();

    let toInsert = 0;
    let toUpdate = 0;
    let unchanged = 0;

    for (const row of incomingRows) {
      const pk = String(row[mapping.pkColumn]);
      const existing = currentMap.get(pk);
      if (!existing) {
        toInsert += 1;
      } else {
        const sigIncoming = stableRecordSignature(row, mapping.headers);
        const sigExisting = stableRecordSignature(existing, mapping.headers);
        if (sigIncoming === sigExisting) {
          unchanged += 1;
        } else {
          toUpdate += 1;
        }
      }
    }

    totalToInsert += toInsert;
    totalToUpdate += toUpdate;
    totalUnchanged += unchanged;

    tableSummaries.push({
      tab: mapping.tabName,
      table,
      sheetRows: incomingRows.length,
      toInsert,
      toUpdate,
      unchanged,
    });
  }

  const totalIncomingRows = tableSummaries.reduce(
    (acc, t) => acc + t.sheetRows,
    0,
  );
  const canApply = allErrors.length === 0 && totalIncomingRows > 0;

  if (dryRun || !canApply) {
    return {
      ok: allErrors.length === 0,
      dryRun,
      canApply,
      applied: false,
      totalToInsert,
      totalToUpdate,
      totalUnchanged,
      tables: tableSummaries,
      errors: allErrors,
    };
  }

  // 5. Execute Ordered Upserts via Service Role Client (or Runtime Store when 42501 is active)
  const pullStartedAt = new Date().toISOString();

  if (!useRuntimeFallback) {
    for (const table of ORDERED_SYNC_TABLES) {
      const mapping = getMappingByTable(table);
      const rows = parsedByTable.get(table) ?? [];
      if (rows.length === 0) continue;

      const rowsWithTimestamp = rows.map((r) => ({
        ...r,
        updated_at: pullStartedAt,
      }));

      const { error: upsertErr } = await serviceClient
        .from(table)
        .upsert(rowsWithTimestamp, { onConflict: mapping.pkColumn });

      if (upsertErr) {
        if (upsertErr.code === "42501") {
          useRuntimeFallback = true;
          break;
        }
        throw new Error(
          `Gagal melakukan upsert pada tabel ${table}: ${upsertErr.message}`,
        );
      }
    }
  }

  // Always mirror latest pulled Sheet snapshot to runtime store
  const nextBrand =
    (parsedByTable.get("brand_config")?.[0] as unknown as
      BrandConfig | undefined) ?? currentRuntime.brand_config;
  writeRuntimeStore({
    brand_config: nextBrand,
    home_banners:
      (parsedByTable.get("home_banners") as unknown as HomeBanner[]) ??
      currentRuntime.home_banners,
    menu_categories:
      (parsedByTable.get("menu_categories") as unknown as MenuCategory[]) ??
      currentRuntime.menu_categories,
    menu_items:
      (parsedByTable.get("menu_items") as unknown as MenuItem[]) ??
      currentRuntime.menu_items,
    tags_master:
      (parsedByTable.get("tags_master") as unknown as TagMaster[]) ??
      currentRuntime.tags_master,
    facilities:
      (parsedByTable.get("facilities") as unknown as Facility[]) ??
      currentRuntime.facilities,
    updated_at: pullStartedAt,
  });

  const syncedAt = new Date().toISOString();

  if (!useRuntimeFallback) {
    // Suppress any echo trigger rows inserted during Service Role pull (`changed_by IS NULL`)
    await serviceClient
      .from("sheet_sync_queue")
      .update({
        status: "synced",
        synced_at: syncedAt,
        error_message: null,
      })
      .eq("status", "pending")
      .is("changed_by", null)
      .gte("created_at", pullStartedAt);

    // Update `developer_sync_meta.last_import_from_sheet_at`
    await serviceClient.from("developer_sync_meta").upsert(
      {
        id: 1,
        last_import_from_sheet_at: syncedAt,
        updated_at: syncedAt,
      },
      { onConflict: "id" },
    );
  }

  revalidatePath("/");
  revalidatePath("/menu");

  return {
    ok: true,
    dryRun: false,
    canApply: true,
    applied: true,
    totalToInsert,
    totalToUpdate,
    totalUnchanged,
    tables: tableSummaries,
    errors: [],
    syncedAt,
  };
}
