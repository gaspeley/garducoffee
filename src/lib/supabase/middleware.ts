import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  getSupabaseAnonKey,
  getSupabaseUrl,
  isSupabaseConfigured,
} from "./config";

/**
 * Refreshes Supabase Auth session cookies safely without adding latency
 * to public anonymous visitors on `/` and `/menu`.
 */
export async function updateSupabaseSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  if (!isSupabaseConfigured()) {
    return supabaseResponse;
  }

  const hasAuthCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-"));

  const pathname = request.nextUrl.pathname;
  const isProtectedAdminApi = pathname.startsWith("/api/admin");

  // Fast path: anonymous customer browsing `/` or `/menu` with no auth cookie incurs 0ms overhead
  if (!hasAuthCookie && !isProtectedAdminApi) {
    return supabaseResponse;
  }

  const supabase = createServerClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        );
      },
    },
  });

  // Trigger token validation & cookie refresh when an auth cookie exists
  await supabase.auth.getUser();

  return supabaseResponse;
}
