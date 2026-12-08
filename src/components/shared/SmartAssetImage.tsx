"use client";

import React, { useEffect, useState } from "react";
import Image, { type ImageProps } from "next/image";
import {
  DEFAULT_FALLBACK_ASSET,
  getSecondaryFallbackUrl,
  resolveAssetUrl,
} from "@/lib/assets";

interface SmartAssetImageProps extends Omit<ImageProps, "src"> {
  assetFilename: string | null | undefined;
}

/**
 * Next/Image wrapper that resolves `asset_filename` against Supabase Storage `brand-assets`
 * and seamlessly degrades to local starter assets or `default-fallback.webp` if not uploaded yet.
 */
export function SmartAssetImage({
  assetFilename,
  alt,
  ...rest
}: SmartAssetImageProps) {
  const primaryUrl = resolveAssetUrl(assetFilename);
  const secondaryUrl = getSecondaryFallbackUrl(assetFilename);

  const [currentSrc, setCurrentSrc] = useState<string>(primaryUrl);

  useEffect(() => {
    setCurrentSrc(resolveAssetUrl(assetFilename));
  }, [assetFilename]);

  const handleError = () => {
    if (currentSrc !== secondaryUrl) {
      setCurrentSrc(secondaryUrl);
    } else if (currentSrc !== DEFAULT_FALLBACK_ASSET) {
      setCurrentSrc(DEFAULT_FALLBACK_ASSET);
    }
  };

  return (
    <Image
      {...rest}
      src={currentSrc}
      alt={alt}
      onError={handleError}
    />
  );
}
