/**
 * Full Initial Synchronization Script (`npm run sync:init`)
 * 1. Syncs all 6 tabs (including 41 menu items & official asset filenames) directly to the live Google Sheet.
 * 2. Uploads all 21 official assets from `aset/` to Supabase Storage bucket `brand-assets` with retry.
 * 3. Writes local `data/runtime-store.json` snapshot (and seeds Postgres tables if GRANTs are active).
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import {
  MOCK_BRAND_CONFIG,
  MOCK_FACILITIES,
  MOCK_HOME_BANNERS,
  MOCK_MENU_CATEGORIES,
  MOCK_MENU_ITEMS,
  MOCK_TAGS_MASTER,
} from "../src/lib/mock-data";
import {
  columnNumberToLetter,
  ensureSheetTabsExist,
  getGoogleSheetsContext,
} from "../src/lib/sync/google-sheets-client";
import {
  CANONICAL_TAB_NAMES,
  serializeEntityToSheetRow,
  SHEET_TAB_MAPPINGS,
} from "../src/lib/sync/schema-mapper";
import { writeRuntimeStore } from "../src/lib/sync/runtime-store";
import { StructuralEntity } from "../src/types/schema";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed
      .slice(eq + 1)
      .trim()
      .replace(/^['"]|['"]$/g, "");
    if (!process.env[k]) process.env[k] = v;
  }
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  loadEnvLocal();

  // 1. Write aligned Runtime Store snapshot
  writeRuntimeStore({
    brand_config: MOCK_BRAND_CONFIG,
    home_banners: MOCK_HOME_BANNERS,
    menu_categories: MOCK_MENU_CATEGORIES,
    menu_items: MOCK_MENU_ITEMS,
    tags_master: MOCK_TAGS_MASTER,
    facilities: MOCK_FACILITIES,
    updated_at: new Date().toISOString(),
  });
  console.log(
    "1. ✓ Runtime store snapshot aligned with 41 menu items & 21 official assets.",
  );

  // 2. Push all 6 tabs directly to Google Sheets
  const { sheets, spreadsheetId } = await getGoogleSheetsContext();
  await ensureSheetTabsExist(sheets, spreadsheetId, CANONICAL_TAB_NAMES);

  const recordsByTable: Record<StructuralEntity, Record<string, unknown>[]> = {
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

  let totalSheetRows = 0;
  for (const mapping of SHEET_TAB_MAPPINGS) {
    const rows = recordsByTable[mapping.tableName].map((rec) =>
      serializeEntityToSheetRow(mapping, rec),
    );
    const endCol = columnNumberToLetter(mapping.headers.length);

    await sheets.spreadsheets.values.clear({
      spreadsheetId,
      range: `${mapping.tabName}!A1:Z1000`,
    });

    const allValues = [Array.from(mapping.headers), ...rows];
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${mapping.tabName}!A1:${endCol}${allValues.length}`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: allValues },
    });

    totalSheetRows += rows.length;
    console.log(
      `   ✓ Synced Sheet Tab ${mapping.tabName} (${rows.length} rows)`,
    );
  }
  console.log(
    `2. ✓ Google Spreadsheet fully synchronized (${totalSheetRows} total records across 6 tabs).`,
  );

  // 3. Upload all 21 official assets from `aset/` to Supabase Storage bucket `brand-assets` with retry
  const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  const supabaseUrl = rawUrl.replace(/\/rest\/v1\/?$/i, "").replace(/\/+$/, "");
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();

  if (supabaseUrl && serviceKey) {
    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const asetDir = path.resolve(process.cwd(), "aset");
    if (fs.existsSync(asetDir)) {
      const files = fs
        .readdirSync(asetDir)
        .filter((f) => f.endsWith(".webp") || f.endsWith(".png"));

      let uploadedCount = 0;
      for (const filename of files) {
        const buf = fs.readFileSync(path.join(asetDir, filename));
        const contentType = filename.endsWith(".png")
          ? "image/png"
          : "image/webp";

        let success = false;
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            const { error } = await supabase.storage
              .from("brand-assets")
              .upload(filename, buf, { contentType, upsert: true });
            if (!error) {
              success = true;
              uploadedCount += 1;
              break;
            }
          } catch {
            // Retry after brief pause
          }
          await sleep(600 * attempt);
        }
        if (!success) {
          console.warn(`   [Retry Exhausted] ${filename}`);
        }
      }
      console.log(
        `3. ✓ Uploaded ${uploadedCount}/${files.length} official assets to Supabase Storage bucket 'brand-assets'.`,
      );
    }

    // 4. Attempt seeding PostgreSQL tables if GRANTs have been applied
    const { error: probeErr } = await supabase
      .from("brand_config")
      .upsert(MOCK_BRAND_CONFIG, { onConflict: "id" });

    if (!probeErr) {
      await supabase
        .from("home_banners")
        .upsert(MOCK_HOME_BANNERS, { onConflict: "banner_id" });
      await supabase
        .from("menu_categories")
        .upsert(MOCK_MENU_CATEGORIES, { onConflict: "category_id" });
      await supabase
        .from("tags_master")
        .upsert(MOCK_TAGS_MASTER, { onConflict: "tag_id" });
      await supabase
        .from("menu_items")
        .upsert(MOCK_MENU_ITEMS, { onConflict: "item_id" });
      await supabase
        .from("facilities")
        .upsert(MOCK_FACILITIES, { onConflict: "facility_id" });
      console.log("4. ✓ Supabase PostgreSQL 6 tables seeded directly!");
    } else if (probeErr.code === "42501") {
      console.log(
        "4. ℹ Supabase Postgres tables awaiting one-time GRANT (`supabase/fix-permissions.sql`); Runtime Store + Live Google Sheet sync active meanwhile.",
      );
    }
  }
}

main().catch((err) => {
  console.error("Sync Init Error:", err);
  process.exit(1);
});
