"use client";

import React from "react";
import { SmartAssetImage } from "./SmartAssetImage";

interface GarduLogoEmblemProps {
  variant?: "hero-emblem" | "footer-wordmark" | "nav-compact";
  brandName?: string;
  logoAsset?: string | null;
  className?: string;
}

/**
 * Official Gardu Coffee Brand Emblem & Footer Wordmark
 * - `hero-emblem`: Renders official `brand_logo_gardu.png` (342x440 illustrated kiosk emblem)
 * - `footer-wordmark`: Renders official `brand_logo_gardu_bawah.png` (322x124 burnt-orange wordmark)
 */
export function GarduLogoEmblem({
  variant = "hero-emblem",
  brandName = "Gardu Coffee",
  logoAsset,
  className = "",
}: GarduLogoEmblemProps) {
  const parts = brandName.trim().split(/\s+/);
  const primaryWord = (parts[0] || "GARDU").toUpperCase();

  if (variant === "nav-compact") {
    return (
      <span
        className={`inline-flex items-baseline gap-1.5 font-sans font-extrabold tracking-tight text-content-light ${className}`}
      >
        <span className="text-sm tracking-[-0.03em] text-brand-accent">
          {primaryWord}
        </span>
      </span>
    );
  }

  if (variant === "footer-wordmark") {
    return (
      <div className={`inline-flex items-start select-none ${className}`}>
        <SmartAssetImage
          assetFilename="brand_logo_gardu_bawah.png"
          alt={brandName}
          width={322}
          height={124}
          className="h-auto w-28 aspect-[322/124] object-contain sm:w-36"
        />
      </div>
    );
  }

  const heroLogoFilename =
    logoAsset && logoAsset.trim().length > 0
      ? logoAsset
      : "brand_logo_gardu.png";

  return (
    <div
      className={`inline-flex flex-col items-center text-center select-none ${className}`}
    >
      <SmartAssetImage
        assetFilename={heroLogoFilename}
        alt={`${brandName} Emblem`}
        width={342}
        height={440}
        priority
        className="h-auto w-36 aspect-[342/440] drop-shadow-[0_8px_24px_rgba(0,0,0,0.4)] sm:w-44 lg:w-52"
      />
    </div>
  );
}
