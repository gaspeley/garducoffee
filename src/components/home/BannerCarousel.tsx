"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "framer-motion";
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
const TACTILE_SPRING = {
  type: "spring" as const,
  stiffness: 400,
  damping: 25,
};

export function BannerCarousel({
  banners,
  ariaLabel,
  videoPosterAsset,
}: BannerCarouselProps) {
  const router = useRouter();
  const { showToast } = useAuthRole();
  const shouldReduceMotion = useReducedMotion();

  const activeBanners = useMemo(
    () =>
      banners
        .filter((b) => b.is_active)
        .sort((a, b) => a.sort_order - b.sort_order),
    [banners],
  );
  const bannerCount = activeBanners.length;

  const trackRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const isProgrammaticScrollRef = useRef(false);
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedVideos, setFailedVideos] = useState<Record<string, boolean>>({});
  const [isHovered, setIsHovered] = useState(false);
  const [isTouching, setIsTouching] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);

  // 60fps compositor-driven progress (0 -> 1) synchronized with autoplay
  const progress = useMotionValue(0);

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

  const safeActiveIndex =
    bannerCount > 0 ? Math.max(0, Math.min(activeIndex, bannerCount - 1)) : 0;
  const currentActiveSlide =
    bannerCount > 0 ? activeBanners[safeActiveIndex] : undefined;
  const activeSlideKey = `${safeActiveIndex}:${currentActiveSlide?.banner_id ?? ""}`;

  const safeActiveIndexRef = useRef(safeActiveIndex);
  const isTouchingRef = useRef(isTouching);
  const prevSlideKeyRef = useRef(activeSlideKey);

  useEffect(() => {
    safeActiveIndexRef.current = safeActiveIndex;
  }, [safeActiveIndex]);

  useEffect(() => {
    isTouchingRef.current = isTouching;
  }, [isTouching]);

  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    };
  }, []);

  // Clamp activeIndex & align track scrollLeft if active banners shrink dynamically
  useEffect(() => {
    if (bannerCount === 0) {
      if (activeIndex !== 0) setActiveIndex(0);
      progress.set(0);
      return;
    }

    if (activeIndex >= bannerCount) {
      const clamped = bannerCount - 1;
      setActiveIndex(clamped);
      progress.set(0);

      const track = trackRef.current;
      if (track && track.clientWidth > 0) {
        isProgrammaticScrollRef.current = true;
        if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
        track.scrollTo({
          left: clamped * track.clientWidth,
          behavior: "auto",
        });
        scrollTimeoutRef.current = setTimeout(() => {
          isProgrammaticScrollRef.current = false;
        }, 100);
      }
    }
  }, [activeIndex, bannerCount, progress]);

  // Pause autoplay & progress fill cleanly when browser tab is hidden
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabHidden(document.hidden);
    };
    handleVisibilityChange();
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  // Keep slide aligned on responsive container resize
  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      if (isTouchingRef.current || track.clientWidth === 0) return;
      isProgrammaticScrollRef.current = true;
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
      track.scrollTo({
        left: safeActiveIndexRef.current * track.clientWidth,
        behavior: "auto",
      });
      scrollTimeoutRef.current = setTimeout(() => {
        isProgrammaticScrollRef.current = false;
      }, 80);
    });

    observer.observe(track);
    return () => observer.disconnect();
  }, [bannerCount]);

  const handleScroll = useCallback(() => {
    if (isProgrammaticScrollRef.current) return;
    const track = trackRef.current;
    if (!track || track.clientWidth === 0 || bannerCount === 0) return;
    const rawIndex = Math.round(track.scrollLeft / track.clientWidth);
    const clampedIndex = Math.max(0, Math.min(rawIndex, bannerCount - 1));
    if (clampedIndex !== safeActiveIndexRef.current) {
      progress.set(0);
      setActiveIndex(clampedIndex);
    }
  }, [bannerCount, progress]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    track.addEventListener("scroll", handleScroll, { passive: true });
    return () => track.removeEventListener("scroll", handleScroll);
  }, [handleScroll, bannerCount]);

  const scrollToSlide = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track || bannerCount === 0) return;
      const wrapped = ((index % bannerCount) + bannerCount) % bannerCount;

      isProgrammaticScrollRef.current = true;
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);

      if (wrapped !== safeActiveIndexRef.current) {
        progress.set(0);
        setActiveIndex(wrapped);
      }

      track.scrollTo({
        left: wrapped * track.clientWidth,
        behavior: shouldReduceMotion ? "auto" : "smooth",
      });

      scrollTimeoutRef.current = setTimeout(
        () => {
          isProgrammaticScrollRef.current = false;
        },
        shouldReduceMotion ? 100 : 650,
      );
    },
    [bannerCount, progress, shouldReduceMotion],
  );

  const isAutoplayPaused =
    isHovered || isTouching || Boolean(editingSlide) || isTabHidden;

  // Single-source-of-truth 3s progress fill & synchronized slide advance
  useEffect(() => {
    if (prevSlideKeyRef.current !== activeSlideKey) {
      prevSlideKeyRef.current = activeSlideKey;
      progress.set(0);
    }

    if (bannerCount <= 1) {
      progress.set(0);
      return;
    }

    if (isAutoplayPaused) {
      return;
    }

    let cancelled = false;
    const currentProgress = Math.max(0, Math.min(1, progress.get()));
    const remainingMs = (1 - currentProgress) * AUTOPLAY_INTERVAL_MS;

    if (remainingMs <= 16) {
      scrollToSlide(safeActiveIndex + 1);
      return;
    }

    const controls = animate(progress, [currentProgress, 1], {
      duration: remainingMs / 1000,
      ease: "linear",
      onComplete: () => {
        if (!cancelled) {
          scrollToSlide(safeActiveIndex + 1);
        }
      },
    });

    return () => {
      cancelled = true;
      controls.stop();
    };
  }, [
    activeSlideKey,
    bannerCount,
    safeActiveIndex,
    isAutoplayPaused,
    progress,
    scrollToSlide,
  ]);

  if (bannerCount === 0) return null;

  const posterUrl = videoPosterAsset
    ? resolveAssetUrl(videoPosterAsset)
    : DEFAULT_FALLBACK_ASSET;

  const handleOpenSlideEdit = () => {
    if (!currentActiveSlide) return;
    setIsTouching(false);
    setEditingSlide(currentActiveSlide);
    setSlideAsset(currentActiveSlide.asset_filename);
    setSlideMediaType(currentActiveSlide.media_type);
    setSlideTitle(currentActiveSlide.title ?? "");
    setSlideSubtitle(currentActiveSlide.subtitle ?? "");
    setSlideCtaLink(currentActiveSlide.cta_link ?? "");
    setErrorMsg(null);
  };

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number,
  ) => {
    if (bannerCount <= 1) return;
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") {
      nextIdx = (idx + 1) % bannerCount;
    } else if (e.key === "ArrowLeft") {
      nextIdx = (idx - 1 + bannerCount) % bannerCount;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = bannerCount - 1;
    }
    if (nextIdx !== null) {
      e.preventDefault();
      scrollToSlide(nextIdx);
      tabRefs.current[nextIdx]?.focus();
    }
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
    <>
      <section
        aria-label={ariaLabel}
        onPointerEnter={(e) => {
          if (e.pointerType !== "touch") setIsHovered(true);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== "touch") setIsHovered(false);
        }}
        onTouchStart={() => setIsTouching(true)}
        onTouchEnd={() => setIsTouching(false)}
        onTouchCancel={() => setIsTouching(false)}
        className="relative w-full overflow-hidden bg-brand-primary"
      >
        {/* Full-bleed edge-to-edge layout matching the hero section */}
        <div className="group relative w-full overflow-hidden bg-surface-dark">
          {/* Top-Right Admin Inline Edit Trigger for Currently Active Slide */}
          <EditTriggerButton
            label={`Edit slide banner ${safeActiveIndex + 1}`}
            onClick={handleOpenSlideEdit}
            className="right-3 top-3 sm:right-4 sm:top-4"
          />

          {/* Scroll-Snap Mandatory Track */}
          <div
            ref={trackRef}
            onPointerDown={() => {
              isProgrammaticScrollRef.current = false;
              if (scrollTimeoutRef.current)
                clearTimeout(scrollTimeoutRef.current);
            }}
            onWheel={() => {
              isProgrammaticScrollRef.current = false;
              if (scrollTimeoutRef.current)
                clearTimeout(scrollTimeoutRef.current);
            }}
            className="no-scrollbar flex w-full snap-x snap-mandatory overflow-x-auto scroll-smooth"
          >
            {activeBanners.map((banner, idx) => {
              const mediaUrl = resolveAssetUrl(banner.asset_filename);
              const isCurrent = idx === safeActiveIndex;

              const hasCaption = Boolean(banner.title || banner.subtitle);

              const slideInner = (
                <div className="relative aspect-banner-wide w-full overflow-hidden">
                  {/* Media Layer with subtle Ken Burns zoom & depth transition */}
                  <motion.div
                    initial={false}
                    animate={{
                      scale: isCurrent || shouldReduceMotion ? 1 : 1.07,
                      opacity: isCurrent ? 1 : 0.72,
                    }}
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : {
                            scale: { duration: 3.4, ease: "easeOut" },
                            opacity: { duration: 0.65, ease: EDITORIAL_EASE },
                          }
                    }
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
                        className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                      />
                    )}
                  </motion.div>

                  {/* Subtle Bottom Vignette (light for pure visual banners, deeper only when text caption exists) */}
                  {(hasCaption || bannerCount > 1) && (
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 bg-gradient-to-t ${
                        hasCaption
                          ? "from-black/75 via-black/15 to-transparent"
                          : "from-black/25 via-transparent to-transparent"
                      }`}
                    />
                  )}

                  {/* Staggered Editorial Title & Subtitle */}
                  {(banner.title || banner.subtitle) && (
                    <div className="pointer-events-none absolute inset-x-0 bottom-10 mx-auto flex max-w-7xl items-end justify-between gap-4 px-5 sm:bottom-12 sm:px-8 lg:px-10">
                      <div className="min-w-0 max-w-lg space-y-1.5">
                        {banner.title && (
                          <motion.p
                            initial={false}
                            animate={{
                              opacity: isCurrent ? 1 : 0,
                              y: isCurrent || shouldReduceMotion ? 0 : 18,
                            }}
                            transition={
                              shouldReduceMotion
                                ? { duration: 0 }
                                : {
                                    duration: 0.6,
                                    delay: isCurrent ? 0.12 : 0,
                                    ease: EDITORIAL_EASE,
                                  }
                            }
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
                              y: isCurrent || shouldReduceMotion ? 0 : 14,
                            }}
                            transition={
                              shouldReduceMotion
                                ? { duration: 0 }
                                : {
                                    duration: 0.6,
                                    delay: isCurrent ? 0.22 : 0,
                                    ease: EDITORIAL_EASE,
                                  }
                            }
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
                            scale: isCurrent || shouldReduceMotion ? 1 : 0.92,
                          }}
                          transition={
                            shouldReduceMotion
                              ? { duration: 0 }
                              : {
                                  duration: 0.45,
                                  delay: isCurrent ? 0.25 : 0,
                                  ease: EDITORIAL_EASE,
                                }
                          }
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
          {bannerCount > 1 && (
            <>
              <motion.button
                type="button"
                whileHover={shouldReduceMotion ? undefined : { scale: 1.06 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.92 }}
                transition={TACTILE_SPRING}
                onClick={() => scrollToSlide(safeActiveIndex - 1)}
                aria-label="Previous slide"
                className="absolute left-4 top-1/2 hidden h-9 w-9 -translate-y-1/2 touch-manipulation items-center justify-center rounded-full border border-content-light/25 bg-black/45 text-content-light opacity-0 backdrop-blur-sm transition-[opacity,background-color,border-color] duration-300 hover:border-brand-accent hover:bg-brand-accent focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-content-light/85 group-hover:opacity-100 lg:flex"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </motion.button>
              <motion.button
                type="button"
                whileHover={shouldReduceMotion ? undefined : { scale: 1.06 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.92 }}
                transition={TACTILE_SPRING}
                onClick={() => scrollToSlide(safeActiveIndex + 1)}
                aria-label="Next slide"
                className="absolute right-4 top-1/2 hidden h-9 w-9 -translate-y-1/2 touch-manipulation items-center justify-center rounded-full border border-content-light/25 bg-black/45 text-content-light opacity-0 backdrop-blur-sm transition-[opacity,background-color,border-color] duration-300 hover:border-brand-accent hover:bg-brand-accent focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-content-light/85 group-hover:opacity-100 lg:flex"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </motion.button>
            </>
          )}

          {/* Minimalist Pagination Dots with 3s Progress Fill */}
          {bannerCount > 1 && (
            <div
              role="tablist"
              aria-label={`${ariaLabel} pagination`}
              className="absolute inset-x-0 bottom-3 z-10 flex items-center justify-center gap-1 sm:bottom-4"
            >
              {activeBanners.map((banner, idx) => {
                const isActive = idx === safeActiveIndex;
                return (
                  <motion.button
                    key={banner.banner_id}
                    ref={(el) => {
                      tabRefs.current[idx] = el;
                    }}
                    type="button"
                    role="tab"
                    tabIndex={isActive ? 0 : -1}
                    aria-selected={isActive}
                    aria-label={`Go to slide ${idx + 1} of ${bannerCount}`}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.92 }}
                    transition={TACTILE_SPRING}
                    onClick={() => scrollToSlide(idx)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className="group/dot relative flex h-7 touch-manipulation items-center justify-center rounded-full px-1.5 before:absolute before:-inset-x-1 before:-inset-y-1.5 before:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-content-light/85"
                  >
                    <span
                      className={`relative block h-1.5 overflow-hidden rounded-full transition-[width,background-color] duration-300 ease-out motion-reduce:transition-none ${
                        isActive
                          ? "w-7 bg-content-light/25 sm:w-8"
                          : "w-1.5 bg-content-light/40 group-hover/dot:bg-content-light/75"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          aria-hidden="true"
                          style={{
                            scaleX: progress,
                            transformOrigin: "left center",
                          }}
                          className="absolute inset-0 rounded-full bg-content-light will-change-transform"
                        />
                      )}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Inline Edit Modal for Active Banner Slide */}
      <InlineEditModal
        isOpen={Boolean(editingSlide)}
        title={`Edit Banner Slide #${safeActiveIndex + 1}`}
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
    </>
  );
}
