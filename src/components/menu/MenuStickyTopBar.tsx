"use client";

import React, { useEffect, useRef } from "react";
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
  stiffness: 420,
  damping: 30,
};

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
  const pillRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Auto-scroll horizontal container agar pill yang aktif selalu fokus di tengah
  useEffect(() => {
    if (!activeCategoryId || selectedTags.length > 0) return;

    const activePill = pillRefs.current[activeCategoryId];
    if (activePill) {
      activePill.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  }, [activeCategoryId, selectedTags.length]);

  return (
    <header className="sticky top-0 z-30 h-14 w-full border-b border-content-light/12 bg-brand-primary/95 backdrop-blur-md sm:h-16">
      <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-10">
        {/* Left + Center: Home Button & Horizontal Scrollable Quick-Filter Pills */}
        <div className="relative flex min-w-0 flex-1 items-center">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto py-1 pr-6 sm:gap-2">
            {/* Home Button */}
            <motion.div
              whileTap={{ scale: 0.94 }}
              transition={TACTILE_SPRING}
              className="shrink-0"
            >
              <Link
                href="/"
                aria-label="Back to Gardu Coffee Home"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-content-light/30 text-content-light/85 transition-all duration-200 ease-out hover:border-brand-accent hover:bg-brand-accent hover:text-content-light"
              >
                <Home className="h-3.5 w-3.5" />
              </Link>
            </motion.div>

            {/* Category Quick Jump Pills dengan Sliding Background Pill */}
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
                  ref={(el) => {
                    pillRefs.current[cat.category_id] = el;
                  }}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  transition={TACTILE_SPRING}
                  onClick={() =>
                    onSelectCategoryPill(cat.category_id, anchorId)
                  }
                  className={`relative min-h-11 shrink-0 rounded-full border px-3.5 py-2 font-sans text-xs font-medium tracking-wide transition-colors duration-200 ease-out ${
                    isActive
                      ? "border-transparent text-content-light"
                      : "border-content-light/35 bg-transparent text-content-light/85 hover:border-brand-accent hover:bg-brand-accent/15 hover:text-content-light"
                  }`}
                >
                  {/* Sliding Active Background */}
                  {isActive && (
                    <motion.span
                      layoutId="activeCategoryPillBg"
                      transition={TACTILE_SPRING}
                      className="absolute inset-0 -z-10 rounded-full bg-brand-accent shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{pillLabel}</span>
                </motion.button>
              );
            })}

            {/* Divider tipis pemisah antara Category Jump & Tag Filter */}
            {quickTags.length > 0 && (
              <span
                aria-hidden="true"
                className="mx-0.5 h-4 w-px shrink-0 bg-content-light/20"
              />
            )}

            {/* Quick Tag Pills (Multi-select toggle transition) */}
            {quickTags.map((tag) => {
              const isSelected = selectedTags.includes(tag.tag_label);
              return (
                <motion.button
                  key={tag.tag_id}
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  animate={{
                    scale: isSelected ? 1.02 : 1,
                  }}
                  transition={TACTILE_SPRING}
                  onClick={() => onToggleQuickTag(tag.tag_label)}
                  className={`min-h-11 shrink-0 rounded-full border px-3.5 py-2 font-sans text-xs font-medium tracking-wide transition-all duration-200 ease-out ${
                    isSelected
                      ? "border-brand-accent bg-brand-accent text-content-light shadow-xs hover:brightness-110"
                      : "border-content-light/35 bg-transparent text-content-light/85 hover:border-brand-accent hover:bg-brand-accent/15 hover:text-content-light"
                  }`}
                >
                  {tag.tag_label}
                </motion.button>
              );
            })}
          </div>

          {/* Right Edge Soft Fade Mask */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-0 h-full w-6 bg-gradient-to-l from-brand-primary/95 to-transparent"
          />
        </div>

        {/* Right-Pinned Filter Button */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          transition={TACTILE_SPRING}
          onClick={onOpenFilterModal}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-brand-accent px-3.5 py-2 font-sans text-xs font-semibold tracking-wide text-content-light transition-all duration-200 ease-out hover:brightness-110 sm:px-4"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Filter by Tag</span>
          {activeFilterCount > 0 && (
            <motion.span
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={TACTILE_SPRING}
              className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-content-light px-1 text-[10px] font-bold text-brand-primary"
            >
              {activeFilterCount}
            </motion.span>
          )}
        </motion.button>
      </div>
    </header>
  );
}
