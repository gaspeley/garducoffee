import React from "react";
import { resolveHomepageBannerLayout } from "@/lib/mock-data";
import { fetchHomePageData } from "@/lib/supabase/queries";
import { HeroSection } from "@/components/home/HeroSection";
import { BannerCarousel } from "@/components/home/BannerCarousel";
import { StackedFeatureBanner } from "@/components/home/StackedFeatureBanner";
import { DualAlternatingBanner } from "@/components/home/DualAlternatingBanner";
import { MenuPreviewSection } from "@/components/home/MenuPreviewSection";
import { FacilitiesSection } from "@/components/home/FacilitiesSection";
import { EditorialFooter } from "@/components/shared/EditorialFooter";

export const dynamic = "force-dynamic";

/**
 * Route "/" — Home Page (Mobile Phone & Web Desktop per Gambar02 & Video02)
 * 1. Hero (`banner_hero_01.webp` with subtle Gaussian blur, fullscreen phone / full landscape desktop)
 * 2. Row 2 Single Image Banner (`banner_pertama.webp`)
 * 3. Row 3 Dual-Column Alternating Banner (`banner_promo_slide_01..04.webp`, mobile 4:5x2 / desktop 16:9÷2)
 * 4. Row 4 Single Image Banner (`banner_terakhir.webp`)
 * 5. Row 5 Promo Slide Carousel (`banner_promo_01.webp` & `banner_promo_02.webp`)
 * 6. Menu Preview 1:2 Split Rail (2x2 `cat_cover_*.webp` + visible `Filter by Tags` button)
 * 7. Facilities 1:2 Split Rail (6 `fac_*.webp` stacked strips with fade/peek)
 * 8. Event Slide Carousel (`banner_event_01.webp` & `banner_event_02.webp`)
 * 9. Ending Single Image Banner (`banner_ending.webp`)
 * 10. Editorial Footer (`brand_logo_gardu_bawah.png` + Open in Maps)
 */
export default async function HomePage() {
  const { brand, banners, categories, facilities } = await fetchHomePageData();

  const {
    heroBanner,
    singlePertama,
    dualLeftSlides,
    dualRightSlides,
    singleTerakhir,
    promoSlides,
    eventSlides,
    singleEnding,
  } = resolveHomepageBannerLayout(banners);

  return (
    <main className="min-h-screen w-full bg-brand-primary text-content-light">
      {/* 1. Hero Storefront with Subtle Gaussian Blur */}
      <HeroSection brand={brand} heroBanner={heroBanner} />

      {/* 2. Single Image Banner 1 (`banner_pertama.webp`) */}
      <StackedFeatureBanner
        banner={singlePertama}
        ariaLabel="Gardu Coffee Courtyard Welcome Banner"
      />

      {/* 3. Dual-Column Alternating Banner (`banner_promo_slide_01..04.webp` — Video02) */}
      <DualAlternatingBanner
        leftSlides={dualLeftSlides}
        rightSlides={dualRightSlides}
        ariaLabel="Gardu Coffee Moments Dual Showcase"
      />

      {/* 4. Single Image Banner 2 (`banner_terakhir.webp`) */}
      <StackedFeatureBanner
        banner={singleTerakhir}
        ariaLabel="Gardu Coffee Barista Craft Banner"
      />

      {/* 5. Promo Slide Carousel (`banner_promo_01.webp` & `banner_promo_02.webp`) */}
      <BannerCarousel
        banners={promoSlides}
        ariaLabel="Promotional Campaigns"
        videoPosterAsset="banner_promo_01.webp"
      />

      {/* 6. Menu Preview (1:2 Split Rail: Vertical "Menu" + 2x2 Category Grid + Visible Filter by Tags CTA) */}
      <MenuPreviewSection categories={categories} />

      {/* 7. Facilities (1:2 Split Rail: Vertical "Facilities" + Stacked Strips with Fade/Peek) */}
      <FacilitiesSection facilities={facilities} />

      {/* 8. Event Slide Carousel (`banner_event_01.webp` & `banner_event_02.webp`) */}
      <BannerCarousel
        banners={eventSlides}
        ariaLabel="Community Events & Slow Bar Sessions"
        videoPosterAsset="banner_event_01.webp"
      />

      {/* 9. Ending Single Image Banner (`banner_ending.webp`) */}
      <StackedFeatureBanner
        banner={singleEnding}
        ariaLabel="Gardu Coffee Storefront Dusk Banner"
      />

      {/* 10. Editorial Footer with Official Burnt-Orange Logotype & Smart GPS Directions */}
      <EditorialFooter brand={brand} />
    </main>
  );
}
