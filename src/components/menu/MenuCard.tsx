"use client";

import React from "react";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { MenuItem } from "@/types/schema";
import { formatRupiah, parseMenuTags } from "@/lib/mock-data";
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
  damping: 25,
};

/**
 * Editorial Menu Card Anatomy (#232323 Dark Charcoal — Official 677x311 Studio Photography)
 * - Full-bleed dark charcoal studio card photography (`object-cover object-left`)
 *   where the product sits naturally on the left half and typography sits cleanly on the right half,
 *   matching Reference Mockup 1 & 2.
 * - Top-right corner Pencil button when Admin Edit Mode is active.
 */
export function MenuCard({
  item,
  onSelect,
  onEdit,
  priority = false,
}: MenuCardProps) {
  const { canEdit } = useAuthRole();
  const tags = parseMenuTags(item.tags);
  const hasDiscount =
    item.discount_price !== null &&
    item.discount_price !== undefined &&
    item.discount_price < item.price;

  return (
    <div className="relative">
      {/* Top-Right Admin Inline Edit Button */}
      {onEdit && (
        <EditTriggerButton
          label={`Edit menu ${item.menu_name}`}
          onClick={() => onEdit(item)}
          className="right-2.5 top-2.5"
        />
      )}

      <motion.button
        type="button"
        onClick={() => onSelect(item)}
        whileTap={{ scale: 0.97 }}
        transition={TACTILE_SPRING}
        className={`group relative flex min-h-[126px] w-full items-center overflow-hidden rounded-2xl border bg-surface-dark text-left transition-colors sm:min-h-[146px] ${
          !item.is_available
            ? canEdit
              ? "border-dashed border-brand-accent/45 opacity-85 hover:border-brand-accent"
              : "border-content-light/[0.06] opacity-60 hover:border-content-light/15"
            : "border-content-light/[0.08] hover:border-content-light/22"
        }`}
      >
        {/* Full-Card Studio Photography Layer (677x311 Official Artwork) */}
        <div
          className={`absolute inset-0 select-none ${
            !item.is_available ? "grayscale-[35%]" : ""
          }`}
        >
          <SmartAssetImage
            assetFilename={item.asset_filename}
            alt={item.menu_name}
            fill
            sizes="(max-width: 1024px) 68vw, 440px"
            loading={priority ? "eager" : "lazy"}
            priority={priority}
            className="object-cover object-left transition-transform duration-500 group-hover:scale-[1.03]"
          />
          {/* Right-Half Subtle Charcoal Readability Veil */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-transparent from-[36%] via-surface-dark/65 via-[50%] to-surface-dark/92"
          />
        </div>

        {/* Right Editorial Card Details (Positioned cleanly in right ~53% of card) */}
        <div
          className={`relative z-10 ml-[44%] flex min-w-0 flex-1 flex-col justify-center py-3 pr-3.5 pl-1.5 sm:ml-[45%] sm:py-3.5 sm:pr-4 ${
            canEdit ? "pr-8" : ""
          }`}
        >
          {/* Subtle Badges Row (Barista Pick / Sold Out) */}
          {(item.is_barista_pick || !item.is_available) && (
            <div className="mb-1 flex flex-wrap items-center gap-1">
              {item.is_barista_pick && (
                <span className="inline-flex items-center gap-1 rounded-full border border-brand-accent/40 bg-black/45 px-2 py-0.5 text-[8.5px] font-semibold uppercase tracking-[0.1em] text-brand-accent backdrop-blur-[2px]">
                  <Sparkles className="h-2.5 w-2.5" />
                  <span>Barista Pick</span>
                </span>
              )}
              {!item.is_available && (
                <span
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[8.5px] font-medium uppercase tracking-[0.1em] ${
                    canEdit
                      ? "border-brand-accent/40 bg-brand-accent/20 text-content-light"
                      : "border-content-light/15 bg-black/50 text-content-muted"
                  }`}
                >
                  {canEdit ? "Sold Out (Edit)" : "Sold Out"}
                </span>
              )}
            </div>
          )}

          {/* Menu Title */}
          <h3 className="font-serif text-[13.5px] font-semibold leading-snug tracking-[0.01em] text-content-light sm:text-[15.5px]">
            {item.menu_name}
          </h3>

          {/* Price & Discount Strikethrough */}
          <div className="mt-0.5 flex flex-wrap items-baseline gap-1.5">
            {hasDiscount ? (
              <>
                <span className="font-sans text-[11px] font-semibold text-brand-accent sm:text-xs">
                  {formatRupiah(item.discount_price!)}
                </span>
                <span className="font-sans text-[10px] text-content-muted line-through">
                  {formatRupiah(item.price)}
                </span>
              </>
            ) : (
              <span className="font-sans text-[11px] font-medium text-content-light/85 sm:text-xs">
                {formatRupiah(item.price)}
              </span>
            )}
          </div>

          {/* Short 2-3 Line Editorial Description */}
          {item.description && (
            <p className="mt-1.5 line-clamp-2 font-sans text-[10.5px] leading-relaxed text-content-light/70 sm:text-[11.5px]">
              {item.description}
            </p>
          )}

          {/* Bottom Micro-Tags Row */}
          {tags.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1">
              {tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-content-light/12 bg-black/35 px-1.5 py-0.5 font-sans text-[8.5px] font-medium tracking-wide text-content-muted sm:px-2 sm:text-[9.5px]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </motion.button>
    </div>
  );
}
