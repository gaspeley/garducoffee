/**
 * Optional Phase 2 Seeding Script (`npm run seed`)
 * Seeds all 6 relational Supabase tables using Phase 1 Gardu Coffee starter data
 * AND uploads starter `.webp` assets from `public/assets/` to bucket `brand-assets`.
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

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed
      .slice(eqIdx + 1)
      .trim()
      .replace(/^['"]|['"]$/g, "");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function seed() {
  loadEnvLocal();

  const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  const supabaseUrl = rawUrl.replace(/\/rest\/v1\/?$/i, "").replace(/\/+$/, "");
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();

  if (!supabaseUrl || !serviceKey) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local",
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log(`Connecting to Supabase: ${supabaseUrl}`);

  // 1. Upload starter local WebP & PNG assets to `brand-assets` bucket
  const localAssetsDir = path.resolve(process.cwd(), "public", "assets");
  if (fs.existsSync(localAssetsDir)) {
    const files = fs
      .readdirSync(localAssetsDir)
      .filter((f) => f.endsWith(".webp") || f.endsWith(".png"));
    console.log(
      `Uploading ${files.length} starter assets to bucket 'brand-assets'...`,
    );

    for (const filename of files) {
      const fileBuffer = fs.readFileSync(path.join(localAssetsDir, filename));
      const contentType = filename.endsWith(".png")
        ? "image/png"
        : "image/webp";
      const { error: uploadErr } = await supabase.storage
        .from("brand-assets")
        .upload(filename, fileBuffer, {
          contentType,
          upsert: true,
        });
      if (uploadErr) {
        console.warn(`  [Warning] Upload ${filename}: ${uploadErr.message}`);
      }
    }
    console.log("  ✓ Starter assets uploaded to 'brand-assets'.");
  }

  // 2. Upsert 01_Brand_Config
  const { error: brandErr } = await supabase
    .from("brand_config")
    .upsert(MOCK_BRAND_CONFIG, { onConflict: "id" });

  if (brandErr) {
    if (brandErr.code === "42501") {
      console.error(
        "\n[PostgreSQL Permission Denied - Code 42501]\n" +
          "Jalankan terlebih dahulu isi file `supabase/fix-permissions.sql` di Supabase SQL Editor untuk memberi GRANT akses tabel ke role PostgREST (`anon`, `authenticated`, `service_role`), lalu ulangi `npm.cmd run seed`.\n",
      );
      process.exit(1);
    }
    throw brandErr;
  }
  console.log("  ✓ Seeded public.brand_config");

  // 3. Upsert 02_Home_Banners
  const { error: bannersErr } = await supabase
    .from("home_banners")
    .upsert(MOCK_HOME_BANNERS, { onConflict: "banner_id" });
  if (bannersErr) throw bannersErr;
  console.log(
    `  ✓ Seeded public.home_banners (${MOCK_HOME_BANNERS.length} rows)`,
  );

  // 4. Upsert 03_Menu_Categories
  const { error: catErr } = await supabase
    .from("menu_categories")
    .upsert(MOCK_MENU_CATEGORIES, { onConflict: "category_id" });
  if (catErr) throw catErr;
  console.log(
    `  ✓ Seeded public.menu_categories (${MOCK_MENU_CATEGORIES.length} rows)`,
  );

  // 5. Upsert 05_Tags_Master
  const { error: tagsErr } = await supabase
    .from("tags_master")
    .upsert(MOCK_TAGS_MASTER, { onConflict: "tag_id" });
  if (tagsErr) throw tagsErr;
  console.log(
    `  ✓ Seeded public.tags_master (${MOCK_TAGS_MASTER.length} rows)`,
  );

  // 6. Upsert 04_Menu_Items
  const { error: itemsErr } = await supabase.from("menu_items").upsert(
    MOCK_MENU_ITEMS.map((item) => ({
      ...item,
      tags: Array.isArray(item.tags) ? item.tags : item.tags.split(","),
    })),
    { onConflict: "item_id" },
  );
  if (itemsErr) throw itemsErr;
  console.log(`  ✓ Seeded public.menu_items (${MOCK_MENU_ITEMS.length} rows)`);

  // 7. Upsert 06_Facilities
  const { error: facErr } = await supabase
    .from("facilities")
    .upsert(MOCK_FACILITIES, { onConflict: "facility_id" });
  if (facErr) throw facErr;
  console.log(`  ✓ Seeded public.facilities (${MOCK_FACILITIES.length} rows)`);

  console.log("\nSeeding completed successfully!");
}

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
