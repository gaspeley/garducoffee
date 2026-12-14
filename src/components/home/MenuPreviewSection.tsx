"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { SlidersHorizontal } from "lucide-react";
import { MenuCategory } from "@/types/schema";
import { getCategoryAnchorId } from "@/lib/mock-data";
import { SplitRailLayout } from "@/components/shared/SplitRailLayout";
import { SmartAssetImage } from "@/components/shared/SmartAssetImage";
import { EditTriggerButton } from "@/components/admin/EditTriggerButton";
import { InlineEditModal } from "@/components/admin/InlineEditModal";
import { MediaUploader } from "@/components/admin/MediaUploader";
import { useAuthRole } from "@/components/admin/AuthRoleProvider";

interface MenuPreviewSectionProps {
  categories: MenuCategory[];
}

const TACTILE_SPRING = {
  type: "spring" as const,
  stiffness: 400,
  damping: 25,
};

export function MenuPreviewSection({ categories }: MenuPreviewSectionProps) {
  const router = useRouter();
  const { showToast } = useAuthRole();
  const shouldReduceMotion = useReducedMotion();

  const activeCategories = categories
    .filter((cat) => cat.is_active)
    .sort((a, b) => a.sort_order - b.sort_order)
    .slice(0, 4);

  const [editingCategory, setEditingCategory] = useState<MenuCategory | null>(
    null,
  );
  const [categoryName, setCategoryName] = useState("");
  const [coverAsset, setCoverAsset] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleOpenEdit = (cat: MenuCategory) => {
    setEditingCategory(cat);
    setCategoryName(cat.category_name);
    setCoverAsset(cat.home_cover_asset);
    setErrorMsg(null);
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingCategory) return;

    setIsSaving(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/admin/content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "menu_categories",
          id: editingCategory.category_id,
          payload: {
            category_name: categoryName,
            home_cover_asset: coverAsset,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Gagal memperbarui kategori.");
      }

      setEditingCategory(null);
      showToast("Kategori menu berhasil diperbarui.");
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menyimpan kategori.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SplitRailLayout
      id="menu-preview"
      railTitle="Menu"
      // railMeta="4 Curated Chapters"
      className="py-8 sm:py-12 lg:py-16"
    >
      <div className="flex w-full max-w-3xl flex-col gap-4 sm:gap-5 lg:gap-6">
        {/* 2x2 Square (1:1) Category Grid: COFFEE, DRINKS, FOOD, FESTIVE */}
        <div className="grid w-full grid-cols-2 gap-2.5 sm:gap-4 lg:gap-5">
          {activeCategories.map((category, idx) => {
            const anchorId = getCategoryAnchorId(category.category_id);

            return (
              <motion.div
                key={category.category_id}
                initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
                className="relative w-full"
              >
                {/* Top-Right Admin Inline Edit Button */}
                <EditTriggerButton
                  label={`Edit kategori ${category.category_name}`}
                  onClick={() => handleOpenEdit(category)}
                  className="right-2 top-2 sm:right-2.5 sm:top-2.5"
                />

                <motion.div
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                  transition={TACTILE_SPRING}
                  className="w-full"
                >
                  <Link
                    href={`/menu#${anchorId}`}
                    className="group menu-preview-category-card relative block aspect-square w-full overflow-hidden rounded-lg bg-surface-dark sm:rounded-xl lg:rounded-2xl"
                  >
                    <SmartAssetImage
                      assetFilename={category.home_cover_asset}
                      alt={category.category_name}
                      fill
                      sizes="(max-width: 1024px) 45vw, 380px"
                      className="menu-preview-category-image object-cover transition-transform duration-500"
                    />

                    {/* Moody Editorial Overlay */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-black/48 transition-colors duration-300 group-hover:bg-black/32"
                    />

                    {/* Centered Capital Serif Title */}
                    <div className="absolute inset-0 flex items-center justify-center p-3 text-center">
                      <span className="min-w-0 break-words font-serif text-base font-medium uppercase tracking-[0.16em] text-content-light sm:text-xl lg:text-2xl">
                        {category.category_name}
                      </span>
                    </div>
                  </Link>
                </motion.div>
              </motion.div>
            );
          })}
        </div>

        {/* Full-Width "Filter by Tags" Pill Button -> clearly visible outline at rest (Video03 fix) */}
        <motion.div
          whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
          transition={TACTILE_SPRING}
          className="w-full pt-0.5"
        >
          <Link
            href="/menu?filter=open"
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-content-light/80 bg-white/[0.06] px-5 py-2.5 text-center font-sans text-xs font-medium tracking-wide text-content-light shadow-[0_2px_10px_rgba(0,0,0,0.18)] transition-colors duration-200 hover:border-brand-accent hover:bg-brand-accent hover:text-white sm:py-3 sm:text-sm"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
            <span>Filter by Tags</span>
          </Link>
        </motion.div>
      </div>

      {/* Inline Edit Modal for Category Cover & Display Name */}
      <InlineEditModal
        isOpen={Boolean(editingCategory)}
        title="Edit Kategori Menu"
        subtitle="Perbarui foto sampul 1:1 dan nama tampilan kategori"
        isSaving={isSaving}
        errorMessage={errorMsg}
        onClose={() => setEditingCategory(null)}
        onSubmit={handleSave}
      >
        {editingCategory && (
          <MediaUploader
            label="Foto Cover Kategori (1:1)"
            currentAssetFilename={coverAsset}
            folder="categories"
            slugHint={editingCategory.slug || categoryName}
            onUploaded={(res) => setCoverAsset(res.asset_filename)}
          />
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="cat-display-name"
            className="block font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted"
          >
            Nama Tampilan Kategori
          </label>
          <input
            id="cat-display-name"
            type="text"
            required
            value={categoryName}
            onChange={(e) => setCategoryName(e.target.value)}
            className="w-full rounded-xl border border-content-light/15 bg-black/25 px-3.5 py-2.5 font-sans text-sm text-content-light focus:border-brand-accent focus:outline-none"
          />
        </div>
      </InlineEditModal>
    </SplitRailLayout>
  );
}
