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
  damping: 26,
};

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
    <div className="relative w-full min-w-0 group/card">
      {/* Top-Right Admin Inline Edit Button */}
      {onEdit && (
        <EditTriggerButton
          label={`Edit menu ${item.menu_name}`}
          onClick={() => onEdit(item)}
          className="right-2.5 top-2.5 z-25 min-h-11 min-w-11 justify-center"
        />
      )}

      {/* Ambient Glow di Belakang Card (Menyala saat Hover) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1.5 rounded-2xl bg-gradient-to-r from-[#246b60]/55 via-[#133A34]/70 to-brand-accent/35 opacity-0 blur-xl transition-opacity duration-300 group-hover/card:opacity-100"
      />

      <motion.button
        type="button"
        onClick={() => onSelect(item)}
        whileHover={{ y: -4, scale: 1.012 }}
        whileTap={{ scale: 0.98 }}
        transition={TACTILE_SPRING}
        className={`group relative flex h-auto w-full items-center overflow-hidden rounded-2xl border bg-[#232323] text-left transition-all duration-300 shadow-[0_10px_28px_-6px_rgba(9,30,27,0.85),inset_0_1px_0_rgba(245,242,235,0.12)] hover:shadow-[0_20px_42px_-8px_rgba(19,58,52,0.95),inset_0_1px_0_rgba(245,242,235,0.24)] ${
          !item.is_available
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
          className={`absolute inset-0 select-none ${
            !item.is_available ? "grayscale-[35%]" : ""
          }`}
        >
          <SmartAssetImage
            assetFilename={item.asset_filename}
            alt={item.menu_name}
            fill
            sizes="(max-width: 639px) 67vw, (max-width: 1023px) 70vw, 35vw"
            loading={priority ? "eager" : "lazy"}
            priority={priority}
            className="object-cover object-left transition-transform duration-500 ease-out group-hover:scale-[1.05]"
          />
          {/* Jembatan Gradasi #133A34 di Kiri ke #232323 di Kanan */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(90deg,rgba(19,58,52,0.28)_0%,transparent_30%,rgba(35,35,35,0.75)_50%,rgba(35,35,35,0.97)_74%)]"
          />
        </div>

        {/* Right Editorial Card Details */}
        <div
          className={`relative z-20 ml-[44%] flex min-w-0 flex-1 flex-col justify-center py-3 pr-3.5 pl-1.5 sm:ml-[45%] sm:py-3.5 sm:pr-4 ${
            canEdit ? "pr-10 pt-11" : ""
          }`}
        >
          {/* Badges Row */}
          {(item.is_barista_pick || !item.is_available) && (
            <div className="mb-1 flex flex-wrap items-center gap-1">
              {item.is_barista_pick && (
                <span className="inline-flex items-center gap-1 rounded-full border border-brand-accent/40 bg-[#133A34]/75 px-2 py-0.5 text-[8.5px] font-semibold uppercase tracking-[0.1em] text-brand-accent backdrop-blur-[2px]">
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
          <h3 className="min-w-0 font-serif text-[13.5px] font-semibold leading-snug tracking-[0.01em] text-content-light transition-colors duration-200 group-hover:text-white sm:text-[15.5px]">
            {item.menu_name}
          </h3>

          {/* Price & Discount */}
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

          {/* Short Description */}
          {item.description && (
            <p className="mt-1.5 min-w-0 line-clamp-2 font-sans text-[10.5px] leading-relaxed text-content-light/70 sm:text-[11.5px]">
              {item.description}
            </p>
          )}

          {/* Micro-Tags */}
          {tags.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1">
              {tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-[#3a635c]/45 bg-[#133A34]/45 px-1.5 py-0.5 font-sans text-[8.5px] font-medium tracking-wide text-content-light/80 sm:px-2 sm:text-[9.5px]"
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
