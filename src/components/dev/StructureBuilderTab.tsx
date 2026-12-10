"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import {
  BannerMediaType,
  BannerSectionSlot,
  Facility,
  HomeBanner,
  MenuCategory,
  MenuItem,
  StructuralEntity,
  TagGroup,
  TagMaster,
} from "@/types/schema";
import { formatRupiah, parseMenuTags } from "@/lib/mock-data";

export interface StructureSnapshot {
  banners: HomeBanner[];
  categories: MenuCategory[];
  items: MenuItem[];
  tags: TagMaster[];
  facilities: Facility[];
}

type BuilderSection =
  | "home_banners"
  | "menu_categories"
  | "menu_items"
  | "tags_master"
  | "facilities";

const SECTION_TABS: { key: BuilderSection; label: string }[] = [
  { key: "home_banners", label: "Banners (Hero/Promo/Event)" },
  { key: "menu_categories", label: "Categories" },
  { key: "menu_items", label: "Menu Items" },
  { key: "tags_master", label: "Master Tags" },
  { key: "facilities", label: "Facilities" },
];

export function StructureBuilderTab({
  data,
  onReloadAction: onReload,
  onNotifyAction: onNotify,
}: {
  data: StructureSnapshot;
  onReloadAction: () => Promise<void>;
  onNotifyAction: (msg: string, variant?: "success" | "error") => void;
}) {
  const [section, setSection] = useState<BuilderSection>("home_banners");
  const [filterCategoryId, setFilterCategoryId] = useState<string>("ALL");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Add-New Form States
  // 1. Banner
  const [bannerSlot, setBannerSlot] = useState<BannerSectionSlot>("promo");
  const [bannerMediaType, setBannerMediaType] =
    useState<BannerMediaType>("image");
  const [bannerAsset, setBannerAsset] = useState("");
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSubtitle, setBannerSubtitle] = useState("");
  const [bannerCta, setBannerCta] = useState("");

  // 2. Category
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [catCover, setCatCover] = useState("");

  // 3. Menu Item
  const [itemCatId, setItemCatId] = useState(
    data.categories[0]?.category_id ?? "CAT-COFFEE",
  );
  const [itemName, setItemName] = useState("");
  const [itemPrice, setItemPrice] = useState("28000");
  const [itemDiscount, setItemDiscount] = useState("");
  const [itemDesc, setItemDesc] = useState("");
  const [itemTags, setItemTags] = useState("Iced, Best-Seller");
  const [itemAsset, setItemAsset] = useState("");
  const [itemBaristaPick, setItemBaristaPick] = useState(false);

  // 4. Tag Master
  const [tagLabel, setTagLabel] = useState("");
  const [tagGroup, setTagGroup] = useState<TagGroup>("flavor");
  const [tagQuickBar, setTagQuickBar] = useState(false);

  // 5. Facility
  const [facName, setFacName] = useState("");
  const [facDesc, setFacDesc] = useState("");
  const [facAsset, setFacAsset] = useState("");

  const visibleMenuItems = useMemo(() => {
    const sorted = [...data.items].sort((a, b) => a.sort_order - b.sort_order);
    if (filterCategoryId === "ALL") return sorted;
    return sorted.filter((i) => i.category_id === filterCategoryId);
  }, [data.items, filterCategoryId]);

  const mutateStructure = async (
    method: "POST" | "PATCH" | "DELETE",
    body: Record<string, unknown>,
    successMsg: string,
  ) => {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/dev/structure", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Operasi struktur gagal.");
      }
      onNotify(successMsg);
      await onReload();
      return true;
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal mengubah struktur.",
        "error",
      );
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReorder = async <T extends Record<string, unknown>>(
    entity: StructuralEntity,
    pkKey: string,
    list: T[],
    index: number,
    direction: -1 | 1,
  ) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= list.length) return;

    const current = list[index];
    const swapWith = list[targetIdx];
    const orderA = Number(current.sort_order ?? index + 1);
    const orderB = Number(swapWith.sort_order ?? targetIdx + 1);
    const nextOrderCurrent = orderA === orderB ? targetIdx + 1 : orderB;
    const nextOrderSwap = orderA === orderB ? index + 1 : orderA;

    setIsSubmitting(true);
    try {
      await Promise.all([
        fetch("/api/dev/structure", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            entity,
            id: current[pkKey],
            payload: { sort_order: nextOrderCurrent },
          }),
        }),
        fetch("/api/dev/structure", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            entity,
            id: swapWith[pkKey],
            payload: { sort_order: nextOrderSwap },
          }),
        }),
      ]);
      onNotify("Urutan berhasil diperbarui.");
      await onReload();
    } catch {
      onNotify("Gagal mengubah urutan.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (section === "home_banners") {
      const ok = await mutateStructure(
        "POST",
        {
          entity: "home_banners",
          payload: {
            section_slot: bannerSlot,
            media_type: bannerMediaType,
            asset_filename: bannerAsset || "banner_promo_morning-pair.webp",
            title: bannerTitle,
            subtitle: bannerSubtitle,
            cta_link: bannerCta,
            sort_order: data.banners.length + 1,
          },
        },
        "Slot banner baru ditambahkan.",
      );
      if (ok) {
        setBannerTitle("");
        setBannerSubtitle("");
        setBannerAsset("");
        setBannerCta("");
      }
      return;
    }

    if (section === "menu_categories") {
      const ok = await mutateStructure(
        "POST",
        {
          entity: "menu_categories",
          payload: {
            category_name: catName,
            slug: catSlug,
            home_cover_asset: catCover || "cat_cover_coffee.webp",
            sort_order: data.categories.length + 1,
          },
        },
        `Kategori "${catName}" berhasil ditambahkan.`,
      );
      if (ok) {
        setCatName("");
        setCatSlug("");
        setCatCover("");
      }
      return;
    }

    if (section === "menu_items") {
      const ok = await mutateStructure(
        "POST",
        {
          entity: "menu_items",
          payload: {
            category_id: itemCatId || data.categories[0]?.category_id,
            menu_name: itemName,
            price: Number(itemPrice),
            discount_price: itemDiscount ? Number(itemDiscount) : null,
            description: itemDesc,
            tags: itemTags,
            asset_filename: itemAsset || "menu_coffee_iced-americano.webp",
            is_barista_pick: itemBaristaPick,
            is_available: true,
            sort_order: data.items.length + 1,
          },
        },
        `Menu "${itemName}" berhasil ditambahkan.`,
      );
      if (ok) {
        setItemName("");
        setItemDiscount("");
        setItemDesc("");
        setItemAsset("");
      }
      return;
    }

    if (section === "tags_master") {
      const ok = await mutateStructure(
        "POST",
        {
          entity: "tags_master",
          payload: {
            tag_label: tagLabel,
            tag_group: tagGroup,
            show_in_quick_bar: tagQuickBar,
            sort_order: data.tags.length + 1,
          },
        },
        `Tag "${tagLabel}" berhasil ditambahkan.`,
      );
      if (ok) {
        setTagLabel("");
        setTagQuickBar(false);
      }
      return;
    }

    if (section === "facilities") {
      const ok = await mutateStructure(
        "POST",
        {
          entity: "facilities",
          payload: {
            facility_name: facName,
            short_desc: facDesc,
            asset_filename: facAsset || "fac_outdoor-seating.webp",
            sort_order: data.facilities.length + 1,
          },
        },
        `Fasilitas "${facName}" berhasil ditambahkan.`,
      );
      if (ok) {
        setFacName("");
        setFacDesc("");
        setFacAsset("");
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-Navigation Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {SECTION_TABS.map((tab) => {
          const active = section === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSection(tab.key)}
              className={`min-h-11 rounded-full border px-4 py-1.5 font-sans text-xs font-medium transition-colors ${
                active
                  ? "border-brand-accent bg-brand-accent text-content-light"
                  : "border-content-light/20 bg-[#1B1D1C] text-content-light/80 hover:border-content-light/45"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Create New Structural Slot Form */}
      <form
        onSubmit={handleAddSubmit}
        className="rounded-2xl border border-content-light/10 bg-[#1B1D1C] p-4 space-y-4 sm:p-5"
      >
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
          <h3 className="min-w-0 font-serif text-lg font-semibold text-content-light">
            Tambah Slot Baru —{" "}
            {SECTION_TABS.find((t) => t.key === section)?.label}
          </h3>
          <span className="font-sans text-[11px] text-content-muted sm:text-right">
            Otomatis tercatat ke antrean Google Sheets
          </span>
        </div>

        {section === "home_banners" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                Section Slot
              </label>
              <select
                value={bannerSlot}
                onChange={(e) =>
                  setBannerSlot(e.target.value as BannerSectionSlot)
                }
                className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
              >
                <option value="hero">hero</option>
                <option value="promo">promo (Carousel Atas)</option>
                <option value="event">event (Carousel Bawah)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                Media Type
              </label>
              <select
                value={bannerMediaType}
                onChange={(e) =>
                  setBannerMediaType(e.target.value as BannerMediaType)
                }
                className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
              >
                <option value="image">image (.webp / .png / .jpg)</option>
                <option value="video">video (.mp4 autoplay loop)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                Asset Filename
              </label>
              <input
                type="text"
                value={bannerAsset}
                onChange={(e) => setBannerAsset(e.target.value)}
                placeholder="banner_promo_ramadan.webp"
                className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                Title
              </label>
              <input
                type="text"
                value={bannerTitle}
                onChange={(e) => setBannerTitle(e.target.value)}
                placeholder="Judul kampanye / event"
                className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                Subtitle
              </label>
              <input
                type="text"
                value={bannerSubtitle}
                onChange={(e) => setBannerSubtitle(e.target.value)}
                placeholder="Keterangan singkat"
                className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                CTA Link
              </label>
              <input
                type="text"
                value={bannerCta}
                onChange={(e) => setBannerCta(e.target.value)}
                placeholder="/menu#cat-coffee"
                className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
              />
            </div>
          </div>
        )}

        {section === "menu_categories" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                Category Name *
              </label>
              <input
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Manual Brew"
                className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                Slug (opsional)
              </label>
              <input
                type="text"
                value={catSlug}
                onChange={(e) => setCatSlug(e.target.value)}
                placeholder="manual-brew"
                className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                Home Cover Asset
              </label>
              <input
                type="text"
                value={catCover}
                onChange={(e) => setCatCover(e.target.value)}
                placeholder="cat_cover_manual-brew.webp"
                className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
              />
            </div>
          </div>
        )}

        {section === "menu_items" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                Category *
              </label>
              <select
                value={itemCatId}
                onChange={(e) => setItemCatId(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
              >
                {data.categories.map((c) => (
                  <option key={c.category_id} value={c.category_id}>
                    {c.category_name} ({c.category_id})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                Menu Name *
              </label>
              <input
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="Malabar V60 Cold Filter"
                className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                  Price (Rp) *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={itemPrice}
                  onChange={(e) => setItemPrice(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                  Discount (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  value={itemDiscount}
                  onChange={(e) => setItemDiscount(e.target.value)}
                  placeholder="-"
                  className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                Cutout Asset Filename
              </label>
              <input
                type="text"
                value={itemAsset}
                onChange={(e) => setItemAsset(e.target.value)}
                placeholder="menu_coffee_malabar-v60.webp"
                className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                Tags (Pisahkan Koma)
              </label>
              <input
                type="text"
                value={itemTags}
                onChange={(e) => setItemTags(e.target.value)}
                placeholder="Iced, Strong, No-Milk"
                className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
              />
            </div>

            <div className="flex items-end">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light">
                <input
                  type="checkbox"
                  checked={itemBaristaPick}
                  onChange={(e) => setItemBaristaPick(e.target.checked)}
                  className="accent-brand-accent"
                />
                <span>Tandai sebagai Barista Pick</span>
              </label>
            </div>

            <div className="sm:col-span-3">
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                Deskripsi Singkat
              </label>
              <input
                type="text"
                value={itemDesc}
                onChange={(e) => setItemDesc(e.target.value)}
                placeholder="Deskripsi karakter rasa & komposisi singkat..."
                className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
              />
            </div>
          </div>
        )}

        {section === "tags_master" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                Tag Label *
              </label>
              <input
                type="text"
                required
                value={tagLabel}
                onChange={(e) => setTagLabel(e.target.value)}
                placeholder="Fruity"
                className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                Tag Group
              </label>
              <select
                value={tagGroup}
                onChange={(e) => setTagGroup(e.target.value as TagGroup)}
                className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
              >
                <option value="flavor">flavor</option>
                <option value="temperature">temperature</option>
                <option value="dietary">dietary</option>
                <option value="promo">promo</option>
              </select>
            </div>
            <div className="flex items-end">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light">
                <input
                  type="checkbox"
                  checked={tagQuickBar}
                  onChange={(e) => setTagQuickBar(e.target.checked)}
                  className="accent-brand-accent"
                />
                <span>Tampilkan di Sticky Quick Bar `/menu`</span>
              </label>
            </div>
          </div>
        )}

        {section === "facilities" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                Facility Name *
              </label>
              <input
                type="text"
                required
                value={facName}
                onChange={(e) => setFacName(e.target.value)}
                placeholder="Vinyl Listening Corner"
                className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                Asset Filename
              </label>
              <input
                type="text"
                value={facAsset}
                onChange={(e) => setFacAsset(e.target.value)}
                placeholder="fac_vinyl-corner.webp"
                className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                Deskripsi Singkat
              </label>
              <input
                type="text"
                value={facDesc}
                onChange={(e) => setFacDesc(e.target.value)}
                placeholder="Keterangan singkat fasilitas"
                className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
              />
            </div>
          </div>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-brand-accent px-5 py-2 font-sans text-xs font-semibold text-content-light hover:opacity-95 disabled:opacity-50"
          >
            {isSubmitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            <span>Tambah ke Database & Sheet</span>
          </button>
        </div>
      </form>

      {/* Existing Records List with Reorder, Active Toggle & Delete */}
      <div className="rounded-2xl border border-content-light/10 bg-[#1B1D1C] p-4 sm:p-5">
        {section === "menu_items" && (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="text-xs text-content-muted">Filter Kategori:</span>
            <button
              type="button"
              onClick={() => setFilterCategoryId("ALL")}
              className={`min-h-11 rounded-full px-3 py-1 text-xs ${
                filterCategoryId === "ALL"
                  ? "bg-content-light text-brand-primary font-semibold"
                  : "bg-black/30 text-content-muted"
              }`}
            >
              Semua ({data.items.length})
            </button>
            {data.categories.map((c) => (
              <button
                key={c.category_id}
                type="button"
                onClick={() => setFilterCategoryId(c.category_id)}
                className={`min-h-11 rounded-full px-3 py-1 text-xs ${
                  filterCategoryId === c.category_id
                    ? "bg-content-light text-brand-primary font-semibold"
                    : "bg-black/30 text-content-muted"
                }`}
              >
                {c.category_name}
              </button>
            ))}
          </div>
        )}

        <div className="divide-y divide-content-light/[0.07]">
          {section === "home_banners" &&
            data.banners.map((b, idx) => (
              <div
                key={b.banner_id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-accent/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-brand-accent">
                    {b.media_type === "video" ? (
                      <Film className="h-3 w-3" />
                    ) : (
                      <ImageIcon className="h-3 w-3" />
                    )}
                    {b.section_slot}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-sans text-xs font-semibold text-content-light">
                      {b.title || b.banner_id}{" "}
                      <span className="font-mono text-[10px] text-content-muted">
                        ({b.banner_id})
                      </span>
                    </p>
                    <p className="truncate font-mono text-[11px] text-content-muted">
                      {b.asset_filename} • order #{b.sort_order}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isSubmitting || idx === 0}
                    onClick={() =>
                      void handleReorder(
                        "home_banners",
                        "banner_id",
                        data.banners as unknown as Record<string, unknown>[],
                        idx,
                        -1,
                      )
                    }
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-content-light/15 p-1.5 text-content-muted hover:text-content-light disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting || idx === data.banners.length - 1}
                    onClick={() =>
                      void handleReorder(
                        "home_banners",
                        "banner_id",
                        data.banners as unknown as Record<string, unknown>[],
                        idx,
                        1,
                      )
                    }
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-content-light/15 p-1.5 text-content-muted hover:text-content-light disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() =>
                      void mutateStructure(
                        "PATCH",
                        {
                          entity: "home_banners",
                          id: b.banner_id,
                          payload: { is_active: !b.is_active },
                        },
                        `Status banner ${b.banner_id} diubah.`,
                      )
                    }
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] ${
                      b.is_active
                        ? "border-emerald-400/30 text-emerald-300"
                        : "border-content-light/15 text-content-muted"
                    }`}
                  >
                    {b.is_active ? (
                      <Eye className="h-3 w-3" />
                    ) : (
                      <EyeOff className="h-3 w-3" />
                    )}
                    {b.is_active ? "Active" : "Hidden"}
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() =>
                      void mutateStructure(
                        "DELETE",
                        { entity: "home_banners", id: b.banner_id },
                        `Banner ${b.banner_id} dihapus.`,
                      )
                    }
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-content-light/15 p-1.5 text-content-muted hover:border-brand-accent hover:text-brand-accent"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}

          {section === "menu_categories" &&
            data.categories.map((c, idx) => (
              <div
                key={c.category_id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="font-sans text-xs font-semibold text-content-light">
                    {c.category_name}{" "}
                    <span className="font-mono text-[10px] text-content-muted">
                      ({c.category_id} • /{c.slug})
                    </span>
                  </p>
                  <p className="font-mono text-[11px] text-content-muted">
                    {c.home_cover_asset} • order #{c.sort_order}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isSubmitting || idx === 0}
                    onClick={() =>
                      void handleReorder(
                        "menu_categories",
                        "category_id",
                        data.categories as unknown as Record<string, unknown>[],
                        idx,
                        -1,
                      )
                    }
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-content-light/15 p-1.5 text-content-muted hover:text-content-light disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={
                      isSubmitting || idx === data.categories.length - 1
                    }
                    onClick={() =>
                      void handleReorder(
                        "menu_categories",
                        "category_id",
                        data.categories as unknown as Record<string, unknown>[],
                        idx,
                        1,
                      )
                    }
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-content-light/15 p-1.5 text-content-muted hover:text-content-light disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() =>
                      void mutateStructure(
                        "PATCH",
                        {
                          entity: "menu_categories",
                          id: c.category_id,
                          payload: { is_active: !c.is_active },
                        },
                        `Status kategori ${c.category_name} diubah.`,
                      )
                    }
                    className={`rounded-lg border px-2.5 py-1 text-[11px] ${
                      c.is_active
                        ? "border-emerald-400/30 text-emerald-300"
                        : "border-content-light/15 text-content-muted"
                    }`}
                  >
                    {c.is_active ? "Active" : "Hidden"}
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() =>
                      void mutateStructure(
                        "DELETE",
                        { entity: "menu_categories", id: c.category_id },
                        `Kategori ${c.category_name} dihapus.`,
                      )
                    }
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-content-light/15 p-1.5 text-content-muted hover:border-brand-accent hover:text-brand-accent"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}

          {section === "menu_items" &&
            visibleMenuItems.map((item, idx) => (
              <div
                key={item.item_id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="font-sans text-xs font-semibold text-content-light">
                    {item.menu_name}{" "}
                    <span className="font-mono text-[10px] text-content-muted">
                      ({item.item_id} • {item.category_id})
                    </span>
                  </p>
                  <p className="font-sans text-[11px] text-content-muted">
                    {formatRupiah(item.price)}
                    {item.discount_price
                      ? ` → Promo ${formatRupiah(item.discount_price)}`
                      : ""}{" "}
                    • {item.asset_filename} • [
                    {parseMenuTags(item.tags).join(", ")}]
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isSubmitting || idx === 0}
                    onClick={() =>
                      void handleReorder(
                        "menu_items",
                        "item_id",
                        visibleMenuItems as unknown as Record<
                          string,
                          unknown
                        >[],
                        idx,
                        -1,
                      )
                    }
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-content-light/15 p-1.5 text-content-muted hover:text-content-light disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={
                      isSubmitting || idx === visibleMenuItems.length - 1
                    }
                    onClick={() =>
                      void handleReorder(
                        "menu_items",
                        "item_id",
                        visibleMenuItems as unknown as Record<
                          string,
                          unknown
                        >[],
                        idx,
                        1,
                      )
                    }
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-content-light/15 p-1.5 text-content-muted hover:text-content-light disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() =>
                      void mutateStructure(
                        "DELETE",
                        { entity: "menu_items", id: item.item_id },
                        `Menu "${item.menu_name}" dihapus.`,
                      )
                    }
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-content-light/15 p-1.5 text-content-muted hover:border-brand-accent hover:text-brand-accent"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}

          {section === "tags_master" &&
            data.tags.map((t, idx) => (
              <div
                key={t.tag_id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="font-sans text-xs font-semibold text-content-light">
                    {t.tag_label}{" "}
                    <span className="font-mono text-[10px] text-content-muted">
                      ({t.tag_id} • {t.tag_group})
                    </span>
                  </p>
                  <p className="font-sans text-[11px] text-content-muted">
                    Quick Bar: {t.show_in_quick_bar ? "Ya" : "Tidak"} • order #
                    {t.sort_order}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isSubmitting || idx === 0}
                    onClick={() =>
                      void handleReorder(
                        "tags_master",
                        "tag_id",
                        data.tags as unknown as Record<string, unknown>[],
                        idx,
                        -1,
                      )
                    }
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-content-light/15 p-1.5 text-content-muted hover:text-content-light disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting || idx === data.tags.length - 1}
                    onClick={() =>
                      void handleReorder(
                        "tags_master",
                        "tag_id",
                        data.tags as unknown as Record<string, unknown>[],
                        idx,
                        1,
                      )
                    }
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-content-light/15 p-1.5 text-content-muted hover:text-content-light disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() =>
                      void mutateStructure(
                        "PATCH",
                        {
                          entity: "tags_master",
                          id: t.tag_id,
                          payload: {
                            show_in_quick_bar: !t.show_in_quick_bar,
                          },
                        },
                        `Quick bar tag ${t.tag_label} diperbarui.`,
                      )
                    }
                    className="min-h-11 rounded-lg border border-content-light/15 px-2.5 py-1 text-[11px] text-content-light/85"
                  >
                    {t.show_in_quick_bar ? "In Quick Bar" : "Modal Only"}
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() =>
                      void mutateStructure(
                        "DELETE",
                        { entity: "tags_master", id: t.tag_id },
                        `Tag ${t.tag_label} dihapus.`,
                      )
                    }
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-content-light/15 p-1.5 text-content-muted hover:border-brand-accent hover:text-brand-accent"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}

          {section === "facilities" &&
            data.facilities.map((f, idx) => (
              <div
                key={f.facility_id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="font-sans text-xs font-semibold text-content-light">
                    {f.facility_name}{" "}
                    <span className="font-mono text-[10px] text-content-muted">
                      ({f.facility_id})
                    </span>
                  </p>
                  <p className="font-mono text-[11px] text-content-muted">
                    {f.asset_filename} • order #{f.sort_order}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isSubmitting || idx === 0}
                    onClick={() =>
                      void handleReorder(
                        "facilities",
                        "facility_id",
                        data.facilities as unknown as Record<string, unknown>[],
                        idx,
                        -1,
                      )
                    }
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-content-light/15 p-1.5 text-content-muted hover:text-content-light disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={
                      isSubmitting || idx === data.facilities.length - 1
                    }
                    onClick={() =>
                      void handleReorder(
                        "facilities",
                        "facility_id",
                        data.facilities as unknown as Record<string, unknown>[],
                        idx,
                        1,
                      )
                    }
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-content-light/15 p-1.5 text-content-muted hover:text-content-light disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() =>
                      void mutateStructure(
                        "PATCH",
                        {
                          entity: "facilities",
                          id: f.facility_id,
                          payload: { is_active: !f.is_active },
                        },
                        `Status fasilitas ${f.facility_name} diubah.`,
                      )
                    }
                    className={`rounded-lg border px-2.5 py-1 text-[11px] ${
                      f.is_active
                        ? "border-emerald-400/30 text-emerald-300"
                        : "border-content-light/15 text-content-muted"
                    }`}
                  >
                    {f.is_active ? "Active" : "Hidden"}
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() =>
                      void mutateStructure(
                        "DELETE",
                        { entity: "facilities", id: f.facility_id },
                        `Fasilitas ${f.facility_name} dihapus.`,
                      )
                    }
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-content-light/15 p-1.5 text-content-muted hover:border-brand-accent hover:text-brand-accent"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
