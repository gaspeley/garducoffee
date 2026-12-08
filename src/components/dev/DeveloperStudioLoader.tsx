"use client";

import React from "react";
import dynamic from "next/dynamic";

const DeveloperStudioClient = dynamic(
  () => import("./DeveloperStudioClient"),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-screen items-center justify-center bg-[#141615] font-serif text-lg tracking-widest text-content-light/75">
        Memuat Developer Control Studio...
      </div>
    ),
  }
);

export function DeveloperStudioLoader({
  userEmail,
}: {
  userEmail: string | null;
}) {
  return <DeveloperStudioClient userEmail={userEmail} />;
}
