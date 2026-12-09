"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BannerMediaType, HomeBanner } from "@/types/schema";
import { DEFAULT_FALLBACK_ASSET, resolveAssetUrl } from "@/lib/assets";
import { SmartAssetImage } from "@/components/shared/SmartAssetImage";
import { EditTriggerButton } from "@/components/admin/EditTriggerButton";
import { InlineEditModal } from "@/components/admin/InlineEditModal";
import { MediaUploader } from "@/components/admin/MediaUploader";
import { useAuthRole } from "@/components/admin/AuthRoleProvider";

interface StackedFeatureBannerProps {
  banner?: HomeBanner;
  ariaLabel: string;
}

/**
 * Secondary Full-Bleed 16:9 Banner Stacked Directly Below a Slide Carousel
 * Matches Reference Image 1 (`banner_promo_02.webp` below Promo Carousel,
 * and `banner_event_02.webp` storefront shot below Event Carousel),
 * complete with Admin WYSIWYG top-right inline edit support.
 */
export function StackedFeatureBanner({
  banner,
  ariaLabel,
}: StackedFeatureBannerProps) {
  const router = useRouter();
  const { showToast } = useAuthRole();

  const [isEditing, setIsEditing] = useState(false);
  const [asset, setAsset] = useState(banner?.asset_filename ?? "");
  const [mediaType, setMediaType] = useState<BannerMediaType>(
    banner?.media_type ?? "image",
  );
  const [title, setTitle] = useState(banner?.title ?? "");
  const [subtitle, setSubtitle] = useState(banner?.subtitle ?? "");
  const [ctaLink, setCtaLink] = useState(banner?.cta_link ?? "");
  const [videoFailed, setVideoFailed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!banner) return;
    setAsset(banner.asset_filename);
    setMediaType(banner.media_type);
    setTitle(banner.title ?? "");
    setSubtitle(banner.subtitle ?? "");
    setCtaLink(banner.cta_link ?? "");
    setVideoFailed(false);
  }, [banner]);

  if (!banner || !banner.is_active) return null;

  const mediaUrl = resolveAssetUrl(banner.asset_filename);

  const handleOpenEdit = () => {
    setAsset(banner.asset_filename);
    setMediaType(banner.media_type);
    setTitle(banner.title ?? "");
    setSubtitle(banner.subtitle ?? "");
    setCtaLink(banner.cta_link ?? "");
    setErrorMsg(null);
    setIsEditing(true);
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/admin/content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "home_banners",
          id: banner.banner_id,
          payload: {
            asset_filename: asset,
            media_type: mediaType,
            title,
            subtitle,
            cta_link: ctaLink,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Gagal memperbarui banner.");
      }

      setIsEditing(false);
      showToast("Banner sekunder berhasil diperbarui.");
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menyimpan banner.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const innerFrame = (
    <div className="relative aspect-banner-wide w-full overflow-hidden lg:max-h-[540px]">
      {banner.media_type === "video" && !videoFailed ? (
        <video
          src={mediaUrl}
          poster={DEFAULT_FALLBACK_ASSET}
          autoPlay
          muted
          loop
          playsInline
          onError={() => setVideoFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <SmartAssetImage
          assetFilename={banner.asset_filename}
          alt={banner.title || ariaLabel}
          fill
          sizes="(max-width: 1024px) 100vw, 1200px"
          loading="eager"
          priority={true}
          className="object-cover transition-transform duration-700 group-hover:scale-[1.015]"
        />
      )}

      {(banner.title || banner.subtitle) && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-5 px-4 sm:bottom-7 sm:px-6 lg:px-8">
            {banner.title && (
              <p className="font-sans text-xs font-semibold tracking-wide text-content-light/95 sm:text-sm lg:text-base">
                {banner.title}
              </p>
            )}
            {banner.subtitle && (
              <p className="mt-0.5 line-clamp-1 font-sans text-[11px] text-content-light/75 sm:text-xs">
                {banner.subtitle}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );

  return (
    <section aria-label={ariaLabel} className="w-full bg-brand-primary">
      {/* Flush edge-to-edge stack on mobile; aligned editorial spacing on desktop */}
      <div className="mx-auto w-full max-w-7xl lg:px-10 lg:pb-4">
        <div className="group relative w-full overflow-hidden bg-surface-dark lg:rounded-2xl">
          <EditTriggerButton
            label={`Edit ${ariaLabel}`}
            onClick={handleOpenEdit}
            className="right-3 top-3 sm:right-4 sm:top-4"
          />

          {banner.cta_link ? (
            <Link href={banner.cta_link} className="block w-full">
              {innerFrame}
            </Link>
          ) : (
            innerFrame
          )}
        </div>
      </div>

      <InlineEditModal
        isOpen={isEditing}
        title="Edit Featured Sub-Banner"
        subtitle="Perbarui gambar/video 16:9 di bawah slide banner utama"
        isSaving={isSaving}
        errorMessage={errorMsg}
        onClose={() => setIsEditing(false)}
        onSubmit={handleSave}
      >
        <MediaUploader
          label="Media Banner (16:9)"
          currentAssetFilename={asset}
          currentMediaType={mediaType}
          folder="banners"
          slotHint={banner.section_slot}
          slugHint={title || banner.banner_id}
          allowVideo
          onUploaded={(res) => {
            setAsset(res.asset_filename);
            setMediaType(res.media_type);
          }}
        />

        <div className="space-y-1.5">
          <label className="block font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted">
            Judul (Opsional)
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Kosongkan untuk tampilan foto bersih"
            className="w-full rounded-xl border border-content-light/15 bg-black/25 px-3.5 py-2.5 font-sans text-sm text-content-light focus:border-brand-accent focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted">
            Subjudul (Opsional)
          </label>
          <input
            type="text"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            className="w-full rounded-xl border border-content-light/15 bg-black/25 px-3.5 py-2.5 font-sans text-sm text-content-light focus:border-brand-accent focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted">
            CTA Link (Opsional)
          </label>
          <input
            type="text"
            value={ctaLink}
            onChange={(e) => setCtaLink(e.target.value)}
            placeholder="/menu#cat-coffee"
            className="w-full rounded-xl border border-content-light/15 bg-black/25 px-3.5 py-2.5 font-sans text-sm text-content-light focus:border-brand-accent focus:outline-none"
          />
        </div>
      </InlineEditModal>
    </section>
  );
}
