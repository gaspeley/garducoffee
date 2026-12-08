import React, { Suspense } from "react";
import type { Metadata } from "next";
import {
  fetchBrandConfig,
  fetchMenuPageData,
} from "@/lib/supabase/queries";
import { MenuCatalogClient } from "@/components/menu/MenuCatalogClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const brand = await fetchBrandConfig();
  return {
    title: `Menu — ${brand.brand_name}`,
    description: `Jelajahi katalog menu kopi, minuman non-kopi, makanan hangat, dan kudapan musiman ${brand.brand_name}.`,
  };
}

/**
 * Route "/menu" — Digital QR Menu Page (Live Supabase SSR + WYSIWYG Admin Inline Edit)
 */
export default async function MenuPage() {
  const { brand, categories, items, tagsMaster } = await fetchMenuPageData();

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-brand-primary text-content-light">
          <span className="font-serif text-lg tracking-widest text-content-light/80">
            Menyiapkan Buku Menu...
          </span>
        </div>
      }
    >
      <MenuCatalogClient
        brand={brand}
        categories={categories}
        items={items}
        tagsMaster={tagsMaster}
      />
    </Suspense>
  );
}
