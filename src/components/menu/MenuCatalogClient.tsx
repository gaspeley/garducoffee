"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle2, RotateCcw, Sparkles, X, XCircle } from "lucide-react";
import {
  BrandConfig,
  MenuCategory,
  MenuFilterState,
  MenuItem,
  TagMaster,
} from "@/types/schema";
import { getCategoryAnchorId } from "@/lib/mock-data";
import { MenuStickyTopBar } from "./MenuStickyTopBar";
import { MenuCategorySection } from "./MenuCategorySection";
import { MenuDetailModal } from "./MenuDetailModal";
import {
  DEFAULT_MENU_FILTER,
  FilterTagModal,
  matchesMenuFilter,
} from "./FilterTagModal";
import { EditorialFooter } from "@/components/shared/EditorialFooter";
import { InlineEditModal } from "@/components/admin/InlineEditModal";
import { MediaUploader } from "@/components/admin/MediaUploader";
import { useAuthRole } from "@/components/admin/AuthRoleProvider";

interface MenuCatalogClientProps {
  brand: BrandConfig;
  categories: MenuCategory[];
  items: MenuItem[];
  tagsMaster: TagMaster[];
}

export function MenuCatalogClient({
  brand,
  categories,
  items,
  tagsMaster,
}: MenuCatalogClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useAuthRole();

  const activeCategories = useMemo(
    () =>
      categories
        .filter((c) => c.is_active)
        .sort((a, b) => a.sort_order - b.sort_order),
    [categories],
  );

  const quickTags = useMemo(
    () =>
      tagsMaster
        .filter((t) => t.show_in_quick_bar)
        .sort((a, b) => a.sort_order - b.sort_order),
    [tagsMaster],
  );

  const [activeCategoryId, setActiveCategoryId] = useState<string>(
    activeCategories[0]?.category_id ?? "CAT-COFFEE",
  );
  const [filter, setFilter] = useState<MenuFilterState>(DEFAULT_MENU_FILTER);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);

  // Flag untuk mencegah ScrollSpy menimpa state saat animasi smooth scroll dari klik berlangsung
  const isManualScrollingRef = useRef(false);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Admin Inline Edit State for Menu Item Card
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editDiscountPrice, setEditDiscountPrice] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editAsset, setEditAsset] = useState("");
  const [editAvailable, setEditAvailable] = useState(true);
  const [editBaristaPick, setEditBaristaPick] = useState(false);
  const [isSavingItem, setIsSavingItem] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Automatically open Filter Modal if arriving from Home Page "/menu?filter=open"
  useEffect(() => {
    if (searchParams.get("filter") === "open") {
      setIsFilterModalOpen(true);
    }
  }, [searchParams]);

  // Scroll-Spy IntersectionObserver to highlight active category pill while scrolling
  useEffect(() => {
    const elements = activeCategories
      .map((cat) =>
        document.getElementById(getCategoryAnchorId(cat.category_id)),
      )
      .filter(Boolean) as HTMLElement[];

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (isManualScrollingRef.current) return;

        const visibleEntry = entries.find((entry) => entry.isIntersecting);
        if (visibleEntry) {
          const categoryId =
            visibleEntry.target.getAttribute("data-category-id") ||
            activeCategories.find(
              (cat) =>
                getCategoryAnchorId(cat.category_id) === visibleEntry.target.id,
            )?.category_id;
          if (categoryId) {
            setActiveCategoryId(categoryId);
          }
        }
      },
      {
        rootMargin: "-72px 0px -65% 0px",
        threshold: 0,
      },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [activeCategories]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filter.categoryId !== "ALL") count += 1;
    if (filter.priceRange !== "all") count += 1;
    if (filter.onlyPromo) count += 1;
    if (filter.onlyBaristaPick) count += 1;
    count += filter.selectedTags.length;
    return count;
  }, [filter]);

  const filteredItems = useMemo(
    () =>
      items
        .filter((item) => matchesMenuFilter(item, filter))
        .sort((a, b) => a.sort_order - b.sort_order),
    [items, filter],
  );

  const handleSelectCategoryPill = (categoryId: string, anchorId: string) => {
    if (filter.categoryId !== "ALL" && filter.categoryId !== categoryId) {
      setFilter((prev) => ({ ...prev, categoryId: "ALL" }));
    }
    setActiveCategoryId(categoryId);

    isManualScrollingRef.current = true;
    if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);

    const target = document.getElementById(anchorId);
    if (target) {
      const headerOffset = 72; // Tinggi header (64px) + ruang napas (8px)
      const elementPosition = target.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.scrollY - headerOffset;

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth",
      });
    }

    scrollTimeoutRef.current = setTimeout(() => {
      isManualScrollingRef.current = false;
    }, 700);
  };

  const handleToggleQuickTag = (tagLabel: string) => {
    setFilter((prev) => {
      const exists = prev.selectedTags.includes(tagLabel);
      return {
        ...prev,
        selectedTags: exists
          ? prev.selectedTags.filter((t) => t !== tagLabel)
          : [...prev.selectedTags, tagLabel],
      };
    });
  };

  const handleOpenEditItem = (item: MenuItem) => {
    setEditingItem(item);
    setEditName(item.menu_name);
    setEditPrice(String(item.price));
    setEditDiscountPrice(
      item.discount_price !== null && item.discount_price !== undefined
        ? String(item.discount_price)
        : "",
    );
    setEditDesc(item.description ?? "");
    setEditAsset(item.asset_filename);
    setEditAvailable(item.is_available);
    setEditBaristaPick(item.is_barista_pick);
    setEditError(null);
  };

  const handleSaveEditItem = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingItem) return;

    const numericPrice = Number(editPrice);
    const numericDiscount =
      editDiscountPrice.trim() === "" ? null : Number(editDiscountPrice);

    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setEditError("Harga normal wajib berupa angka lebih dari 0.");
      return;
    }

    if (
      numericDiscount !== null &&
      (!Number.isFinite(numericDiscount) ||
        numericDiscount <= 0 ||
        numericDiscount >= numericPrice)
    ) {
      setEditError(
        "Harga diskon harus lebih kecil dari harga normal (atau kosongkan jika tanpa promo).",
      );
      return;
    }

    setIsSavingItem(true);
    setEditError(null);

    try {
      const res = await fetch("/api/admin/content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "menu_items",
          id: editingItem.item_id,
          payload: {
            menu_name: editName,
            price: numericPrice,
            discount_price: numericDiscount,
            description: editDesc,
            asset_filename: editAsset,
            is_available: editAvailable,
            is_barista_pick: editBaristaPick,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Gagal menyimpan perubahan menu.");
      }

      setEditingItem(null);
      showToast(`"${editName}" berhasil diperbarui.`);
      router.refresh();
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Gagal menyimpan menu.",
      );
    } finally {
      setIsSavingItem(false);
    }
  };

  const selectedItemCategoryName = useMemo(() => {
    if (!selectedItem) return undefined;
    return activeCategories.find(
      (c) => c.category_id === selectedItem.category_id,
    )?.category_name;
  }, [selectedItem, activeCategories]);

  return (
    <div className="min-h-screen w-full bg-brand-primary text-content-light">
      {/* 1. Sticky Top Bar (~56-64px) */}
      <MenuStickyTopBar
        categories={activeCategories}
        quickTags={quickTags}
        activeCategoryId={activeCategoryId}
        selectedTags={filter.selectedTags}
        activeFilterCount={activeFilterCount}
        onSelectCategoryPill={handleSelectCategoryPill}
        onToggleQuickTag={handleToggleQuickTag}
        onOpenFilterModal={() => setIsFilterModalOpen(true)}
      />

      {/* Active Filter Chips Summary Bar */}
      {activeFilterCount > 0 && (
        <div className="border-b border-content-light/10 bg-brand-primary/80">
          <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6 lg:px-10">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="mr-1 text-content-muted">
                Showing {filteredItems.length} menu:
              </span>

              {filter.categoryId !== "ALL" && (
                <button
                  type="button"
                  onClick={() =>
                    setFilter((prev) => ({ ...prev, categoryId: "ALL" }))
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-content-light/12 px-2.5 py-0.5 text-[11px] text-content-light hover:bg-content-light/20"
                >
                  <span>
                    {
                      activeCategories.find(
                        (c) => c.category_id === filter.categoryId,
                      )?.category_name
                    }
                  </span>
                  <X className="h-3 w-3" />
                </button>
              )}

              {filter.onlyBaristaPick && (
                <button
                  type="button"
                  onClick={() =>
                    setFilter((prev) => ({ ...prev, onlyBaristaPick: false }))
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-brand-accent/25 px-2.5 py-0.5 text-[11px] text-content-light"
                >
                  <span>Barista Picks</span>
                  <X className="h-3 w-3" />
                </button>
              )}

              {filter.onlyPromo && (
                <button
                  type="button"
                  onClick={() =>
                    setFilter((prev) => ({ ...prev, onlyPromo: false }))
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-brand-accent/25 px-2.5 py-0.5 text-[11px] text-content-light"
                >
                  <span>Promo</span>
                  <X className="h-3 w-3" />
                </button>
              )}

              {filter.priceRange !== "all" && (
                <button
                  type="button"
                  onClick={() =>
                    setFilter((prev) => ({ ...prev, priceRange: "all" }))
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-content-light/12 px-2.5 py-0.5 text-[11px] text-content-light"
                >
                  <span>
                    {filter.priceRange === "under_25k"
                      ? "< Rp 25rb"
                      : filter.priceRange === "25k_to_35k"
                        ? "Rp 25rb–35rb"
                        : "> Rp 35rb"}
                  </span>
                  <X className="h-3 w-3" />
                </button>
              )}

              {filter.selectedTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleToggleQuickTag(tag)}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-accent/25 px-2.5 py-0.5 text-[11px] text-content-light"
                >
                  <span>{tag}</span>
                  <X className="h-3 w-3" />
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setFilter(DEFAULT_MENU_FILTER)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-accent hover:underline"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Clear All</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. Menu Sections per Category (1:2 Split Rail | Desktop 2-Col Editorial Grid) */}
      <main className="divide-y divide-content-light/[0.08] pb-10">
        {filteredItems.length > 0 ? (
          activeCategories.map((category) => {
            const categoryItems = filteredItems.filter(
              (item) => item.category_id === category.category_id,
            );
            return (
              <MenuCategorySection
                key={category.category_id}
                category={category}
                items={categoryItems}
                onSelectItem={setSelectedItem}
                onEditItem={handleOpenEditItem}
                firstItemId={filteredItems[0]?.item_id}
              />
            );
          })
        ) : (
          <div className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center">
            <p className="font-serif text-2xl text-content-light">
              Belum ada menu yang cocok
            </p>
            <p className="mt-2 font-sans text-xs leading-relaxed text-content-muted sm:text-sm">
              Coba kurangi beberapa kombinasi tag atau rentang harga untuk
              melihat pilihan racikan lainnya.
            </p>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setFilter(DEFAULT_MENU_FILTER)}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-accent px-5 py-2.5 font-sans text-xs font-semibold text-content-light"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Semua Filter</span>
            </motion.button>
          </div>
        )}
      </main>

      {/* 3. Editorial Footer */}
      <EditorialFooter brand={brand} />

      {/* 4. Customer Menu Item Full Detail Bottom Sheet / Modal */}
      <MenuDetailModal
        item={selectedItem}
        categoryName={selectedItemCategoryName}
        onClose={() => setSelectedItem(null)}
      />

      {/* 5. Customer Filter by Tag Bottom Sheet / Modal */}
      <FilterTagModal
        isOpen={isFilterModalOpen}
        categories={activeCategories}
        tagsMaster={tagsMaster}
        allItems={items}
        currentFilter={filter}
        onApply={setFilter}
        onClose={() => setIsFilterModalOpen(false)}
      />

      {/* 6. Admin WYSIWYG Inline Edit Modal for Menu Card */}
      <InlineEditModal
        isOpen={Boolean(editingItem)}
        title="Edit Kartu Menu"
        subtitle="Perbarui foto produk cutout, harga, ketersediaan harian, dan status Barista Pick"
        isSaving={isSavingItem}
        errorMessage={editError}
        onClose={() => setEditingItem(null)}
        onSubmit={handleSaveEditItem}
      >
        {editingItem && (
          <MediaUploader
            label="Foto Produk Cutout / Transparan"
            currentAssetFilename={editAsset}
            folder="menu"
            slugHint={editName || editingItem.item_id}
            isCutout
            onUploaded={(res) => setEditAsset(res.asset_filename)}
          />
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="edit-menu-name"
            className="block font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted"
          >
            Nama Menu
          </label>
          <input
            id="edit-menu-name"
            type="text"
            required
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            className="w-full rounded-xl border border-content-light/15 bg-black/25 px-3.5 py-2.5 font-sans text-sm text-content-light focus:border-brand-accent focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="edit-menu-price"
              className="block font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted"
            >
              Harga Normal (Rp)
            </label>
            <input
              id="edit-menu-price"
              type="number"
              min={0}
              step={500}
              required
              value={editPrice}
              onChange={(e) => setEditPrice(e.target.value)}
              className="w-full rounded-xl border border-content-light/15 bg-black/25 px-3.5 py-2.5 font-sans text-sm text-content-light focus:border-brand-accent focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="edit-menu-discount"
              className="block font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted"
            >
              Harga Diskon (Opsional)
            </label>
            <input
              id="edit-menu-discount"
              type="number"
              min={0}
              step={500}
              value={editDiscountPrice}
              onChange={(e) => setEditDiscountPrice(e.target.value)}
              placeholder="Kosongkan jika normal"
              className="w-full rounded-xl border border-content-light/15 bg-black/25 px-3.5 py-2.5 font-sans text-sm text-content-light placeholder:text-content-muted/50 focus:border-brand-accent focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="edit-menu-desc"
            className="block font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted"
          >
            Deskripsi Singkat (2–3 Baris)
          </label>
          <textarea
            id="edit-menu-desc"
            rows={3}
            value={editDesc}
            onChange={(e) => setEditDesc(e.target.value)}
            className="w-full rounded-xl border border-content-light/15 bg-black/25 px-3.5 py-2.5 font-sans text-sm leading-relaxed text-content-light focus:border-brand-accent focus:outline-none"
          />
        </div>

        {/* Interactive Toggles: Tersedia / Sold Out & Barista Pick */}
        <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setEditAvailable((prev) => !prev)}
            className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left font-sans text-xs font-medium transition-colors ${
              editAvailable
                ? "border-emerald-400/35 bg-emerald-500/12 text-content-light"
                : "border-content-light/20 bg-black/25 text-content-muted"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {editAvailable ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <XCircle className="h-4 w-4 text-content-muted" />
              )}
              <span>
                {editAvailable ? "Tersedia Hari Ini" : "Sold Out (Habis)"}
              </span>
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                editAvailable
                  ? "bg-emerald-400/20 text-emerald-300"
                  : "bg-content-light/10 text-content-muted"
              }`}
            >
              {editAvailable ? "ON" : "OFF"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setEditBaristaPick((prev) => !prev)}
            className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left font-sans text-xs font-medium transition-colors ${
              editBaristaPick
                ? "border-brand-accent/45 bg-brand-accent/18 text-content-light"
                : "border-content-light/20 bg-black/25 text-content-muted"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Sparkles
                className={`h-4 w-4 ${
                  editBaristaPick ? "text-brand-accent" : "text-content-muted"
                }`}
              />
              <span>Barista Pick</span>
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                editBaristaPick
                  ? "bg-brand-accent text-content-light"
                  : "bg-content-light/10 text-content-muted"
              }`}
            >
              {editBaristaPick ? "ON" : "OFF"}
            </span>
          </button>
        </div>
      </InlineEditModal>
    </div>
  );
}
