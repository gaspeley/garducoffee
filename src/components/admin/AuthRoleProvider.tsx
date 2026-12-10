"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import type { AuthChangeEvent } from "@supabase/supabase-js";
import { AppRole } from "@/types/schema";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export interface AuthStateSnapshot {
  isAuthenticated: boolean;
  role: AppRole | null;
  userEmail: string | null;
}

interface ToastItem {
  id: number;
  message: string;
  variant: "success" | "error";
}

interface AuthRoleContextValue extends AuthStateSnapshot {
  isEditMode: boolean;
  /** True only when user is admin/developer AND not in "Preview as Customer" mode */
  canEdit: boolean;
  toggleEditMode: () => void;
  setEditMode: (next: boolean) => void;
  refreshRole: () => Promise<AuthStateSnapshot>;
  logout: () => Promise<void>;
  showToast: (message: string, variant?: "success" | "error") => void;
}

const PREVIEW_STORAGE_KEY = "gardu_customer_preview_active";

const AuthRoleContext = createContext<AuthRoleContextValue>({
  isAuthenticated: false,
  role: null,
  userEmail: null,
  isEditMode: false,
  canEdit: false,
  toggleEditMode: () => {},
  setEditMode: () => {},
  refreshRole: async () => ({
    isAuthenticated: false,
    role: null,
    userEmail: null,
  }),
  logout: async () => {},
  showToast: () => {},
});

export function AuthRoleProvider({
  initialAuth,
  children,
}: {
  initialAuth: AuthStateSnapshot;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [authState, setAuthState] = useState<AuthStateSnapshot>(initialAuth);
  const [isEditMode, setIsEditMode] = useState<boolean>(
    initialAuth.isAuthenticated,
  );
  const [toast, setToast] = useState<ToastItem | null>(null);

  // Sync SSR auth updates and restore "Preview as Customer" toggle from sessionStorage
  useEffect(() => {
    setAuthState(initialAuth);
    if (initialAuth.isAuthenticated) {
      try {
        const previewSaved =
          window.sessionStorage.getItem(PREVIEW_STORAGE_KEY) === "1";
        setIsEditMode(!previewSaved);
      } catch {
        setIsEditMode(true);
      }
    } else {
      setIsEditMode(false);
    }
  }, [initialAuth]);

  const showToast = useCallback(
    (message: string, variant: "success" | "error" = "success") => {
      const id = Date.now();
      setToast({ id, message, variant });
      window.setTimeout(() => {
        setToast((current) => (current?.id === id ? null : current));
      }, 3200);
    },
    [],
  );

  const setEditMode = useCallback((next: boolean) => {
    setIsEditMode(next);
    try {
      if (next) {
        window.sessionStorage.removeItem(PREVIEW_STORAGE_KEY);
      } else {
        window.sessionStorage.setItem(PREVIEW_STORAGE_KEY, "1");
      }
    } catch {
      // Ignore storage restriction
    }
  }, []);

  const toggleEditMode = useCallback(() => {
    setIsEditMode((prev) => {
      const next = !prev;
      try {
        if (next) {
          window.sessionStorage.removeItem(PREVIEW_STORAGE_KEY);
        } else {
          window.sessionStorage.setItem(PREVIEW_STORAGE_KEY, "1");
        }
      } catch {
        // Ignore storage restriction
      }
      return next;
    });
  }, []);

  const refreshRole = useCallback(async (): Promise<AuthStateSnapshot> => {
    try {
      const res = await fetch("/api/auth/role", {
        method: "GET",
        cache: "no-store",
      });
      if (!res.ok) {
        const empty: AuthStateSnapshot = {
          isAuthenticated: false,
          role: null,
          userEmail: null,
        };
        setAuthState(empty);
        setIsEditMode(false);
        return empty;
      }
      const snapshot = (await res.json()) as AuthStateSnapshot;
      setAuthState(snapshot);
      if (!snapshot.isAuthenticated) {
        setIsEditMode(false);
      }
      return snapshot;
    } catch {
      return authState;
    }
  }, [authState]);

  // Listen to Supabase browser auth state transitions (sign out across tabs, token refresh)
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createSupabaseBrowserClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event: AuthChangeEvent) => {
      if (event === "SIGNED_OUT") {
        setAuthState({ isAuthenticated: false, role: null, userEmail: null });
        setIsEditMode(false);
        try {
          window.sessionStorage.removeItem(PREVIEW_STORAGE_KEY);
        } catch {
          // Ignore
        }
      } else if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        void refreshRole();
      }
    });

    return () => subscription.unsubscribe();
  }, [refreshRole]);

  const logout = useCallback(async () => {
    try {
      if (isSupabaseConfigured()) {
        const supabase = createSupabaseBrowserClient();
        await supabase.auth.signOut();
      }
      try {
        window.sessionStorage.removeItem(PREVIEW_STORAGE_KEY);
      } catch {
        // Ignore
      }
      setAuthState({ isAuthenticated: false, role: null, userEmail: null });
      setIsEditMode(false);
      showToast("Berhasil keluar dari sesi Admin.");
      router.refresh();
    } catch {
      showToast("Gagal melakukan logout.", "error");
    }
  }, [router, showToast]);

  const canEdit = Boolean(
    authState.isAuthenticated &&
    (authState.role === "admin" || authState.role === "developer") &&
    isEditMode,
  );

  const value = useMemo<AuthRoleContextValue>(
    () => ({
      ...authState,
      isEditMode,
      canEdit,
      toggleEditMode,
      setEditMode,
      refreshRole,
      logout,
      showToast,
    }),
    [
      authState,
      isEditMode,
      canEdit,
      toggleEditMode,
      setEditMode,
      refreshRole,
      logout,
      showToast,
    ],
  );

  return (
    <AuthRoleContext.Provider value={value}>
      {children}

      {/* Minimalist Editorial Toast Feedback */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
            className="pointer-events-none fixed inset-x-0 top-4 z-[70] flex justify-center px-4"
          >
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-content-light/20 bg-surface-dark/95 px-4 py-2 font-sans text-xs font-medium text-content-light shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md">
              {toast.variant === "error" ? (
                <AlertCircle className="h-3.5 w-3.5 shrink-0 text-brand-accent" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              )}
              <span className="min-w-0 break-words">{toast.message}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </AuthRoleContext.Provider>
  );
}

export function useAuthRole() {
  return useContext(AuthRoleContext);
}
