"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  FileSpreadsheet,
  FolderSearch,
  Layers,
  Palette,
  Terminal,
} from "lucide-react";
import {
  BrandConfig,
  Facility,
  HomeBanner,
  MenuCategory,
  MenuItem,
  TagMaster,
} from "@/types/schema";
import { MOCK_BRAND_CONFIG } from "@/lib/mock-data";
import { useAuthRole } from "@/components/admin/AuthRoleProvider";
import { SyncAutomationTab } from "./SyncAutomationTab";
import { StructureBuilderTab } from "./StructureBuilderTab";
import { AssetAuditTab } from "./AssetAuditTab";
import { ThemeMapsConfigTab } from "./ThemeMapsConfigTab";

type StudioTabKey = "sync" | "structure" | "assets" | "theme";

const STUDIO_TABS: {
  key: StudioTabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "sync", label: "1. Spreadsheet Automation", icon: FileSpreadsheet },
  { key: "structure", label: "2. Structure Builder", icon: Layers },
  { key: "assets", label: "3. Asset Manager & Audit", icon: FolderSearch },
  { key: "theme", label: "4. Brand Theme & Maps", icon: Palette },
];

interface StructureApiPayload {
  ok: boolean;
  brand: BrandConfig;
  banners: HomeBanner[];
  categories: MenuCategory[];
  items: MenuItem[];
  tags: TagMaster[];
  facilities: Facility[];
}

export default function DeveloperStudioClient({
  userEmail,
}: {
  userEmail: string | null;
}) {
  const { showToast } = useAuthRole();
  const [activeTab, setActiveTab] = useState<StudioTabKey>("sync");
  const [structure, setStructure] = useState<StructureApiPayload>({
    ok: true,
    brand: MOCK_BRAND_CONFIG,
    banners: [],
    categories: [],
    items: [],
    tags: [],
    facilities: [],
  });

  const loadStructure = useCallback(async () => {
    try {
      const res = await fetch("/api/dev/structure", { cache: "no-store" });
      const json = (await res.json()) as StructureApiPayload;
      if (res.ok && json.ok) {
        setStructure(json);
      }
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    void loadStructure();
  }, [loadStructure]);

  return (
    <div className="min-h-[100dvh] w-full bg-[#141615] text-content-light">
      {/* Top Studio Header Bar */}
      <header className="sticky top-0 z-30 border-b border-content-light/10 bg-[#141615]/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-8 lg:px-10">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-brand-accent/40 bg-brand-accent/15 text-brand-accent">
              <Terminal className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h1 className="font-serif text-xl font-semibold text-content-light sm:text-2xl">
                  Developer Control Studio
                </h1>
                <span className="rounded-full border border-brand-accent/40 bg-brand-accent/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-accent">
                  role: developer
                </span>
              </div>
              <p className="break-words font-sans text-xs text-content-muted">
                {structure.brand.brand_name} • White-Label Automation &
                Structural Engine {userEmail ? `(${userEmail})` : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-content-light/20 px-4 py-1.5 font-sans text-xs font-medium text-content-light transition-colors hover:border-brand-accent hover:bg-brand-accent"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Home WYSIWYG</span>
            </Link>
            <Link
              href="/menu"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-content-light/20 px-4 py-1.5 font-sans text-xs font-medium text-content-light transition-colors hover:border-brand-accent hover:bg-brand-accent"
            >
              <span>QR Menu</span>
            </Link>
          </div>
        </div>

        {/* 4-Tab Navigation Bar */}
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-8 lg:px-10">
          <nav
            aria-label="Developer Studio Tabs"
            className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-3"
          >
            {STUDIO_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 py-2 font-sans text-xs font-semibold transition-colors ${
                    isActive
                      ? "border-brand-accent bg-brand-accent text-content-light"
                      : "border-content-light/12 bg-[#1D201F] text-content-muted hover:border-content-light/30 hover:text-content-light"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Studio Content */}
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-8 lg:px-10">
        {activeTab === "sync" && (
          <SyncAutomationTab onNotifyAction={showToast} />
        )}

        {activeTab === "structure" && (
          <StructureBuilderTab
            data={{
              banners: structure.banners,
              categories: structure.categories,
              items: structure.items,
              tags: structure.tags,
              facilities: structure.facilities,
            }}
            onReloadAction={loadStructure}
            onNotifyAction={showToast}
          />
        )}

        {activeTab === "assets" && <AssetAuditTab onNotifyAction={showToast} />}

        {activeTab === "theme" && (
          <ThemeMapsConfigTab
            brand={structure.brand}
            onReloadAction={loadStructure}
            onNotifyAction={showToast}
          />
        )}
      </main>
    </div>
  );
}
