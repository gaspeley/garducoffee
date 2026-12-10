"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Sparkles, X, XCircle } from "lucide-react";
import { MenuItem } from "@/types/schema";
import { formatRupiah, parseMenuTags } from "@/lib/mock-data";
import { SmartAssetImage } from "@/components/shared/SmartAssetImage";

interface MenuDetailModalProps {
  item: MenuItem | null;
  categoryName?: string;
  onClose: () => void;
}

export function MenuDetailModal({
  item,
  categoryName,
  onClose,
}: MenuDetailModalProps) {
  useEffect(() => {
    if (!item) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [item, onClose]);

  return (
    <AnimatePresence>
      {item && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="menu-detail-title"
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
        >
          {/* Dimmed Editorial Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-[2px]"
          />

          {/* Sheet / Modal Panel */}
          <motion.div
            initial={{ opacity: 0, y: 48, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 36, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="relative z-10 max-h-[88dvh] w-full overflow-y-auto rounded-t-3xl border-t border-content-light/12 bg-surface-dark text-content-light sm:max-w-lg sm:rounded-3xl sm:border"
          >
            {/* Mobile Drag Handle Pill */}
            <div className="flex justify-center pt-3 sm:hidden">
              <div className="h-1 w-10 rounded-full bg-content-light/20" />
            </div>

            {/* Close Button */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={onClose}
              aria-label="Close detail modal"
              className="absolute right-4 top-4 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-content-light/15 bg-black/35 text-content-light transition-colors hover:border-brand-accent hover:bg-brand-accent"
            >
              <X className="h-4 w-4" />
            </motion.button>

            {/* Studio Product Photography Header Stage (677x311 Official Ratio) */}
            <div className="relative aspect-[677/311] w-full overflow-hidden bg-surface-dark">
              <SmartAssetImage
                assetFilename={item.asset_filename}
                alt={item.menu_name}
                fill
                sizes="(max-width: 640px) 100vw, 520px"
                className="object-cover object-left"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface-dark via-transparent to-black/25"
              />
            </div>

            {/* Body Details */}
            <div className="space-y-4 px-6 pb-7 pt-2 sm:px-7 sm:pb-8">
              {/* Top Meta Badges */}
              <div className="flex flex-wrap items-center gap-2">
                {categoryName && (
                  <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.16em] text-content-muted">
                    {categoryName}
                  </span>
                )}
                {item.is_barista_pick && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-brand-accent/40 bg-brand-accent/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-brand-accent">
                    <Sparkles className="h-3 w-3" />
                    <span>Barista Pick</span>
                  </span>
                )}
                {item.is_available ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-medium text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Available Today</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-content-light/15 bg-content-light/10 px-2.5 py-0.5 text-[10px] font-medium text-content-muted">
                    <XCircle className="h-3 w-3" />
                    <span>Sold Out</span>
                  </span>
                )}
              </div>

              {/* Title & Price */}
              <div className="space-y-1.5">
                <h2
                  id="menu-detail-title"
                  className="font-serif text-2xl font-semibold leading-tight text-content-light sm:text-3xl"
                >
                  {item.menu_name}
                </h2>

                <div className="flex flex-wrap items-baseline gap-2.5 pt-0.5">
                  {item.discount_price !== null &&
                  item.discount_price < item.price ? (
                    <>
                      <span className="font-sans text-lg font-bold text-brand-accent sm:text-xl">
                        {formatRupiah(item.discount_price)}
                      </span>
                      <span className="font-sans text-sm text-content-muted line-through">
                        {formatRupiah(item.price)}
                      </span>
                      <span className="rounded-full bg-brand-accent/15 px-2 py-0.5 text-[10px] font-semibold text-brand-accent">
                        Hemat {formatRupiah(item.price - item.discount_price)}
                      </span>
                    </>
                  ) : (
                    <span className="font-sans text-lg font-semibold text-content-light sm:text-xl">
                      {formatRupiah(item.price)}
                    </span>
                  )}
                </div>
              </div>

              {/* Full Narrative Description */}
              {item.description && (
                <p className="font-sans text-sm leading-relaxed text-content-light/85">
                  {item.description}
                </p>
              )}

              {/* Tasting & Dietary Tags */}
              {parseMenuTags(item.tags).length > 0 && (
                <div className="space-y-2 border-t border-content-light/10 pt-4">
                  <span className="block font-sans text-[10px] font-semibold uppercase tracking-[0.16em] text-content-muted">
                    Profile & Tags
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {parseMenuTags(item.tags).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-content-light/15 bg-content-light/[0.05] px-3 py-1 font-sans text-xs text-content-light/90"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Thumb-Friendly Dismiss CTA */}
              <div className="pt-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  transition={{ type: "spring", stiffness: 400, damping: 25 }}
                  onClick={onClose}
                  className="w-full rounded-full border border-content-light/25 bg-content-light/10 py-3 font-sans text-xs font-semibold tracking-wide text-content-light transition-colors hover:border-brand-accent hover:bg-brand-accent"
                >
                  Back to Menu
                </motion.button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
