"use client";

import React from "react";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { MenuItem } from "@/types/schema";
import { formatRupiah } from "@/lib/mock-data";
import { SmartAssetImage } from "@/components/shared/SmartAssetImage";
import { EditTriggerButton } from "@/components/admin/EditTriggerButton";
import { useAuthRole } from "@/components/admin/AuthRoleProvider";

interface MenuCardProps {
  item: MenuItem;
  onSelect: (item: MenuItem) => void;
  onEdit?: (item: MenuItem) => void;
  priority?: boolean;
}

const TACTILE_SPRING = {
  type: "spring" as const,
  stiffness: 400,
  damping: 26,
};

/**
 * Editorial Menu Item Card — Focused Scannability & Optical Balance (Fixed 676:310 Container)
 * - Aspect Ratio Lock: `pt-[45.858%]` (310 / 676) with `[container-type:inline-size]`.
 * - Information Architecture: Shows only [Status/Barista Badge] + [Title] + [Price] on the card
 *   for instant menu scanning; full description & tags live cleanly inside `MenuDetailModal`.
 * - Optical Placement & Readability Ratio (Perfect Fourth ~0.74x scale):
 *   - Vertically centered at the 48% optical sweet spot (`justify-center pb-[1.2cqw]`) aligned with cup artwork.
 *   - Title (Nama Item): 5.40cqw bold high-x-height sans (`line-clamp-2`, `leading-[1.18]`).
 *   - Gestalt Proximity Gap: `mt-[1.8cqw]` separating multi-line title cleanly from price.
 *   - Active Price: 4.00cqw (`0.74x` of title) + Strikethrough Price: 2.85cqw (`0.71x` of active price).
 */
export function MenuCard({
  item,
  onSelect,
  onEdit,
  priority = false,
}: MenuCardProps) {
  const { canEdit } = useAuthRole();
  const hasDiscount =
    item.discount_price !== null &&
    item.discount_price !== undefined &&
    item.discount_price < item.price;

  return (
    <div className="group/card relative w-full min-w-0">
      {/* Top-Right Admin Inline Edit Button */}
      {onEdit && (
        <EditTriggerButton
          label={`Edit menu ${item.menu_name}`}
          onClick={() => onEdit(item)}
          className="right-2.5 top-2.5 z-30 min-h-9 min-w-9 justify-center"
        />
      )}

      {/* Ambient Glow di Belakang Card (Menyala saat Hover) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1.5 rounded-2xl bg-gradient-to-r from-[#246b60]/55 via-[#133A34]/70 to-brand-accent/35 opacity-0 blur-xl transition-opacity duration-300 group-hover/card:opacity-100"
      />

      {/* Deterministic 676:310 Aspect Ratio Container (310 / 676 = 45.858%) */}
      <div className="relative w-full pt-[45.858%] [container-type:inline-size]">
        <motion.button
          type="button"
          onClick={() => onSelect(item)}
          whileHover={{ y: -4, scale: 1.012 }}
          whileTap={{ scale: 0.98 }}
          transition={TACTILE_SPRING}
          className={`group absolute inset-0 block h-full w-full overflow-hidden rounded-[4.2cqw] border bg-[#232323] text-left transition-all duration-300 shadow-[0_10px_28px_-6px_rgba(9,30,27,0.85),inset_0_1px_0_rgba(245,242,235,0.12)] hover:shadow-[0_20px_42px_-8px_rgba(19,58,52,0.95),inset_0_1px_0_rgba(245,242,235,0.24)] ${!item.is_available
              ? canEdit
                ? "border-dashed border-brand-accent/45 opacity-85 hover:border-brand-accent"
                : "border-content-light/[0.06] opacity-60 hover:border-content-light/15"
              : "border-[#2f524c]/55 hover:border-[#4b8a7f]/80"
            }`}
        >
          {/* Pendar Cahaya Lembut di Permukaan Card saat Hover */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-tr from-[#133A34]/35 via-transparent to-brand-accent/15 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />

          {/* Full-Card Studio Photography Layer */}
          <div
            className={`absolute inset-0 select-none ${!item.is_available ? "grayscale-[35%]" : ""
              }`}
          >
            <SmartAssetImage
              assetFilename={item.asset_filename}
              alt={item.menu_name}
              fill
              sizes="(max-width: 639px) 67vw, (max-width: 1023px) 70vw, 36vw"
              loading={priority ? "eager" : "lazy"}
              priority={priority}
              className="object-cover object-left transition-transform duration-500 ease-out group-hover:scale-[1.05]"
            />
            {/* Jembatan Gradasi #133A34 di Kiri ke #232323 Pekat di Kanan untuk Kontras Teks Optimal */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(90deg,rgba(19,58,52,0.24)_0%,transparent_28%,rgba(35,35,35,0.82)_48%,rgba(35,35,35,0.98)_66%)]"
            />
          </div>

          {/* Optically Centered Right Typographic Lockup (51% left offset, 44% reading width) */}
          <div className="absolute inset-y-[6.5%] left-[51%] z-20 flex w-[44%] flex-col justify-center overflow-hidden">
            {/* 1. Contextual Badge (Barista Pick / Sold Out) — clear breathing gap (`mb-[2.4cqw]`) above title */}
            {(item.is_barista_pick || !item.is_available) && (
              <div className="mb-[2.4cqw] flex w-full shrink-0 flex-wrap items-center gap-[0.9cqw]">
                {item.is_barista_pick && (
                  <span className="inline-flex items-center gap-[0.6cqw] rounded-full border border-brand-accent/45 bg-[#133A34]/80 px-[1.7cqw] py-[0.5cqw] font-sans text-[2.1cqw] font-semibold uppercase leading-none tracking-[0.08em] text-brand-accent backdrop-blur-[2px]">
                    <Sparkles className="h-[2.1cqw] w-[2.1cqw] shrink-0" />
                    <span>Barista Pick</span>
                  </span>
                )}
                {!item.is_available && (
                  <span
                    className={`inline-flex items-center rounded-full border px-[1.55cqw] py-[0.5cqw] font-sans text-[2cqw] font-semibold uppercase leading-none tracking-[0.08em] ${canEdit
                        ? "border-brand-accent/45 bg-brand-accent/20 text-content-light"
                        : "border-content-light/15 bg-black/55 text-content-muted"
                      }`}
                  >
                    {canEdit ? "Sold Out (Edit)" : "Sold Out"}
                  </span>
                )}
              </div>
            )}

            {/* 2. Menu Title — Primary Focal Anchor (5.30cqw bold sans, max 2 balanced lines) */}
            <h3 className="line-clamp-2 w-full shrink-0 font-sans text-[5.3cqw] font-bold leading-[1.16] tracking-[-0.015em] text-content-light transition-colors duration-200 group-hover:text-white">
              {item.menu_name}
            </h3>

            {/* 3. Price Block — Generous pause from title (`mt-[2.8cqw]`), strikethrough stacked vertically below promo price */}
            <div className="mt-[2.8cqw] flex w-full shrink-0 flex-col items-start overflow-hidden">
              {hasDiscount ? (
                <>
                  <span className="truncate font-sans text-[4.05cqw] font-semibold leading-[1.12] tracking-[0.005em] text-brand-accent">
                    {formatRupiah(item.discount_price!)}
                  </span>
                  <span className="mt-[0.75cqw] truncate font-sans text-[3cqw] font-normal leading-[1.12] text-content-muted/70 line-through">
                    {formatRupiah(item.price)}
                  </span>
                </>
              ) : (
                <span className="truncate font-sans text-[4.05cqw] font-medium leading-[1.12] tracking-[0.005em] text-content-light/85">
                  {formatRupiah(item.price)}
                </span>
              )}
            </div>
          </div>
        </motion.button>
      </div>
    </div>
  );
}
