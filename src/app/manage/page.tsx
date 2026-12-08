import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  fetchBrandConfig,
  getServerAuthState,
} from "@/lib/supabase/queries";
import { ManageLoginForm } from "@/components/admin/ManageLoginForm";

export const metadata: Metadata = {
  title: "Manage Storefront",
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Hidden Login Route `/manage`
 * Not linked from any public navbar or footer.
 * Automatically redirects to `/` if already logged in as `admin` or `developer`.
 */
export default async function ManageLoginPage() {
  const [auth, brand] = await Promise.all([
    getServerAuthState(),
    fetchBrandConfig(),
  ]);

  if (
    auth.isAuthenticated &&
    (auth.role === "admin" || auth.role === "developer")
  ) {
    redirect("/");
  }

  return <ManageLoginForm brandName={brand.brand_name} />;
}
