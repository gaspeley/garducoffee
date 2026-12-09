import {
  MOCK_BRAND_CONFIG,
  MOCK_FACILITIES,
  MOCK_HOME_BANNERS,
  MOCK_MENU_CATEGORIES,
  MOCK_MENU_ITEMS,
  MOCK_TAGS_MASTER,
} from "@/lib/mock-data";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { SheetSyncQueueItem, StructuralEntity } from "@/types/schema";
import {
  columnNumberToLetter,
  ensureSheetTabsExist,
  getGoogleSheetsContext,
  isGoogleSheetsConfigured,
} from "./google-sheets-client";
import {
  CANONICAL_TAB_NAMES,
  CanonicalSheetTab,
  // getMappingByTable,
  resolveMappingFromQueueItem,
  serializeEntityToSheetRow,
  SHEET_TAB_MAPPINGS,
} from "./schema-mapper";

export interface PushQueueReport {
  ok: boolean;
  processed: number;
  synced: number;
  failed: number;
  syncedAt?: string;
  errors: { queueId: number; recordId: string; error: string }[];
}

export interface InitHeadersReport {
  ok: boolean;
  tabsInitialized: CanonicalSheetTab[];
  rowsExported: number;
  syncedAt: string;
}

/**
 * 1-Click Template Initializer & Optional Full Database Exporter
 * - Ensures all 6 canonical tabs exist in the Google Sheet
 * - Writes Row 1 canonical headers if missing (or refreshes them when exporting)
 * - Optionally exports all current Supabase records (or Phase 1 starter fallback if DB is empty)
 */
export async function initializeSheetHeaders(options?: {
  exportCurrentData?: boolean;
}): Promise<InitHeadersReport> {
  const exportCurrentData = Boolean(options?.exportCurrentData);
  const serviceClient = createSupabaseServiceClient();

  if (!serviceClient) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY tidak ditemukan.");
  }

  const { sheets, spreadsheetId } = await getGoogleSheetsContext();
  await ensureSheetTabsExist(sheets, spreadsheetId, CANONICAL_TAB_NAMES);

  const tabsInitialized: CanonicalSheetTab[] = [];
  let rowsExported = 0;

  const fallbackByTable: Record<StructuralEntity, Record<string, unknown>[]> = {
    brand_config: [MOCK_BRAND_CONFIG as unknown as Record<string, unknown>],
    home_banners: MOCK_HOME_BANNERS as unknown as Record<string, unknown>[],
    menu_categories: MOCK_MENU_CATEGORIES as unknown as Record<
      string,
      unknown
    >[],
    menu_items: MOCK_MENU_ITEMS as unknown as Record<string, unknown>[],
    tags_master: MOCK_TAGS_MASTER as unknown as Record<string, unknown>[],
    facilities: MOCK_FACILITIES as unknown as Record<string, unknown>[],
  };

  for (const mapping of SHEET_TAB_MAPPINGS) {
    const endCol = columnNumberToLetter(mapping.headers.length);

    if (!exportCurrentData) {
      // Check if Row 1 already has headers; only write headers if blank
      const existingHeaderRes = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range: `${mapping.tabName}!A1:${endCol}1`,
      });
      const firstRow = existingHeaderRes.data.values?.[0] ?? [];
      const hasHeaders = firstRow.some(
        (cell) => String(cell ?? "").trim().length > 0,
      );

      if (!hasHeaders) {
        await sheets.spreadsheets.values.update({
          spreadsheetId,
          range: `${mapping.tabName}!A1:${endCol}1`,
          valueInputOption: "RAW",
          requestBody: {
            values: [Array.from(mapping.headers)],
          },
        });
      }
      tabsInitialized.push(mapping.tabName);
      continue;
    }

    // Export mode: fetch live rows ordered by PK or sort_order
    const orderCol = mapping.tableName === "brand_config" ? "id" : "sort_order";
    const { data, error } = await serviceClient
      .from(mapping.tableName)
      .select("*")
      .order(orderCol, { ascending: true });

    const records =
      !error && data && data.length > 0
        ? (data as Record<string, unknown>[])
        : fallbackByTable[mapping.tableName];

    const serializedRows = records.map((rec) =>
      serializeEntityToSheetRow(mapping, rec),
    );

    // Clear tab & write clean Header + Data rows
    await sheets.spreadsheets.values.clear({
      spreadsheetId,
      range: `${mapping.tabName}!A1:Z1000`,
    });

    const allValues: (string | number | boolean)[][] = [
      Array.from(mapping.headers),
      ...serializedRows,
    ];

    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${mapping.tabName}!A1:${endCol}${allValues.length}`,
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: allValues,
      },
    });

    rowsExported += serializedRows.length;
    tabsInitialized.push(mapping.tabName);
  }

  const syncedAt = new Date().toISOString();

  if (exportCurrentData) {
    // Mark pending queue items up to now as synced since full snapshot was exported
    await serviceClient
      .from("sheet_sync_queue")
      .update({
        status: "synced",
        synced_at: syncedAt,
        error_message: null,
      })
      .eq("status", "pending")
      .lte("created_at", syncedAt);

    await serviceClient.from("developer_sync_meta").upsert(
      {
        id: 1,
        last_push_to_sheet_at: syncedAt,
        updated_at: syncedAt,
      },
      { onConflict: "id" },
    );
  }

  return {
    ok: true,
    tabsInitialized,
    rowsExported,
    syncedAt,
  };
}

/**
 * Processes pending (and optionally failed) rows in `public.sheet_sync_queue` chronologically (`created_at ASC`)
 * and mirrors INSERT / UPDATE / DELETE changes directly into the target Google Sheet tabs.
 */
export async function pushPendingQueueToSheet(options?: {
  includeFailed?: boolean;
  limit?: number;
}): Promise<PushQueueReport> {
  const includeFailed = Boolean(options?.includeFailed);
  const limit = options?.limit ?? 50;

  const serviceClient = createSupabaseServiceClient();
  if (!serviceClient) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY tidak ditemukan.");
  }

  const statuses = includeFailed ? ["pending", "failed"] : ["pending"];
  const { data: queueData, error: queueErr } = await serviceClient
    .from("sheet_sync_queue")
    .select("*")
    .in("status", statuses)
    .order("created_at", { ascending: true })
    .limit(limit);

  if (queueErr) {
    throw new Error(`Gagal membaca sheet_sync_queue: ${queueErr.message}`);
  }

  const queueItems = (queueData ?? []) as SheetSyncQueueItem[];
  if (queueItems.length === 0) {
    return {
      ok: true,
      processed: 0,
      synced: 0,
      failed: 0,
      errors: [],
    };
  }

  if (!isGoogleSheetsConfigured()) {
    const configMsg =
      "Kredensial Google Sheets (GOOGLE_SHEET_ID / SERVICE_ACCOUNT) belum terpasang di server.";
    for (const item of queueItems) {
      await serviceClient
        .from("sheet_sync_queue")
        .update({
          status: "failed",
          error_message: configMsg,
        })
        .eq("id", item.id);
    }
    return {
      ok: false,
      processed: queueItems.length,
      synced: 0,
      failed: queueItems.length,
      errors: queueItems.map((i) => ({
        queueId: i.id,
        recordId: i.record_id,
        error: configMsg,
      })),
    };
  }

  const { sheets, spreadsheetId } = await getGoogleSheetsContext();
  const sheetIdMap = await ensureSheetTabsExist(
    sheets,
    spreadsheetId,
    CANONICAL_TAB_NAMES,
  );

  // Cache per-tab grid in memory during batch run so multiple edits on same tab stay fast & consistent
  const tabGridCache = new Map<CanonicalSheetTab, string[][]>();

  async function getOrLoadTabGrid(
    tabName: CanonicalSheetTab,
    canonicalHeaders: readonly string[],
  ): Promise<string[][]> {
    const cached = tabGridCache.get(tabName);
    if (cached) return cached;

    const endCol = columnNumberToLetter(canonicalHeaders.length + 4);
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${tabName}!A1:${endCol}1000`,
    });

    let rows = (res.data.values as string[][] | undefined) ?? [];

    // Auto-initialize header row if the tab is completely blank
    if (
      rows.length === 0 ||
      !rows[0]?.some((c) => String(c ?? "").trim().length > 0)
    ) {
      const headerLine = Array.from(canonicalHeaders);
      const headerEndCol = columnNumberToLetter(headerLine.length);
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `${tabName}!A1:${headerEndCol}1`,
        valueInputOption: "RAW",
        requestBody: {
          values: [headerLine],
        },
      });
      rows = [headerLine];
    }

    tabGridCache.set(tabName, rows);
    return rows;
  }

  let syncedCount = 0;
  let failedCount = 0;
  const itemErrors: { queueId: number; recordId: string; error: string }[] = [];

  for (const item of queueItems) {
    try {
      const mapping = resolveMappingFromQueueItem(
        item.target_sheet_tab,
        item.table_name,
      );

      if (!mapping) {
        throw new Error(
          `Tab/tabel tidak dikenali: tab="${item.target_sheet_tab}" table="${item.table_name}"`,
        );
      }

      const grid = await getOrLoadTabGrid(mapping.tabName, mapping.headers);
      const headerRow = grid[0].map((h) => String(h ?? "").trim());
      const normalizedHeaders = headerRow.map(
        (h) => mapping.headerAliases?.[h.toLowerCase()] ?? h.toLowerCase(),
      );

      const pkColIndex = Math.max(
        0,
        normalizedHeaders.indexOf(mapping.pkColumn),
      );

      const targetPkStr = String(item.record_id).trim();
      let matchedRowIdx = -1;
      for (let r = 1; r < grid.length; r++) {
        const cellVal = String(grid[r]?.[pkColIndex] ?? "").trim();
        if (cellVal === targetPkStr) {
          matchedRowIdx = r;
          break;
        }
      }

      const op = String(item.operation ?? "UPDATE").toUpperCase();

      if (op === "DELETE") {
        if (matchedRowIdx >= 1) {
          const numericSheetId = sheetIdMap.get(mapping.tabName);
          if (typeof numericSheetId === "number") {
            await sheets.spreadsheets.batchUpdate({
              spreadsheetId,
              requestBody: {
                requests: [
                  {
                    deleteDimension: {
                      range: {
                        sheetId: numericSheetId,
                        dimension: "ROWS",
                        startIndex: matchedRowIdx,
                        endIndex: matchedRowIdx + 1,
                      },
                    },
                  },
                ],
              },
            });
            grid.splice(matchedRowIdx, 1);
          }
        }
      } else {
        // Fetch freshest record from Supabase first; fallback to queue JSON payload
        const normalizedPkFilter =
          mapping.tableName === "brand_config"
            ? Number(targetPkStr) || 1
            : targetPkStr;

        const { data: liveRecord } = await serviceClient
          .from(mapping.tableName)
          .select("*")
          .eq(mapping.pkColumn, normalizedPkFilter)
          .maybeSingle();

        const sourceRecord =
          (liveRecord as Record<string, unknown> | null) ??
          (item.payload as Record<string, unknown> | null);

        if (!sourceRecord) {
          throw new Error(
            `Data record ${targetPkStr} tidak ditemukan di DB maupun payload antrean.`,
          );
        }

        const effectiveHeaders =
          headerRow.length > 0 ? headerRow : mapping.headers;
        const rowValues = serializeEntityToSheetRow(
          mapping,
          sourceRecord,
          effectiveHeaders,
        );
        const endCol = columnNumberToLetter(effectiveHeaders.length);

        if (matchedRowIdx >= 1) {
          // Overwrite existing row (1-based A1 row number = matchedRowIdx + 1)
          const sheetRowNum = matchedRowIdx + 1;
          await sheets.spreadsheets.values.update({
            spreadsheetId,
            range: `${mapping.tabName}!A${sheetRowNum}:${endCol}${sheetRowNum}`,
            valueInputOption: "USER_ENTERED",
            requestBody: {
              values: [rowValues],
            },
          });
          grid[matchedRowIdx] = rowValues.map((v) => String(v));
        } else {
          // Append as new row
          await sheets.spreadsheets.values.append({
            spreadsheetId,
            range: `${mapping.tabName}!A:${endCol}`,
            valueInputOption: "USER_ENTERED",
            insertDataOption: "INSERT_ROWS",
            requestBody: {
              values: [rowValues],
            },
          });
          grid.push(rowValues.map((v) => String(v)));
        }
      }

      const itemSyncedAt = new Date().toISOString();
      await serviceClient
        .from("sheet_sync_queue")
        .update({
          status: "synced",
          synced_at: itemSyncedAt,
          error_message: null,
        })
        .eq("id", item.id);

      syncedCount += 1;
    } catch (err) {
      const errMessage =
        err instanceof Error
          ? err.message.slice(0, 500)
          : "Gagal menulis ke Google Sheets.";

      await serviceClient
        .from("sheet_sync_queue")
        .update({
          status: "failed",
          error_message: errMessage,
        })
        .eq("id", item.id);

      failedCount += 1;
      itemErrors.push({
        queueId: item.id,
        recordId: item.record_id,
        error: errMessage,
      });
    }
  }

  const finishedAt = new Date().toISOString();

  if (syncedCount > 0) {
    await serviceClient.from("developer_sync_meta").upsert(
      {
        id: 1,
        last_push_to_sheet_at: finishedAt,
        updated_at: finishedAt,
      },
      { onConflict: "id" },
    );
  }

  return {
    ok: failedCount === 0,
    processed: queueItems.length,
    synced: syncedCount,
    failed: failedCount,
    syncedAt: finishedAt,
    errors: itemErrors,
  };
}
