import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getServerAuthState } from "@/lib/supabase/queries";
import { DeveloperStudioLoader } from "@/components/dev/DeveloperStudioLoader";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Developer Control Studio",
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Exclusive Developer Studio Route (`/dev`)
 * Server-side RBAC gate: if visitor is Customer (unauthenticated) OR Admin (`role === 'admin'`),
 * immediately returns HTTP 404 via `notFound()` so `/dev` remains completely invisible.
 */
export default async function DeveloperStudioPage() {
  const auth = await getServerAuthState();

  if (!auth.isAuthenticated || auth.role !== "developer") {
    notFound();
  }

  return <DeveloperStudioLoader userEmail={auth.userEmail} />;
}
