"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Home, SlidersHorizontal } from "lucide-react";
import { MenuCategory, TagMaster } from "@/types/schema";
import { getCategoryAnchorId } from "@/lib/mock-data";

interface MenuStickyTopBarProps {
  categories: MenuCategory[];
  quickTags: TagMaster[];
  activeCategoryId: string;
  selectedTags: string[];
  activeFilterCount: number;
  onSelectCategoryPill: (categoryId: string, anchorId: string) => void;
  onToggleQuickTag: (tagLabel: string) => void;
  onOpenFilterModal: () => void;
}

const TACTILE_SPRING = {
  type: "spring" as const,
  stiffness: 400,
  damping: 25,
};

/**
 * Proportional Sticky Top Bar (~56-64px height) for /menu
 * - Mini Home button on far left
 * - Horizontal scrollable quick-filter pills: Coffee, Drink, Food, Festive, Sweet, Mocktail
 * - Right-pinned burnt-orange "Filter by Tag" pill button
 */
export function MenuStickyTopBar({
  categories,
  quickTags,
  activeCategoryId,
  selectedTags,
  activeFilterCount,
  onSelectCategoryPill,
  onToggleQuickTag,
  onOpenFilterModal,
}: MenuStickyTopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-14 w-full border-b border-content-light/12 bg-brand-primary/95 backdrop-blur-md sm:h-16">
      <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-10">
        {/* Left + Center: Home Button & Horizontal Scrollable Quick-Filter Pills */}
        <div className="relative flex min-w-0 flex-1 items-center">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pr-6 py-1 sm:gap-2">
            {/* Optional Home Entry Button */}
            <motion.div
              whileTap={{ scale: 0.94 }}
              transition={TACTILE_SPRING}
              className="shrink-0"
            >
              <Link
                href="/"
                aria-label="Back to Gardu Coffee Home"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-content-light/30 text-content-light/85 transition-colors hover:border-brand-accent hover:bg-brand-accent hover:text-content-light"
              >
                <Home className="h-3.5 w-3.5" />
              </Link>
            </motion.div>

            {/* Category Quick Jump Pills (Coffee, Drink, Food, Festive) */}
            {categories.map((cat) => {
              const anchorId = getCategoryAnchorId(cat.category_id);
              const pillLabel =
                cat.category_name === "Drinks" ? "Drink" : cat.category_name;
              const isActive =
                activeCategoryId === cat.category_id &&
                selectedTags.length === 0;

              return (
                <motion.button
                  key={cat.category_id}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  transition={TACTILE_SPRING}
                  onClick={() =>
                    onSelectCategoryPill(cat.category_id, anchorId)
                  }
                  className={`shrink-0 rounded-full border px-3.5 py-1 font-sans text-xs font-medium tracking-wide transition-colors ${
                    isActive
                      ? "border-content-light bg-content-light text-brand-primary"
                      : "border-content-light/35 bg-transparent text-content-light/90 hover:border-content-light/70"
                  }`}
                >
                  {pillLabel}
                </motion.button>
              );
            })}

            {/* Quick Tag Pills from 05_Tags_Master (Sweet, Mocktail) */}
            {quickTags.map((tag) => {
              const isSelected = selectedTags.includes(tag.tag_label);
              return (
                <motion.button
                  key={tag.tag_id}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  transition={TACTILE_SPRING}
                  onClick={() => onToggleQuickTag(tag.tag_label)}
                  className={`shrink-0 rounded-full border px-3.5 py-1 font-sans text-xs font-medium tracking-wide transition-colors ${
                    isSelected
                      ? "border-brand-accent bg-brand-accent/20 text-content-light"
                      : "border-content-light/35 bg-transparent text-content-light/85 hover:border-content-light/70"
                  }`}
                >
                  {tag.tag_label}
                </motion.button>
              );
            })}
          </div>

          {/* Right Edge Soft Fade Mask before Pinned Filter Button */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-0 h-full w-6 bg-gradient-to-l from-brand-primary to-transparent"
          />
        </div>

        {/* Right-Pinned Permanent Burnt Orange "Filter by Tag" Pill */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          transition={TACTILE_SPRING}
          onClick={onOpenFilterModal}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-accent px-3.5 py-1.5 font-sans text-xs font-semibold tracking-wide text-content-light transition-opacity hover:opacity-95 sm:px-4"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Filter by Tag</span>
          {activeFilterCount > 0 && (
            <span className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-content-light px-1 text-[10px] font-bold text-brand-primary">
              {activeFilterCount}
            </span>
          )}
        </motion.button>
      </div>
    </header>
  );
}
