"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Eye, LogOut, Pencil, Terminal } from "lucide-react";
import { useAuthRole } from "./AuthRoleProvider";

const TACTILE_SPRING = {
  type: "spring" as const,
  stiffness: 400,
  damping: 25,
};

/**
 * Minimalist Floating Control Bar for Logged-In Admin / Developer
 * - `Dev Studio` button is strictly rendered ONLY when `role === "developer"`
 *   (Admin & Customer never see or know `/dev` exists).
 */
export function AdminFloatingBar() {
  const pathname = usePathname();
  const { isAuthenticated, role, isEditMode, toggleEditMode, logout } =
    useAuthRole();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  if (
    !isAuthenticated ||
    (role !== "admin" && role !== "developer") ||
    pathname === "/manage" ||
    pathname.startsWith("/dev")
  ) {
    return null;
  }

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await logout();
    setIsLoggingOut(false);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+1rem)] z-40 flex justify-center px-3">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={TACTILE_SPRING}
        className="pointer-events-auto inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full border border-content-light/20 bg-surface-dark/95 px-2.5 py-1.5 text-content-light shadow-[0_10px_30px_rgba(0,0,0,0.5)] backdrop-blur-md sm:flex-nowrap sm:gap-2 sm:px-3.5"
      >
        {/* Mode Indicator */}
        <div className="flex items-center gap-1.5 pl-1 pr-1">
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full ${
              isEditMode ? "bg-brand-accent" : "bg-content-muted"
            }`}
          />
          <span className="whitespace-nowrap font-sans text-[11px] font-semibold tracking-wide text-content-light sm:text-xs">
            <span className="sm:hidden">{isEditMode ? "Edit" : "Preview"}</span>
            <span className="hidden sm:inline">
              {isEditMode
                ? role === "developer"
                  ? "Dev Edit Mode"
                  : "Admin Edit Mode"
                : "Customer Preview"}
            </span>
          </span>
        </div>

        <span aria-hidden="true" className="h-3.5 w-px bg-content-light/15" />

        {/* Exclusive Developer Studio Trigger (Strictly hidden from Admin) */}
        {role === "developer" && (
          <motion.div whileTap={{ scale: 0.96 }} transition={TACTILE_SPRING}>
            <Link
              href="/dev"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-brand-accent/45 bg-brand-accent/18 px-2.5 py-1 font-sans text-[11px] font-semibold whitespace-nowrap text-content-light transition-colors hover:bg-brand-accent sm:px-3 sm:text-xs"
            >
              <Terminal className="h-3.5 w-3.5 text-brand-accent" />
              <span className="sm:hidden">Dev</span>
              <span className="hidden sm:inline">Dev Studio</span>
            </Link>
          </motion.div>
        )}

        {/* Toggle "Preview as Customer" / "Back to Edit" */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          transition={TACTILE_SPRING}
          onClick={toggleEditMode}
          className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-2.5 py-1 font-sans text-[11px] font-medium whitespace-nowrap transition-colors sm:px-3 sm:text-xs ${
            isEditMode
              ? "bg-content-light/10 text-content-light hover:bg-content-light/20"
              : "bg-brand-accent text-content-light"
          }`}
        >
          {isEditMode ? (
            <>
              <Eye className="h-3.5 w-3.5" />
              <span className="sm:hidden">Preview</span>
              <span className="hidden sm:inline">Preview as Customer</span>
            </>
          ) : (
            <>
              <Pencil className="h-3 w-3" />
              <span className="sm:hidden">Edit</span>
              <span className="hidden sm:inline">Edit Mode</span>
            </>
          )}
        </motion.button>

        {/* Logout */}
        <motion.button
          type="button"
          disabled={isLoggingOut}
          whileTap={{ scale: 0.95 }}
          transition={TACTILE_SPRING}
          onClick={handleLogout}
          aria-label="Logout"
          className="inline-flex min-h-11 items-center gap-1 rounded-full border border-content-light/15 px-2.5 py-1 font-sans text-[11px] font-medium text-content-muted transition-colors hover:border-brand-accent hover:text-content-light disabled:opacity-50 sm:px-3 sm:text-xs"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Logout</span>
        </motion.button>
      </motion.div>
    </div>
  );
}
