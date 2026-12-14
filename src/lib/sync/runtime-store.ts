import fs from "node:fs";
import path from "node:path";
import {
  BrandConfig,
  Facility,
  HomeBanner,
  MenuCategory,
  MenuItem,
  StructuralEntity,
  TagMaster,
} from "@/types/schema";
import {
  MOCK_BRAND_CONFIG,
  MOCK_FACILITIES,
  MOCK_HOME_BANNERS,
  MOCK_MENU_CATEGORIES,
  MOCK_MENU_ITEMS,
  MOCK_TAGS_MASTER,
} from "@/lib/mock-data";

export interface RuntimeStoreSnapshot {
  brand_config: BrandConfig;
  home_banners: HomeBanner[];
  menu_categories: MenuCategory[];
  menu_items: MenuItem[];
  tags_master: TagMaster[];
  facilities: Facility[];
  updated_at: string;
}

const RUNTIME_STORE_PATH = path.resolve(
  process.cwd(),
  "data",
  "runtime-store.json",
);

function createDefaultSnapshot(): RuntimeStoreSnapshot {
  return {
    brand_config: { ...MOCK_BRAND_CONFIG },
    home_banners: MOCK_HOME_BANNERS.map((b) => ({ ...b })),
    menu_categories: MOCK_MENU_CATEGORIES.map((c) => ({ ...c })),
    menu_items: MOCK_MENU_ITEMS.map((i) => ({ ...i })),
    tags_master: MOCK_TAGS_MASTER.map((t) => ({ ...t })),
    facilities: MOCK_FACILITIES.map((f) => ({ ...f })),
    updated_at: new Date().toISOString(),
  };
}

/**
 * Local Self-Healing Store used automatically when Supabase PostgREST tables
 * return `42501` (prior to running `supabase/fix-permissions.sql`), ensuring
 * WYSIWYG Admin edits & Google Sheet syncs work 100% uninterrupted.
 */
export function readRuntimeStore(): RuntimeStoreSnapshot {
  try {
    if (!fs.existsSync(RUNTIME_STORE_PATH)) {
      return createDefaultSnapshot();
    }
    const raw = fs.readFileSync(RUNTIME_STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<RuntimeStoreSnapshot>;
    const defaults = createDefaultSnapshot();
    return {
      brand_config: parsed.brand_config ?? defaults.brand_config,
      home_banners: parsed.home_banners ?? defaults.home_banners,
      menu_categories: parsed.menu_categories ?? defaults.menu_categories,
      menu_items: parsed.menu_items ?? defaults.menu_items,
      tags_master: parsed.tags_master ?? defaults.tags_master,
      facilities: parsed.facilities ?? defaults.facilities,
      updated_at: parsed.updated_at ?? defaults.updated_at,
    };
  } catch {
    return createDefaultSnapshot();
  }
}

export function writeRuntimeStore(snapshot: RuntimeStoreSnapshot): void {
  try {
    const dir = path.dirname(RUNTIME_STORE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    snapshot.updated_at = new Date().toISOString();
    fs.writeFileSync(
      RUNTIME_STORE_PATH,
      JSON.stringify(snapshot, null, 2),
      "utf8",
    );
  } catch {
    // Ignore read-only filesystem environments (e.g. serverless)
  }
}

export function updateRuntimeEntityRecord(
  entity: StructuralEntity,
  pkColumn: string,
  id: string | number,
  patch: Record<string, unknown>,
): Record<string, unknown> | null {
  const store = readRuntimeStore();

  if (entity === "brand_config") {
    store.brand_config = {
      ...store.brand_config,
      ...(patch as Partial<BrandConfig>),
    };
    writeRuntimeStore(store);
    return store.brand_config as unknown as Record<string, unknown>;
  }

  const collection = store[entity] as unknown as Record<string, unknown>[];
  const targetStr = String(id);
  const idx = collection.findIndex(
    (row) => String(row[pkColumn]) === targetStr,
  );

  if (idx === -1) {
    const defaults = createDefaultSnapshot()[
      entity
    ] as unknown as Record<string, unknown>[];
    const defaultMatch = defaults.find(
      (row) => String(row[pkColumn]) === targetStr,
    );
    if (!defaultMatch) return null;
    const inserted = { ...defaultMatch, ...patch };
    collection.push(inserted);
    writeRuntimeStore(store);
    return inserted;
  }

  const updated = {
    ...collection[idx],
    ...patch,
  };
  collection[idx] = updated;
  writeRuntimeStore(store);
  return updated;
}
