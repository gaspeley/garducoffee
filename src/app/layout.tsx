import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/cormorant-garamond";
import "./globals.css";
import { MOCK_BRAND_CONFIG } from "@/lib/mock-data";
import { fetchBrandConfig, getServerAuthState } from "@/lib/supabase/queries";
import { AuthRoleProvider } from "@/components/admin/AuthRoleProvider";
import { AdminFloatingBar } from "@/components/admin/AdminFloatingBar";

export async function generateMetadata(): Promise<Metadata> {
  const brand = await fetchBrandConfig();
  return {
    title: `${brand.brand_name} — ${brand.tagline || "Specialty Coffee & Neighborhood Space"}`,
    description: brand.story_text,
  };
}

export const viewport: Viewport = {
  themeColor: MOCK_BRAND_CONFIG.primary_hex,
  width: "device-width",
  initialScale: 1,
};

function hexToRgbTriplet(hex: string, fallback: string): string {
  const clean = hex.trim().replace(/^#/, "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return fallback;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `${r} ${g} ${b}`;
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [brand, initialAuth] = await Promise.all([
    fetchBrandConfig(),
    getServerAuthState(),
  ]);

  const primaryHex = brand.primary_hex || MOCK_BRAND_CONFIG.primary_hex;
  const accentHex = brand.accent_hex || MOCK_BRAND_CONFIG.accent_hex;
  const surfaceHex =
    brand.surface_dark_hex || MOCK_BRAND_CONFIG.surface_dark_hex || "#1F2423";

  const brandThemeVars = {
    "--brand-primary": primaryHex,
    "--brand-accent": accentHex,
    "--surface-dark": surfaceHex,
    "--text-light": "#F4F1EA",
    "--brand-primary-rgb": hexToRgbTriplet(primaryHex, "15 61 57"),
    "--brand-accent-rgb": hexToRgbTriplet(accentHex, "223 90 40"),
    "--surface-dark-rgb": hexToRgbTriplet(surfaceHex, "31 36 35"),
    "--text-light-rgb": "244 241 234",
  } as React.CSSProperties;

  return (
    <html lang="id" style={brandThemeVars} data-scroll-behavior="smooth">
      <body className="min-h-screen bg-brand-primary font-sans text-content-light antialiased">
        <AuthRoleProvider initialAuth={initialAuth}>
          {children}
          <AdminFloatingBar />
        </AuthRoleProvider>
      </body>
    </html>
  );
}
