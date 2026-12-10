"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw, Sparkles, Tag, X } from "lucide-react";
import {
  MenuCategory,
  MenuFilterState,
  MenuItem,
  PriceRangeKey,
  TagGroup,
  TagMaster,
} from "@/types/schema";
import { parseMenuTags } from "@/lib/mock-data";

interface FilterTagModalProps {
  isOpen: boolean;
  categories: MenuCategory[];
  tagsMaster: TagMaster[];
  allItems: MenuItem[];
  currentFilter: MenuFilterState;
  onApply: (nextFilter: MenuFilterState) => void;
  onClose: () => void;
}

const PRICE_RANGE_OPTIONS: { key: PriceRangeKey; label: string }[] = [
  { key: "all", label: "Semua Harga" },
  { key: "under_25k", label: "< Rp 25.000" },
  { key: "25k_to_35k", label: "Rp 25rb – 35rb" },
  { key: "over_35k", label: "> Rp 35.000" },
];

const TAG_GROUP_LABELS: Record<TagGroup, string> = {
  flavor: "Flavor & Character",
  temperature: "Serving Temperature",
  dietary: "Milk & Dietary",
  promo: "Seasonal & Favorites",
};

export const DEFAULT_MENU_FILTER: MenuFilterState = {
  categoryId: "ALL",
  selectedTags: [],
  priceRange: "all",
  onlyPromo: false,
  onlyBaristaPick: false,
};

export function matchesMenuFilter(
  item: MenuItem,
  filter: MenuFilterState,
): boolean {
  if (filter.categoryId !== "ALL" && item.category_id !== filter.categoryId) {
    return false;
  }

  const effectivePrice =
    item.discount_price !== null && item.discount_price < item.price
      ? item.discount_price
      : item.price;

  if (filter.priceRange === "under_25k" && effectivePrice >= 25000) {
    return false;
  }
  if (
    filter.priceRange === "25k_to_35k" &&
    (effectivePrice < 25000 || effectivePrice > 35000)
  ) {
    return false;
  }
  if (filter.priceRange === "over_35k" && effectivePrice <= 35000) {
    return false;
  }

  if (
    filter.onlyPromo &&
    !(item.discount_price !== null && item.discount_price < item.price)
  ) {
    return false;
  }

  if (filter.onlyBaristaPick && !item.is_barista_pick) {
    return false;
  }

  if (filter.selectedTags.length > 0) {
    const itemTags = parseMenuTags(item.tags).map((t) => t.toLowerCase());
    const hasAllSelected = filter.selectedTags.every((selected) =>
      itemTags.includes(selected.toLowerCase()),
    );
    if (!hasAllSelected) return false;
  }

  return true;
}

export function FilterTagModal({
  isOpen,
  categories,
  tagsMaster,
  allItems,
  currentFilter,
  onApply,
  onClose,
}: FilterTagModalProps) {
  const [draft, setDraft] = useState<MenuFilterState>(currentFilter);

  useEffect(() => {
    if (isOpen) {
      setDraft(currentFilter);
    }
  }, [isOpen, currentFilter]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const previewMatchCount = useMemo(
    () => allItems.filter((item) => matchesMenuFilter(item, draft)).length,
    [allItems, draft],
  );

  const groupedTags = useMemo(() => {
    const groups: Record<TagGroup, TagMaster[]> = {
      flavor: [],
      temperature: [],
      dietary: [],
      promo: [],
    };
    tagsMaster.forEach((tag) => {
      groups[tag.tag_group].push(tag);
    });
    return groups;
  }, [tagsMaster]);

  const toggleDraftTag = (label: string) => {
    setDraft((prev) => {
      const exists = prev.selectedTags.includes(label);
      return {
        ...prev,
        selectedTags: exists
          ? prev.selectedTags.filter((t) => t !== label)
          : [...prev.selectedTags, label],
      };
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="filter-modal-title"
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-[2px]"
          />

          {/* Bottom Sheet (Mobile) / Centered Modal (Desktop) */}
          <motion.div
            initial={{ opacity: 0, y: 48, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 36, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="relative z-10 flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-content-light/12 bg-surface-dark text-content-light sm:max-w-xl sm:rounded-3xl sm:border"
          >
            {/* Mobile Handle */}
            <div className="flex justify-center pt-3 sm:hidden">
              <div className="h-1 w-10 rounded-full bg-content-light/20" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-content-light/10 px-4 py-4 sm:px-6">
              <div className="min-w-0 flex-1">
                <h2
                  id="filter-modal-title"
                  className="font-serif text-xl font-semibold text-content-light sm:text-2xl"
                >
                  Filter by Tag
                </h2>
                <p className="font-sans text-xs text-content-muted">
                  Temukan racikan sesuai karakter rasa, kategori, dan bujetmu
                </p>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={onClose}
                aria-label="Close filter modal"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-content-light/15 text-content-light transition-colors hover:border-brand-accent hover:bg-brand-accent"
              >
                <X className="h-4 w-4" />
              </motion.button>
            </div>

            {/* Scrollable Filter Sections */}
            <div className="no-scrollbar min-h-0 flex-1 space-y-6 overflow-y-auto px-4 py-5 sm:px-6">
              {/* 1. Category Filter */}
              <div className="space-y-2.5">
                <span className="block font-sans text-[11px] font-semibold uppercase tracking-[0.15em] text-content-muted">
                  Category
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, categoryId: "ALL" }))
                    }
                    className={`min-h-11 rounded-full border px-3.5 py-2 font-sans text-xs font-medium transition-colors ${
                      draft.categoryId === "ALL"
                        ? "border-content-light bg-content-light text-brand-primary"
                        : "border-content-light/25 text-content-light/85 hover:border-content-light/60"
                    }`}
                  >
                    All Menu
                  </button>
                  {categories.map((cat) => {
                    const active = draft.categoryId === cat.category_id;
                    return (
                      <button
                        key={cat.category_id}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            categoryId: cat.category_id,
                          }))
                        }
                        className={`min-h-11 rounded-full border px-3.5 py-2 font-sans text-xs font-medium transition-colors ${
                          active
                            ? "border-content-light bg-content-light text-brand-primary"
                            : "border-content-light/25 text-content-light/85 hover:border-content-light/60"
                        }`}
                      >
                        {cat.category_name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Special Highlights: Promo/Diskon & Barista Picks */}
              <div className="space-y-2.5">
                <span className="block font-sans text-[11px] font-semibold uppercase tracking-[0.15em] text-content-muted">
                  Special Curations
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        onlyBaristaPick: !prev.onlyBaristaPick,
                      }))
                    }
                    className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 font-sans text-xs font-medium transition-colors ${
                      draft.onlyBaristaPick
                        ? "border-brand-accent bg-brand-accent/20 text-content-light"
                        : "border-content-light/20 bg-content-light/[0.03] text-content-light/85 hover:border-content-light/45"
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-brand-accent" />
                    <span>Barista Picks</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        onlyPromo: !prev.onlyPromo,
                      }))
                    }
                    className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 font-sans text-xs font-medium transition-colors ${
                      draft.onlyPromo
                        ? "border-brand-accent bg-brand-accent/20 text-content-light"
                        : "border-content-light/20 bg-content-light/[0.03] text-content-light/85 hover:border-content-light/45"
                    }`}
                  >
                    <Tag className="h-3.5 w-3.5 text-brand-accent" />
                    <span>Promo / Diskon</span>
                  </button>
                </div>
              </div>

              {/* 3. Price Range */}
              <div className="space-y-2.5">
                <span className="block font-sans text-[11px] font-semibold uppercase tracking-[0.15em] text-content-muted">
                  Rentang Harga
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {PRICE_RANGE_OPTIONS.map((option) => {
                    const active = draft.priceRange === option.key;
                    return (
                      <button
                        key={option.key}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            priceRange: option.key,
                          }))
                        }
                        className={`min-h-11 rounded-full border px-3 py-2 text-center font-sans text-xs font-medium transition-colors ${
                          active
                            ? "border-content-light bg-content-light text-brand-primary"
                            : "border-content-light/25 text-content-light/85 hover:border-content-light/60"
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4. Grouped Tags from 05_Tags_Master */}
              {(Object.keys(groupedTags) as TagGroup[]).map((groupKey) => {
                const tags = groupedTags[groupKey];
                if (tags.length === 0) return null;
                return (
                  <div key={groupKey} className="space-y-2.5">
                    <span className="block font-sans text-[11px] font-semibold uppercase tracking-[0.15em] text-content-muted">
                      {TAG_GROUP_LABELS[groupKey]}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {tags.map((tag) => {
                        const selected = draft.selectedTags.includes(
                          tag.tag_label,
                        );
                        return (
                          <button
                            key={tag.tag_id}
                            type="button"
                            onClick={() => toggleDraftTag(tag.tag_label)}
                            className={`min-h-11 rounded-full border px-3.5 py-2 font-sans text-xs font-medium transition-colors ${
                              selected
                                ? "border-brand-accent bg-brand-accent text-content-light"
                                : "border-content-light/25 bg-transparent text-content-light/85 hover:border-content-light/60"
                            }`}
                          >
                            {tag.tag_label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Sticky Bottom Actions: Reset & Apply Filter */}
            <div className="flex items-center gap-3 border-t border-content-light/10 bg-surface-dark px-4 py-4 sm:px-6">
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => setDraft(DEFAULT_MENU_FILTER)}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-content-light/25 px-4 py-2.5 font-sans text-xs font-medium text-content-light/85 transition-colors hover:border-content-light/60"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  onApply(draft);
                  onClose();
                }}
                className="min-h-11 flex-1 rounded-full bg-brand-accent py-2.5 text-center font-sans text-xs font-semibold tracking-wide text-content-light transition-opacity hover:opacity-95 sm:text-sm"
              >
                Apply Filter ({previewMatchCount} Menu)
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
