"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { BannerMediaType, HomeBanner } from "@/types/schema";
import { DEFAULT_FALLBACK_ASSET, resolveAssetUrl } from "@/lib/assets";
import { SmartAssetImage } from "@/components/shared/SmartAssetImage";
import { EditTriggerButton } from "@/components/admin/EditTriggerButton";
import { InlineEditModal } from "@/components/admin/InlineEditModal";
import { MediaUploader } from "@/components/admin/MediaUploader";
import { useAuthRole } from "@/components/admin/AuthRoleProvider";

interface BannerCarouselProps {
  banners: HomeBanner[];
  ariaLabel: string;
  /** Optional fallback poster image when a slide uses media_type === "video" */
  videoPosterAsset?: string;
}

const AUTOPLAY_INTERVAL_MS = 3000;

const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function BannerCarousel({
  banners,
  ariaLabel,
  videoPosterAsset,
}: BannerCarouselProps) {
  const router = useRouter();
  const { showToast } = useAuthRole();

  const activeBanners = banners
    .filter((b) => b.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);

  const trackRef = useRef<HTMLDivElement>(null);
  const isProgrammaticScrollRef = useRef(false);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedVideos, setFailedVideos] = useState<Record<string, boolean>>({});
  const [isPaused, setIsPaused] = useState(false);

  // Inline Edit Modal State for Currently Active Slide
  const [editingSlide, setEditingSlide] = useState<HomeBanner | null>(null);
  const [slideAsset, setSlideAsset] = useState("");
  const [slideMediaType, setSlideMediaType] =
    useState<BannerMediaType>("image");
  const [slideTitle, setSlideTitle] = useState("");
  const [slideSubtitle, setSlideSubtitle] = useState("");
  const [slideCtaLink, setSlideCtaLink] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleScroll = useCallback(() => {
    if (isProgrammaticScrollRef.current) return;
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    const index = Math.round(track.scrollLeft / track.clientWidth);
    setActiveIndex(Math.max(0, Math.min(index, activeBanners.length - 1)));
  }, [activeBanners.length]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    track.addEventListener("scroll", handleScroll, { passive: true });
    return () => track.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  const scrollToSlide = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track || activeBanners.length === 0) return;
      const wrapped =
        ((index % activeBanners.length) + activeBanners.length) %
        activeBanners.length;

      isProgrammaticScrollRef.current = true;
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);

      setActiveIndex(wrapped);
      track.scrollTo({
        left: wrapped * track.clientWidth,
        behavior: "smooth",
      });

      scrollTimeoutRef.current = setTimeout(() => {
        isProgrammaticScrollRef.current = false;
      }, 600);
    },
    [activeBanners.length],
  );

  // 3-second Autoslide (pauses on hover, touch, or when edit modal is open)
  useEffect(() => {
    if (activeBanners.length <= 1 || isPaused || Boolean(editingSlide)) return;

    const timer = window.setInterval(() => {
      scrollToSlide(activeIndex + 1);
    }, AUTOPLAY_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [
    activeBanners.length,
    activeIndex,
    isPaused,
    editingSlide,
    scrollToSlide,
  ]);

  if (activeBanners.length === 0) return null;

  const posterUrl = videoPosterAsset
    ? resolveAssetUrl(videoPosterAsset)
    : DEFAULT_FALLBACK_ASSET;

  const currentActiveSlide =
    activeBanners[Math.min(activeIndex, activeBanners.length - 1)];

  const handleOpenSlideEdit = () => {
    if (!currentActiveSlide) return;
    setEditingSlide(currentActiveSlide);
    setSlideAsset(currentActiveSlide.asset_filename);
    setSlideMediaType(currentActiveSlide.media_type);
    setSlideTitle(currentActiveSlide.title ?? "");
    setSlideSubtitle(currentActiveSlide.subtitle ?? "");
    setSlideCtaLink(currentActiveSlide.cta_link ?? "");
    setErrorMsg(null);
  };

  const handleSaveSlide = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingSlide) return;

    setIsSaving(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/admin/content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "home_banners",
          id: editingSlide.banner_id,
          payload: {
            asset_filename: slideAsset,
            media_type: slideMediaType,
            title: slideTitle,
            subtitle: slideSubtitle,
            cta_link: slideCtaLink,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Gagal menyimpan perubahan banner.");
      }

      setEditingSlide(null);
      showToast("Slide banner berhasil diperbarui.");
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menyimpan banner.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section
      aria-label={ariaLabel}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
      className="relative w-full overflow-hidden bg-brand-primary"
    >
      {/* Full-bleed edge-to-edge layout matching the hero section */}
      <div className="group relative w-full overflow-hidden bg-surface-dark">
        {/* Top-Right Admin Inline Edit Trigger for Currently Active Slide */}
        <EditTriggerButton
          label={`Edit slide banner ${activeIndex + 1}`}
          onClick={handleOpenSlideEdit}
          className="right-3 top-3 sm:right-4 sm:top-4"
        />

        {/* Scroll-Snap Mandatory Track */}
        <div
          ref={trackRef}
          className="no-scrollbar flex w-full snap-x snap-mandatory overflow-x-auto scroll-smooth"
        >
          {activeBanners.map((banner, idx) => {
            const mediaUrl = resolveAssetUrl(banner.asset_filename);
            const isCurrent = idx === activeIndex;

            const slideInner = (
              <div className="relative h-[100dvh] min-h-[480px] w-full overflow-hidden">
                {/* Media Layer with subtle Ken Burns zoom & depth transition */}
                <motion.div
                  initial={false}
                  animate={{
                    scale: isCurrent ? 1 : 1.07,
                    opacity: isCurrent ? 1 : 0.72,
                  }}
                  transition={{
                    scale: { duration: 3.4, ease: "easeOut" },
                    opacity: { duration: 0.65, ease: EDITORIAL_EASE },
                  }}
                  className="relative h-full w-full will-change-transform"
                >
                  {banner.media_type === "video" &&
                  !failedVideos[banner.banner_id] ? (
                    <video
                      src={mediaUrl}
                      poster={posterUrl}
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      onError={() =>
                        setFailedVideos((prev) => ({
                          ...prev,
                          [banner.banner_id]: true,
                        }))
                      }
                      className="h-full w-full object-cover object-center"
                    />
                  ) : (
                    <SmartAssetImage
                      assetFilename={
                        banner.media_type === "video"
                          ? videoPosterAsset || banner.asset_filename
                          : banner.asset_filename
                      }
                      alt={banner.title || ariaLabel}
                      fill
                      priority={idx === 0}
                      sizes="100vw"
                      className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.02]"
                    />
                  )}
                </motion.div>

                {/* Subtle Bottom Vignette for Caption & Pagination Dots Contrast */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent"
                />

                {/* Staggered Editorial Title & Subtitle */}
                {(banner.title || banner.subtitle) && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-10 mx-auto flex max-w-7xl items-end justify-between gap-4 px-5 sm:bottom-12 sm:px-8 lg:px-10">
                    <div className="min-w-0 max-w-lg space-y-1.5">
                      {banner.title && (
                        <motion.p
                          initial={false}
                          animate={{
                            opacity: isCurrent ? 1 : 0,
                            y: isCurrent ? 0 : 18,
                          }}
                          transition={{
                            duration: 0.6,
                            delay: isCurrent ? 0.12 : 0,
                            ease: EDITORIAL_EASE,
                          }}
                          className="font-sans text-sm font-semibold tracking-wide text-content-light/95 sm:text-base lg:text-lg"
                        >
                          {banner.title}
                        </motion.p>
                      )}
                      {banner.subtitle && (
                        <motion.p
                          initial={false}
                          animate={{
                            opacity: isCurrent ? 1 : 0,
                            y: isCurrent ? 0 : 14,
                          }}
                          transition={{
                            duration: 0.6,
                            delay: isCurrent ? 0.22 : 0,
                            ease: EDITORIAL_EASE,
                          }}
                          className="min-w-0 line-clamp-2 font-sans text-xs text-content-light/80 sm:text-sm"
                        >
                          {banner.subtitle}
                        </motion.p>
                      )}
                    </div>
                    {banner.media_type === "video" && (
                      <motion.span
                        initial={false}
                        animate={{
                          opacity: isCurrent ? 1 : 0,
                          scale: isCurrent ? 1 : 0.92,
                        }}
                        transition={{
                          duration: 0.45,
                          delay: isCurrent ? 0.25 : 0,
                          ease: EDITORIAL_EASE,
                        }}
                        className="hidden shrink-0 rounded-full border border-content-light/30 bg-black/35 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.16em] text-content-light/85 sm:inline-block"
                      >
                        Film
                      </motion.span>
                    )}
                  </div>
                )}
              </div>
            );

            return (
              <div
                key={banner.banner_id}
                className="w-full shrink-0 snap-center"
              >
                {banner.cta_link ? (
                  <Link href={banner.cta_link} className="block w-full">
                    {slideInner}
                  </Link>
                ) : (
                  slideInner
                )}
              </div>
            );
          })}
        </div>

        {/* Desktop Editorial Prev/Next Controls */}
        {activeBanners.length > 1 && (
          <>
            <motion.button
              type="button"
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => scrollToSlide(activeIndex - 1)}
              aria-label="Previous slide"
              className="absolute left-4 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-content-light/25 bg-black/45 text-content-light opacity-0 backdrop-blur-sm transition-all duration-300 hover:border-brand-accent hover:bg-brand-accent group-hover:opacity-100 lg:flex"
            >
              <ChevronLeft className="h-4 w-4" />
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => scrollToSlide(activeIndex + 1)}
              aria-label="Next slide"
              className="absolute right-4 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-content-light/25 bg-black/45 text-content-light opacity-0 backdrop-blur-sm transition-all duration-300 hover:border-brand-accent hover:bg-brand-accent group-hover:opacity-100 lg:flex"
            >
              <ChevronRight className="h-4 w-4" />
            </motion.button>
          </>
        )}

        {/* Minimalist Pagination Dots with 3s Progress Fill */}
        {activeBanners.length > 1 && (
          <div
            role="tablist"
            aria-label={`${ariaLabel} pagination`}
            className="absolute inset-x-0 bottom-3 z-10 flex items-center justify-center gap-2 sm:bottom-4"
          >
            {activeBanners.map((banner, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={banner.banner_id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Go to slide ${idx + 1}`}
                  onClick={() => scrollToSlide(idx)}
                  className="flex min-h-9 min-w-9 items-center justify-center rounded-full"
                >
                  <span
                    className={`relative h-1.5 overflow-hidden rounded-full transition-all duration-500 ease-out ${
                      isActive
                        ? "w-7 bg-content-light/30"
                        : "w-1.5 bg-content-light/45 hover:bg-content-light/75"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        key={`${banner.banner_id}-${activeIndex}`}
                        initial={{ scaleX: 0 }}
                        animate={{
                          scaleX: isPaused || Boolean(editingSlide) ? 0 : 1,
                        }}
                        transition={{
                          duration:
                            isPaused || Boolean(editingSlide)
                              ? 0
                              : AUTOPLAY_INTERVAL_MS / 1000,
                          ease: "linear",
                        }}
                        style={{ transformOrigin: "left center" }}
                        className="absolute inset-0 rounded-full bg-content-light"
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Inline Edit Modal for Active Banner Slide */}
      <InlineEditModal
        isOpen={Boolean(editingSlide)}
        title={`Edit Banner Slide #${activeIndex + 1}`}
        subtitle="Perbarui media gambar/video 16:9, judul, subjudul, dan tautan tujuan"
        isSaving={isSaving}
        errorMessage={errorMsg}
        onClose={() => setEditingSlide(null)}
        onSubmit={handleSaveSlide}
      >
        {editingSlide && (
          <MediaUploader
            label="Media Slide (16:9)"
            currentAssetFilename={slideAsset}
            currentMediaType={slideMediaType}
            folder="banners"
            slotHint={editingSlide.section_slot}
            slugHint={slideTitle || editingSlide.banner_id}
            allowVideo
            onUploaded={(res) => {
              setSlideAsset(res.asset_filename);
              setSlideMediaType(res.media_type);
            }}
          />
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="banner-title"
            className="block font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted"
          >
            Judul Banner
          </label>
          <input
            id="banner-title"
            type="text"
            value={slideTitle}
            onChange={(e) => setSlideTitle(e.target.value)}
            placeholder="Morning Pour — Twin Iced Latte Bundle"
            className="w-full rounded-xl border border-content-light/15 bg-black/25 px-3.5 py-2.5 font-sans text-sm text-content-light focus:border-brand-accent focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="banner-subtitle"
            className="block font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted"
          >
            Subjudul
          </label>
          <input
            id="banner-subtitle"
            type="text"
            value={slideSubtitle}
            onChange={(e) => setSlideSubtitle(e.target.value)}
            placeholder="Nikmati paket berdua setiap pukul 08.00–11.00 WIB"
            className="w-full rounded-xl border border-content-light/15 bg-black/25 px-3.5 py-2.5 font-sans text-sm text-content-light focus:border-brand-accent focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="banner-cta"
            className="block font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted"
          >
            CTA Link (Opsional)
          </label>
          <input
            id="banner-cta"
            type="text"
            value={slideCtaLink}
            onChange={(e) => setSlideCtaLink(e.target.value)}
            placeholder="/menu#cat-coffee"
            className="w-full rounded-xl border border-content-light/15 bg-black/25 px-3.5 py-2.5 font-sans text-sm text-content-light focus:border-brand-accent focus:outline-none"
          />
        </div>
      </InlineEditModal>
    </section>
  );
}
