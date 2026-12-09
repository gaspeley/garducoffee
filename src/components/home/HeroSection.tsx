"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { BannerMediaType, BrandConfig, HomeBanner } from "@/types/schema";
import { DEFAULT_FALLBACK_ASSET, resolveAssetUrl } from "@/lib/assets";
import { GarduLogoEmblem } from "@/components/shared/GarduLogoEmblem";
import { SmartAssetImage } from "@/components/shared/SmartAssetImage";
import { EditTriggerButton } from "@/components/admin/EditTriggerButton";
import { InlineEditModal } from "@/components/admin/InlineEditModal";
import { MediaUploader } from "@/components/admin/MediaUploader";
import { useAuthRole } from "@/components/admin/AuthRoleProvider";

interface HeroSectionProps {
  brand: BrandConfig;
  heroBanner?: HomeBanner;
}

export function HeroSection({ brand, heroBanner }: HeroSectionProps) {
  const router = useRouter();
  const { showToast } = useAuthRole();

  const [isEditing, setIsEditing] = useState(false);
  const [tagline, setTagline] = useState(brand.tagline ?? "");
  const [storyText, setStoryText] = useState(brand.story_text);
  const [heroAsset, setHeroAsset] = useState(
    heroBanner?.asset_filename ?? "banner_hero_01.webp",
  );
  const [heroMediaType, setHeroMediaType] = useState<BannerMediaType>(
    heroBanner?.media_type ?? "image",
  );
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    setTagline(brand.tagline ?? "");
    setStoryText(brand.story_text);
    setHeroAsset(heroBanner?.asset_filename ?? "banner_hero_01.webp");
    setHeroMediaType(heroBanner?.media_type ?? "image");
    setVideoFailed(false);
  }, [brand, heroBanner]);

  const heroMediaUrl = resolveAssetUrl(
    heroBanner?.asset_filename ?? "banner_hero_01.webp",
  );

  const handleOpenEdit = () => {
    setTagline(brand.tagline ?? "");
    setStoryText(brand.story_text);
    setHeroAsset(heroBanner?.asset_filename ?? "banner_hero_01.webp");
    setHeroMediaType(heroBanner?.media_type ?? "image");
    setErrorMsg(null);
    setIsEditing(true);
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMsg(null);

    try {
      const brandRes = await fetch("/api/admin/content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "brand_config",
          id: brand.id,
          payload: {
            tagline,
            story_text: storyText,
          },
        }),
      });
      const brandJson = await brandRes.json();
      if (!brandRes.ok || !brandJson.ok) {
        throw new Error(brandJson.error || "Gagal menyimpan teks Hero.");
      }

      if (
        heroBanner &&
        (heroAsset !== heroBanner.asset_filename ||
          heroMediaType !== heroBanner.media_type)
      ) {
        const bannerRes = await fetch("/api/admin/content", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            entity: "home_banners",
            id: heroBanner.banner_id,
            payload: {
              asset_filename: heroAsset,
              media_type: heroMediaType,
            },
          }),
        });
        const bannerJson = await bannerRes.json();
        if (!bannerRes.ok || !bannerJson.ok) {
          throw new Error(
            bannerJson.error || "Gagal memperbarui media Hero banner.",
          );
        }
      }

      setIsEditing(false);
      showToast("Hero Section berhasil diperbarui.");
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menyimpan perubahan.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleScrollDown = () => {
    window.scrollTo({
      top: window.innerHeight,
      behavior: "smooth",
    });
  };

  return (
    <section
      aria-label={`${brand.brand_name} Hero`}
      className="relative w-full overflow-hidden bg-surface-dark"
    >
      {/* Top-Right Admin Inline Edit Button */}
      <EditTriggerButton
        label="Edit Hero Section"
        onClick={handleOpenEdit}
        className="right-4 top-4 sm:right-6 sm:top-6"
      />

      {/* Mobile Reference Ratio 1080:900 | Responsive Editorial Desktop Height */}
      {/* Ubah wrapper tinggi menjadi h-[100dvh] */}
      <div className="relative h-[100dvh] min-h-[540px] w-full">
        {/* Full-Bleed Storefront Media */}
        {heroBanner?.media_type === "video" && !videoFailed ? (
          <video
            src={heroMediaUrl}
            poster={DEFAULT_FALLBACK_ASSET}
            autoPlay
            muted
            loop
            playsInline
            onError={() => setVideoFailed(true)}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <SmartAssetImage
            assetFilename={heroBanner?.asset_filename ?? "banner_hero_01.webp"}
            alt={heroBanner?.title || brand.brand_name}
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
        )}

        {/* Soft Editorial Bottom Dark Gradient */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-black/15 via-transparent to-black/80"
        />

        {/* Content Overlay Container */}
        <div className="relative z-10 mx-auto flex h-full w-full max-w-7xl flex-col items-center justify-evenly px-5 py-6 sm:px-8 sm:py-8 lg:px-10 lg:py-10">
          {/* 1. Top: Illustrated Gardu Coffee Official Emblem */}
          <motion.div
            initial={{ opacity: 1, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="flex flex-col items-center"
          >
            <GarduLogoEmblem
              variant="hero-emblem"
              brandName={brand.brand_name}
              logoAsset={brand.logo_asset}
            />
          </motion.div>

          {/* 2. Middle: Open Menu Button & Optional Tagline */}
          <motion.div
            initial={{ opacity: 1, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.06, ease: "easeOut" }}
            className="flex flex-col items-center gap-3"
          >
            <motion.div
              whileTap={{ scale: 0.97 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
            >
              <a
                href="/menu"
                className="rainbow-btn"
                onClick={(e) => {
                  e.preventDefault();
                  router.push("/menu");
                }}
              >
                <span
                  className="rainbow-btn__text"
                  data-text="Open Menu"
                ></span>
                <span className="rainbow-btn__layers">
                  <span className="rainbow-btn__layer"></span>
                  <span className="rainbow-btn__layer second"></span>
                  <span className="rainbow-btn__layer third"></span>
                </span>
              </a>
            </motion.div>

            {brand.tagline && (
              <span className="rounded-full bg-black/30 px-3 py-0.5 font-sans text-[10px] font-medium uppercase tracking-[0.2em] text-content-light/85 backdrop-blur-[2px] sm:text-[11px]">
                {brand.tagline}
              </span>
            )}
          </motion.div>

          {/* 3. Bottom: Story Narrative + Animated Scroll Indicator */}
          <div className="flex flex-col items-center gap-4 sm:gap-5">
            <motion.p
              initial={{ opacity: 1, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.12, ease: "easeOut" }}
              className="max-w-md text-center font-sans text-[11px] leading-relaxed tracking-[0.01em] text-content-light/90 sm:max-w-xl sm:text-xs lg:max-w-2xl lg:text-sm"
            >
              {brand.story_text}
            </motion.p>

            {/* Animasi Scroll Ke Bawah */}
            <motion.button
              type="button"
              onClick={handleScrollDown}
              aria-label="Scroll ke bawah"
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              className="group flex flex-col items-center gap-1.5 text-content-light/70 transition-colors hover:text-content-light focus:outline-none"
            >
              <span className="font-sans text-[9px] font-medium uppercase tracking-[0.25em]">
                Scroll
              </span>
              <div className="flex h-7 w-4 items-start justify-center rounded-full border border-content-light/40 p-1 transition-colors group-hover:border-content-light/80">
                <motion.span
                  animate={{ y: [0, 8, 0], opacity: [1, 0.3, 1] }}
                  transition={{
                    duration: 1.6,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="h-1.5 w-1 rounded-full bg-content-light"
                />
              </div>
            </motion.button>
          </div>
        </div>
      </div>

      {/* Instagram-Style Inline Edit Modal for Hero */}
      <InlineEditModal
        isOpen={isEditing}
        title="Edit Hero Section"
        subtitle="Perbarui foto/video utama kedai, tagline, dan cerita singkat brand"
        isSaving={isSaving}
        errorMessage={errorMsg}
        onClose={() => setIsEditing(false)}
        onSubmit={handleSave}
      >
        {heroBanner && (
          <MediaUploader
            label="Gambar / Video Hero"
            currentAssetFilename={heroAsset}
            currentMediaType={heroMediaType}
            folder="banners"
            slotHint="hero"
            slugHint={brand.brand_name}
            allowVideo
            onUploaded={(res) => {
              setHeroAsset(res.asset_filename);
              setHeroMediaType(res.media_type);
            }}
          />
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="hero-tagline"
            className="block font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted"
          >
            Tagline Singkat (Opsional)
          </label>
          <input
            id="hero-tagline"
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Kosongkan agar bersih seperti referensi"
            className="w-full rounded-xl border border-content-light/15 bg-black/25 px-3.5 py-2.5 font-sans text-sm text-content-light focus:border-brand-accent focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="hero-story"
            className="block font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted"
          >
            Narasi Cerita Brand (2–3 Baris)
          </label>
          <textarea
            id="hero-story"
            rows={3}
            required
            value={storyText}
            onChange={(e) => setStoryText(e.target.value)}
            className="w-full rounded-xl border border-content-light/15 bg-black/25 px-3.5 py-2.5 font-sans text-sm leading-relaxed text-content-light focus:border-brand-accent focus:outline-none"
          />
        </div>
      </InlineEditModal>
    </section>
  );
}
