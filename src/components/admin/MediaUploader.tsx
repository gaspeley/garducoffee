"use client";

import React, { useRef, useState } from "react";
import { Film, ImagePlus, Loader2, Upload } from "lucide-react";
import { SmartAssetImage } from "@/components/shared/SmartAssetImage";
import { resolveAssetUrl } from "@/lib/assets";

interface MediaUploaderProps {
  label: string;
  currentAssetFilename: string;
  currentMediaType?: "image" | "video";
  folder: "brand" | "banners" | "categories" | "menu" | "facilities";
  slugHint: string;
  slotHint?: string;
  /** Only true for Banner slots (.mp4 up to 15MB allowed alongside images up to 5MB) */
  allowVideo?: boolean;
  /** Transparent checkerboard/dark stage hint for cutout menu items */
  isCutout?: boolean;
  onUploaded: (result: {
    asset_filename: string;
    public_url: string;
    media_type: "image" | "video";
  }) => void;
}

const ALLOWED_IMAGE_MIMES = [
  "image/webp",
  "image/png",
  "image/jpeg",
  "image/jpg",
];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_VIDEO_BYTES = 15 * 1024 * 1024; // 15 MB

export function MediaUploader({
  label,
  currentAssetFilename,
  currentMediaType = "image",
  folder,
  slugHint,
  slotHint = "promo",
  allowVideo = false,
  isCutout = false,
  onUploaded,
}: MediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [previewMediaType, setPreviewMediaType] = useState<"image" | "video">(
    currentMediaType,
  );
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const acceptAttr = allowVideo
    ? ".webp,.png,.jpg,.jpeg,.mp4,image/webp,image/png,image/jpeg,video/mp4"
    : ".webp,.png,.jpg,.jpeg,image/webp,image/png,image/jpeg";

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);

    const mime = file.type.toLowerCase();
    const isImage = ALLOWED_IMAGE_MIMES.includes(mime);
    const isVideo = allowVideo && mime === "video/mp4";

    if (!isImage && !isVideo) {
      setErrorMsg(
        allowVideo
          ? "Format wajib .webp, .png, .jpg (maks 5MB) atau .mp4 (maks 15MB)."
          : "Format gambar wajib .webp, .png, atau .jpg (maks 5MB).",
      );
      e.target.value = "";
      return;
    }

    if (isImage && file.size > MAX_IMAGE_BYTES) {
      setErrorMsg("Ukuran gambar maksimal 5 MB.");
      e.target.value = "";
      return;
    }

    if (isVideo && file.size > MAX_VIDEO_BYTES) {
      setErrorMsg("Ukuran video banner maksimal 15 MB.");
      e.target.value = "";
      return;
    }

    // Immediate local object URL preview
    const objectUrl = URL.createObjectURL(file);
    setLocalPreviewUrl(objectUrl);
    setPreviewMediaType(isVideo ? "video" : "image");
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", folder);
      formData.append("slugHint", slugHint || file.name);
      formData.append("slot", slotHint);

      const response = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Gagal mengunggah media.");
      }

      onUploaded({
        asset_filename: data.asset_filename,
        public_url: data.public_url,
        media_type: data.media_type,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal mengunggah media.",
      );
      setLocalPreviewUrl(null);
      setPreviewMediaType(currentMediaType);
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const activeMediaType = localPreviewUrl ? previewMediaType : currentMediaType;
  const videoSrc = localPreviewUrl ?? resolveAssetUrl(currentAssetFilename);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted">
          {label}
        </span>
        <span className="max-w-full break-words font-sans text-[10px] text-content-muted">
          {allowVideo ? "WEBP/PNG/JPG ≤5MB • MP4 ≤15MB" : "WEBP/PNG/JPG ≤5MB"}
        </span>
      </div>

      {/* Live Media Preview Frame */}
      <div
        className={`relative overflow-hidden rounded-2xl border border-content-light/12 ${
          isCutout
            ? "aspect-[677/311] w-full bg-surface-dark"
            : "aspect-video w-full bg-black/40"
        }`}
      >
        {activeMediaType === "video" ? (
          <video
            src={videoSrc}
            muted
            loop
            autoPlay
            playsInline
            className="h-full w-full object-cover"
          />
        ) : localPreviewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={localPreviewUrl}
            alt="Preview unggahan baru"
            className={
              isCutout
                ? "h-full w-full object-cover object-left"
                : "h-full w-full object-cover"
            }
          />
        ) : (
          <SmartAssetImage
            assetFilename={currentAssetFilename}
            alt="Current media"
            fill
            sizes="480px"
            className={isCutout ? "object-cover object-left" : "object-cover"}
          />
        )}

        {/* Uploading Overlay */}
        {isUploading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/70 backdrop-blur-sm">
            <Loader2 className="h-5 w-5 animate-spin text-brand-accent" />
            <span className="font-sans text-xs font-medium text-content-light">
              Mengunggah ke Storage...
            </span>
          </div>
        )}

        {/* Change Media Pill Trigger */}
        <button
          type="button"
          disabled={isUploading}
          onClick={() => inputRef.current?.click()}
          className="absolute bottom-2.5 right-2.5 z-10 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-content-light/25 bg-black/70 px-3 py-1.5 font-sans text-xs font-medium text-content-light backdrop-blur-md transition-colors hover:border-brand-accent hover:bg-brand-accent disabled:opacity-50"
        >
          {allowVideo ? (
            <Film className="h-3.5 w-3.5" />
          ) : isCutout ? (
            <Upload className="h-3.5 w-3.5" />
          ) : (
            <ImagePlus className="h-3.5 w-3.5" />
          )}
          <span>{isUploading ? "Uploading..." : "Ganti Media"}</span>
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={acceptAttr}
        onChange={handleFileChange}
        className="hidden"
      />

      {errorMsg && (
        <p className="font-sans text-xs text-brand-accent">{errorMsg}</p>
      )}
    </div>
  );
}
