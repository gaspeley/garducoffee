"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { BannerMediaType, HomeBanner } from "@/types/schema";
import { SmartAssetImage } from "@/components/shared/SmartAssetImage";
import { EditTriggerButton } from "@/components/admin/EditTriggerButton";
import { InlineEditModal } from "@/components/admin/InlineEditModal";
import { MediaUploader } from "@/components/admin/MediaUploader";
import { useAuthRole } from "@/components/admin/AuthRoleProvider";

interface DualAlternatingBannerProps {
  leftSlides: HomeBanner[];
  rightSlides: HomeBanner[];
  ariaLabel?: string;
}

const LEFT_INTERVAL_MS = 3000;
const RIGHT_INTERVAL_MS = 3600;
const RIGHT_INITIAL_OFFSET_MS = 1500;
const CROSSFADE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Row 3 Dual-Column Alternating Editorial Banner (Gambar02 & Video02)
 * - Left column alternates smoothly between `banner_promo_slide_01.webp` & `banner_promo_slide_03.webp`
 * - Right column alternates on a staggered rhythm between `banner_promo_slide_02.webp` & `banner_promo_slide_04.webp`
 * - Mobile proportion: `4:5 x 2` (two side-by-side `aspect-[4/5]` portrait frames)
 * - Desktop proportion (`lg:`): `16:9 / 2` (wrapper `lg:aspect-[16/9]` split into 2 equal `h-full` columns)
 */
export function DualAlternatingBanner({
  leftSlides,
  rightSlides,
  ariaLabel = "Gardu Coffee Moments Dual Showcase",
}: DualAlternatingBannerProps) {
  const router = useRouter();
  const { showToast } = useAuthRole();

  const activeLeft = leftSlides.filter((b) => b.is_active);
  const activeRight = rightSlides.filter((b) => b.is_active);

  const [leftIdx, setLeftIdx] = useState(0);
  const [rightIdx, setRightIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Admin Inline Edit State (supports editing all 4 alternating slots cleanly)
  const allEditableSlots = [
    ...activeLeft.map((b, i) => ({
      banner: b,
      slotLabel: `Kolom Kiri #${i + 1}`,
    })),
    ...activeRight.map((b, i) => ({
      banner: b,
      slotLabel: `Kolom Kanan #${i + 1}`,
    })),
  ];

  const [isEditing, setIsEditing] = useState(false);
  const [selectedBannerId, setSelectedBannerId] = useState<string>("");
  const [slideAsset, setSlideAsset] = useState("");
  const [slideMediaType, setSlideMediaType] =
    useState<BannerMediaType>("image");
  const [slideCtaLink, setSlideCtaLink] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Left Column Alternating Interval
  useEffect(() => {
    if (activeLeft.length <= 1 || isPaused || isEditing) return;

    const timer = window.setInterval(() => {
      setLeftIdx((prev) => (prev + 1) % activeLeft.length);
    }, LEFT_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [activeLeft.length, isPaused, isEditing]);

  // Right Column Staggered Alternating Interval (matches Video02 independent switching)
  useEffect(() => {
    if (activeRight.length <= 1 || isPaused || isEditing) return;

    let intervalId: number | undefined;
    const delayId = window.setTimeout(() => {
      setRightIdx((prev) => (prev + 1) % activeRight.length);
      intervalId = window.setInterval(() => {
        setRightIdx((prev) => (prev + 1) % activeRight.length);
      }, RIGHT_INTERVAL_MS);
    }, RIGHT_INITIAL_OFFSET_MS);

    return () => {
      window.clearTimeout(delayId);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [activeRight.length, isPaused, isEditing]);

  if (activeLeft.length === 0 && activeRight.length === 0) return null;

  const selectSlotForEdit = (target: HomeBanner) => {
    setSelectedBannerId(target.banner_id);
    setSlideAsset(target.asset_filename);
    setSlideMediaType(target.media_type);
    setSlideCtaLink(target.cta_link ?? "");
    setErrorMsg(null);
  };

  const handleOpenEdit = () => {
    const first =
      activeLeft[leftIdx % Math.max(1, activeLeft.length)] ??
      activeRight[0] ??
      allEditableSlots[0]?.banner;
    if (!first) return;
    selectSlotForEdit(first);
    setIsEditing(true);
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedBannerId) return;

    setIsSaving(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/admin/content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "home_banners",
          id: selectedBannerId,
          payload: {
            asset_filename: slideAsset,
            media_type: slideMediaType,
            cta_link: slideCtaLink,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Gagal menyimpan gambar dual banner.");
      }

      setIsEditing(false);
      showToast("Gambar dual-column banner berhasil diperbarui.");
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menyimpan perubahan.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const renderColumn = (
    slides: HomeBanner[],
    currentIndex: number,
    colKey: string,
  ) => {
    const safeIdx =
      slides.length > 0 ? currentIndex % slides.length : 0;
    const activeSlide = slides[safeIdx];

    const stack = (
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface-dark lg:aspect-auto lg:h-full">
        {slides.map((slide, idx) => {
          const isVisible = idx === safeIdx;
          return (
            <motion.div
              key={slide.banner_id}
              initial={false}
              animate={{ opacity: isVisible ? 1 : 0 }}
              transition={{ duration: 0.65, ease: CROSSFADE_EASE }}
              aria-hidden={!isVisible}
              className="absolute inset-0 h-full w-full"
            >
              <SmartAssetImage
                assetFilename={slide.asset_filename}
                alt={slide.title || `${ariaLabel} ${colKey} ${idx + 1}`}
                fill
                sizes="50vw"
                priority={idx === 0}
                className="object-cover object-center"
              />
            </motion.div>
          );
        })}
      </div>
    );

    if (activeSlide?.cta_link) {
      return (
        <Link
          key={colKey}
          href={activeSlide.cta_link}
          className="block h-full w-full"
        >
          {stack}
        </Link>
      );
    }

    return (
      <div key={colKey} className="h-full w-full">
        {stack}
      </div>
    );
  };

  const currentlyEditingBanner = allEditableSlots.find(
    (s) => s.banner.banner_id === selectedBannerId,
  )?.banner;

  return (
    <section
      aria-label={ariaLabel}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
      className="relative w-full overflow-hidden bg-surface-dark"
    >
      <EditTriggerButton
        label="Edit Dual Alternating Banner"
        onClick={handleOpenEdit}
        className="right-3 top-3 z-20 sm:right-4 sm:top-4"
      />

      {/* Mobile: 2 x (4:5) columns | Desktop (lg+): 16:9 total container split into 2 columns (16:9 / 2) */}
      <div className="grid w-full grid-cols-2 gap-0 lg:aspect-[16/9]">
        {renderColumn(activeLeft, leftIdx, "left")}
        {renderColumn(activeRight, rightIdx, "right")}
      </div>

      <InlineEditModal
        isOpen={isEditing}
        title="Edit Dual-Column Alternating Banner"
        subtitle="Pilih salah satu dari 4 slot gambar bergantian (rasio 4:5 mobile / 8:9 desktop)"
        isSaving={isSaving}
        errorMessage={errorMsg}
        onClose={() => setIsEditing(false)}
        onSubmit={handleSave}
      >
        {allEditableSlots.length > 1 && (
          <div className="space-y-1.5">
            <span className="block font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted">
              Pilih Slot Gambar
            </span>
            <div className="grid grid-cols-2 gap-2">
              {allEditableSlots.map(({ banner, slotLabel }) => {
                const isSelected = banner.banner_id === selectedBannerId;
                return (
                  <button
                    key={banner.banner_id}
                    type="button"
                    onClick={() => selectSlotForEdit(banner)}
                    className={`rounded-xl border px-3 py-2 text-left font-sans text-xs font-medium transition-colors ${
                      isSelected
                        ? "border-brand-accent bg-brand-accent/20 text-content-light"
                        : "border-content-light/15 bg-black/25 text-content-muted hover:text-content-light"
                    }`}
                  >
                    {slotLabel}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {currentlyEditingBanner && (
          <MediaUploader
            label="Gambar Slot (4:5)"
            currentAssetFilename={slideAsset}
            currentMediaType={slideMediaType}
            folder="banners"
            slotHint="promo"
            slugHint={currentlyEditingBanner.banner_id}
            onUploaded={(res) => {
              setSlideAsset(res.asset_filename);
              setSlideMediaType(res.media_type);
            }}
          />
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="dual-banner-cta"
            className="block font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted"
          >
            CTA Link (Opsional)
          </label>
          <input
            id="dual-banner-cta"
            type="text"
            value={slideCtaLink}
            onChange={(e) => setSlideCtaLink(e.target.value)}
            placeholder="/menu"
            className="w-full rounded-xl border border-content-light/15 bg-black/25 px-3.5 py-2.5 font-sans text-sm text-content-light focus:border-brand-accent focus:outline-none"
          />
        </div>
      </InlineEditModal>
    </section>
  );
}
