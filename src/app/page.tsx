import React from "react";
import { isStackedSubBanner } from "@/lib/mock-data";
import { fetchHomePageData } from "@/lib/supabase/queries";
import { HeroSection } from "@/components/home/HeroSection";
import { BannerCarousel } from "@/components/home/BannerCarousel";
import { StackedFeatureBanner } from "@/components/home/StackedFeatureBanner";
import { MenuPreviewSection } from "@/components/home/MenuPreviewSection";
import { FacilitiesSection } from "@/components/home/FacilitiesSection";
import { EditorialFooter } from "@/components/shared/EditorialFooter";

export const dynamic = "force-dynamic";

/**
 * Route "/" — Home Page (Live Supabase SSR + WYSIWYG Admin Inline Edit)
 * Follows Reference Image 1 vertical editorial sequence:
 * 1. Hero Storefront (`banner_hero_01.webp` + `brand_logo_gardu.png`)
 * 2. Promo Slide Banner Carousel (`banner_promo_01.webp` + slides)
 *    + Stacked Secondary Promo Banner directly below it (`banner_promo_02.webp`)
 * 3. Menu Preview 1:2 Split Rail (2x2 `cat_cover_*.webp` + Filter by Tags)
 * 4. Facilities 1:2 Split Rail (6 `fac_*.webp` stacked strips with fade/peek)
 * 5. Event Slide Banner Carousel (`banner_event_01.webp` + slides)
 *    + Stacked Secondary Event Banner directly below it (`banner_event_02.webp`)
 * 6. Editorial Footer (`brand_logo_gardu_bawah.png` + Open in Maps)
 */
export default async function HomePage() {
  const { brand, banners, categories, facilities } = await fetchHomePageData();

  const heroBanner = banners.find(
    (b) => b.section_slot === "hero" && b.is_active,
  );

  const allPromo = banners
    .filter((b) => b.section_slot === "promo" && b.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);
  const promoSlides = allPromo.filter((b) => !isStackedSubBanner(b));
  const promoSubBanner =
    allPromo.find((b) => isStackedSubBanner(b)) ?? promoSlides[1];

  const allEvent = banners
    .filter((b) => b.section_slot === "event" && b.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);
  const eventSlides = allEvent.filter((b) => !isStackedSubBanner(b));
  const eventSubBanner =
    allEvent.find((b) => isStackedSubBanner(b)) ?? eventSlides[1];

  return (
    <main className="min-h-screen w-full bg-brand-primary text-content-light">
      {/* 1. Full-Bleed Storefront Hero (1080x900 mobile ref) */}
      <HeroSection brand={brand} heroBanner={heroBanner} />

      {/* 2A. Promo Slide Banner Carousel (16:9 / 1080x608 ref) */}
      <BannerCarousel
        banners={promoSlides}
        ariaLabel="Promotional Campaigns"
        videoPosterAsset="banner_promo_01.webp"
      />

      {/* 2B. Stacked Secondary Banner Below Promo Slide Banner (Reference Image 1) */}
      <StackedFeatureBanner
        banner={promoSubBanner}
        ariaLabel="Featured Twin Cup Promo Banner"
      />

      {/* 3. Menu Preview (1:2 Split Rail: Vertical "Menu" + 2x2 Category Grid + Filter by Tags CTA) */}
      <MenuPreviewSection categories={categories} />

      {/* 4. Facilities (1:2 Split Rail: Vertical "Facilities" + 697x121 Stacked Strips with Fade/Peek) */}
      <FacilitiesSection facilities={facilities} />

      {/* 5A. Event Slide Banner Carousel (16:9 / 1080x608 ref) */}
      <BannerCarousel
        banners={eventSlides}
        ariaLabel="Community Events & Slow Bar Sessions"
        videoPosterAsset="banner_event_01.webp"
      />

      {/* 5B. Stacked Secondary Storefront Banner Below Event Slide Banner (Reference Image 1) */}
      <StackedFeatureBanner
        banner={eventSubBanner}
        ariaLabel="Gardu Coffee Storefront Exterior Banner"
      />

      {/* 6. Editorial Footer with Official Burnt-Orange Logotype & Smart GPS Directions */}
      <EditorialFooter brand={brand} />
    </main>
  );
}
