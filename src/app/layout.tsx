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

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [brand, initialAuth] = await Promise.all([
    fetchBrandConfig(),
    getServerAuthState(),
  ]);

  const brandThemeVars = {
    "--brand-primary": brand.primary_hex || MOCK_BRAND_CONFIG.primary_hex,
    "--brand-accent": brand.accent_hex || MOCK_BRAND_CONFIG.accent_hex,
    "--surface-dark":
      brand.surface_dark_hex || MOCK_BRAND_CONFIG.surface_dark_hex || "#232323",
    "--text-light": "#F5F2EB",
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
