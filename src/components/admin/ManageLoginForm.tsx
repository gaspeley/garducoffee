"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { GarduLogoEmblem } from "@/components/shared/GarduLogoEmblem";
import { useAuthRole } from "./AuthRoleProvider";

interface ManageLoginFormProps {
  brandName: string;
}

export function ManageLoginForm({ brandName }: ManageLoginFormProps) {
  const router = useRouter();
  const { refreshRole, setEditMode, showToast } = useAuthRole();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setErrorMessage("Email atau kata sandi tidak sesuai.");
        setIsSubmitting(false);
        return;
      }

      // Verify user role in `public.user_profiles` (`admin` or `developer`)
      const snapshot = await refreshRole();
      if (
        !snapshot.isAuthenticated ||
        (snapshot.role !== "admin" && snapshot.role !== "developer")
      ) {
        await supabase.auth.signOut();
        setErrorMessage(
          "Akun ini belum memiliki akses Admin pada tabel user_profiles.",
        );
        setIsSubmitting(false);
        return;
      }

      setEditMode(true);
      showToast("Mode Edit WYSIWYG aktif.");
      router.replace("/");
      router.refresh();
    } catch {
      setErrorMessage("Terjadi kendala jaringan saat memproses login.");
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-brand-primary px-4 py-8 text-content-light sm:px-6 sm:py-12 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-full max-w-[360px] rounded-2xl border border-content-light/12 bg-surface-dark p-5 shadow-xl sm:max-w-md sm:rounded-3xl sm:p-8 lg:p-9"
      >
        {/* Header Brand Wordmark */}
        <div className="flex flex-col items-start space-y-2.5 sm:space-y-3">
          <GarduLogoEmblem variant="footer-wordmark" brandName={brandName} />
          <div className="pt-0.5 sm:pt-1">
            <h1 className="font-serif text-xl font-semibold leading-tight text-content-light sm:text-2xl lg:text-[26px]">
              Storefront Management
            </h1>
            <p className="mt-1 font-sans text-xs leading-relaxed text-content-muted sm:mt-1.5 sm:text-[13px]">
              Masuk untuk memperbarui menu, ketersediaan harian, banner, dan
              informasi kedai secara langsung.
            </p>
          </div>
        </div>

        {/* Login Form */}
        <form
          onSubmit={handleSubmit}
          className="mt-5 space-y-3.5 sm:mt-6 sm:space-y-4"
        >
          <div className="space-y-1.5">
            <label
              htmlFor="manage-email"
              className="block font-sans text-[10.5px] font-semibold uppercase tracking-[0.14em] text-content-muted sm:text-[11px]"
            >
              Email
            </label>
            <input
              id="manage-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@garducoffee.id"
              className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/25 px-3.5 py-2.5 font-sans text-sm text-content-light placeholder:text-content-muted/55 focus:border-brand-accent focus:outline-none sm:py-3"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="manage-password"
              className="block font-sans text-[10.5px] font-semibold uppercase tracking-[0.14em] text-content-muted sm:text-[11px]"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="manage-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="min-h-11 w-full rounded-xl border border-content-light/15 bg-black/25 py-2.5 pl-3.5 pr-11 font-sans text-sm text-content-light placeholder:text-content-muted/55 focus:border-brand-accent focus:outline-none sm:py-3"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword ? "Sembunyikan password" : "Tampilkan password"
                }
                className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-content-muted transition-colors hover:text-content-light sm:right-1.5"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {errorMessage && (
            <div className="rounded-xl border border-brand-accent/40 bg-brand-accent/12 px-3 py-2 font-sans text-xs leading-relaxed text-content-light sm:px-3.5 sm:py-2.5">
              {errorMessage}
            </div>
          )}

          <div className="pt-1.5 sm:pt-2">
            <motion.button
              type="submit"
              disabled={isSubmitting}
              whileTap={{ scale: 0.97 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-brand-accent px-5 py-2.5 font-sans text-xs font-semibold tracking-wide text-content-light transition-opacity hover:opacity-95 disabled:opacity-60 sm:py-3 sm:text-sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                  <span>Memverifikasi Akses...</span>
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5 shrink-0" />
                  <span>Masuk ke Mode Edit</span>
                </>
              )}
            </motion.button>
          </div>
        </form>

        {/* Discreet Return Link */}
        <div className="mt-5 border-t border-content-light/10 pt-3.5 text-center sm:mt-6 sm:pt-4">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-1.5 py-2 font-sans text-xs text-content-muted transition-colors hover:text-content-light sm:text-[13px]"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            <span>Kembali ke Halaman Utama</span>
          </Link>
        </div>
      </motion.div>
    </main>
  );
}
