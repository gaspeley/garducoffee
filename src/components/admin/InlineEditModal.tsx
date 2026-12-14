"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Loader2, X } from "lucide-react";

interface InlineEditModalProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  isSaving: boolean;
  errorMessage?: string | null;
  onClose: () => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  children: React.ReactNode;
}

const TACTILE_SPRING = {
  type: "spring" as const,
  stiffness: 400,
  damping: 25,
};

/**
 * Instagram "Edit Post"-Style Modal
 * - Mobile: Thumb-friendly Bottom Sheet (`rounded-t-3xl`)
 * - Desktop: Centered Frosted Dark Charcoal Modal (`sm:rounded-3xl backdrop-blur-xl`)
 */
export function InlineEditModal({
  isOpen,
  title,
  subtitle,
  isSaving,
  errorMessage,
  onClose,
  onSubmit,
  children,
}: InlineEditModalProps) {
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSaving) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isSaving, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="inline-edit-modal-title"
          className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto sm:items-center sm:p-6"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => {
              if (!isSaving) onClose();
            }}
            className="fixed inset-0 bg-black/75 backdrop-blur-[3px]"
          />

          {/* Bottom Sheet (Mobile) / Centered Frosted Modal (Desktop) */}
          <motion.form
            onSubmit={onSubmit}
            initial={{
              opacity: 0,
              y: shouldReduceMotion ? 0 : 44,
              scale: shouldReduceMotion ? 1 : 0.98,
            }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{
              opacity: 0,
              y: shouldReduceMotion ? 0 : 36,
              scale: shouldReduceMotion ? 1 : 0.98,
            }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="relative z-10 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-content-light/15 bg-surface-dark/95 text-content-light backdrop-blur-xl sm:max-w-lg sm:rounded-3xl sm:border"
          >
            {/* Mobile Drag Handle */}
            <div className="flex justify-center pt-3 sm:hidden">
              <div className="h-1 w-10 rounded-full bg-content-light/20" />
            </div>

            {/* Header */}
            <div className="flex min-w-0 items-center justify-between gap-3 border-b border-content-light/10 px-4 py-4 sm:px-6">
              <div className="min-w-0">
                <h2
                  id="inline-edit-modal-title"
                  className="font-serif text-xl font-semibold text-content-light sm:text-2xl"
                >
                  {title}
                </h2>
                {subtitle && (
                  <p className="font-sans text-xs text-content-muted">
                    {subtitle}
                  </p>
                )}
              </div>
              <motion.button
                type="button"
                disabled={isSaving}
                onClick={onClose}
                aria-label="Tutup modal edit"
                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                transition={TACTILE_SPRING}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-content-light/15 text-content-light transition-colors hover:border-brand-accent hover:bg-brand-accent disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </motion.button>
            </div>

            {/* Scrollable Fields */}
            <div className="no-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
              {children}

              {errorMessage && (
                <div className="rounded-xl border border-brand-accent/40 bg-brand-accent/10 px-3.5 py-2.5 font-sans text-xs text-content-light">
                  {errorMessage}
                </div>
              )}
            </div>

            {/* Sticky Save / Cancel Actions */}
            <div className="flex items-center justify-end gap-2.5 border-t border-content-light/10 bg-surface-dark/95 px-4 py-4 sm:px-6">
              <motion.button
                type="button"
                disabled={isSaving}
                onClick={onClose}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                transition={TACTILE_SPRING}
                className="min-h-11 rounded-full border border-content-light/25 px-5 py-2.5 font-sans text-xs font-medium text-content-light/85 transition-colors hover:border-content-light/60 disabled:opacity-50"
              >
                Batal
              </motion.button>
              <motion.button
                type="submit"
                disabled={isSaving}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                transition={TACTILE_SPRING}
                className="inline-flex min-h-11 min-w-[118px] items-center justify-center gap-2 rounded-full bg-brand-accent px-6 py-2.5 font-sans text-xs font-semibold tracking-wide text-content-light transition-opacity hover:opacity-95 disabled:opacity-60"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <span>Simpan</span>
                )}
              </motion.button>
            </div>
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  );
}
