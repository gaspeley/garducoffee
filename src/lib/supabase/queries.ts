import {
  AppRole,
  BrandConfig,
  Facility,
  HomeBanner,
  MenuCategory,
  MenuItem,
  TagMaster,
} from "@/types/schema";
import { readRuntimeStore } from "@/lib/sync/runtime-store";
import { isSupabaseConfigured } from "./config";
import {
  createSupabaseServerClient,
  createSupabaseServiceClient,
} from "./server";

export interface ServerAuthState {
  isAuthenticated: boolean;
  role: AppRole | null;
  userEmail: string | null;
}

function normalizeRole(candidate: unknown): AppRole | null {
  if (candidate === "admin" || candidate === "developer") {
    return candidate;
  }
  return null;
}

/**
 * Resolves the current logged-in user and their RBAC role (`admin` | `developer`).
 * Checks in priority order:
 * 1. `public.user_profiles` via RLS session
 * 2. `supabase.rpc("get_my_role")` (`SECURITY DEFINER` Postgres RPC — works even if table GRANTs are pending!)
 * 3. `public.user_profiles` via Service Role client
 * 4. Server-verified `user.app_metadata.role` (set exclusively via Service Role Admin API)
 */
export async function getServerAuthState(): Promise<ServerAuthState> {
  if (!isSupabaseConfigured()) {
    return { isAuthenticated: false, role: null, userEmail: null };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return { isAuthenticated: false, role: null, userEmail: null };
    }

    let role: AppRole | null = null;

    // 1. Direct query to `public.user_profiles`
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (!profileError && profile?.role) {
      role = normalizeRole(profile.role);
    }

    // 2. SECURITY DEFINER RPC `get_my_role()`
    if (!role) {
      const { data: rpcRole, error: rpcError } =
        await supabase.rpc("get_my_role");
      if (!rpcError && rpcRole) {
        role = normalizeRole(rpcRole);
      }
    }

    // 3. Service Role query fallback
    if (!role) {
      const serviceClient = createSupabaseServiceClient();
      if (serviceClient) {
        const { data: serviceProfile } = await serviceClient
          .from("user_profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();
        if (serviceProfile?.role) {
          role = normalizeRole(serviceProfile.role);
        }
      }
    }

    // 4. Verified JWT `app_metadata.role` (only writable by SUPABASE_SERVICE_ROLE_KEY)
    if (!role && user.app_metadata?.role) {
      role = normalizeRole(user.app_metadata.role);
    }

    if (!role) {
      return { isAuthenticated: false, role: null, userEmail: null };
    }

    return {
      isAuthenticated: true,
      role,
      userEmail: user.email ?? null,
    };
  } catch {
    return { isAuthenticated: false, role: null, userEmail: null };
  }
}

/**
 * Fetches Brand Config singleton from `public.brand_config` (with silent runtime-store fallback)
 */
export async function fetchBrandConfig(): Promise<BrandConfig> {
  const fallback = readRuntimeStore().brand_config;
  if (!isSupabaseConfigured()) return fallback;

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("brand_config")
      .select("*")
      .order("id", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      return fallback;
    }

    return data as BrandConfig;
  } catch {
    return fallback;
  }
}

/**
 * Fetches all data required by Route `/` (Home Page) ordered by `sort_order ASC`
 */
export async function fetchHomePageData(): Promise<{
  brand: BrandConfig;
  banners: HomeBanner[];
  categories: MenuCategory[];
  facilities: Facility[];
}> {
  const store = readRuntimeStore();

  if (!isSupabaseConfigured()) {
    return {
      brand: store.brand_config,
      banners: store.home_banners
        .filter((b) => b.is_active)
        .sort((a, b) => a.sort_order - b.sort_order),
      categories: store.menu_categories
        .filter((c) => c.is_active)
        .sort((a, b) => a.sort_order - b.sort_order),
      facilities: store.facilities
        .filter((f) => f.is_active)
        .sort((a, b) => a.sort_order - b.sort_order),
    };
  }

  try {
    const supabase = await createSupabaseServerClient();

    const [brandRes, bannersRes, categoriesRes, facilitiesRes] =
      await Promise.all([
        supabase
          .from("brand_config")
          .select("*")
          .order("id", { ascending: true })
          .limit(1)
          .maybeSingle(),
        supabase
          .from("home_banners")
          .select("*")
          .eq("is_active", true)
          .order("sort_order", { ascending: true }),
        supabase
          .from("menu_categories")
          .select("*")
          .eq("is_active", true)
          .order("sort_order", { ascending: true }),
        supabase
          .from("facilities")
          .select("*")
          .eq("is_active", true)
          .order("sort_order", { ascending: true }),
      ]);

    const brand =
      !brandRes.error && brandRes.data
        ? (brandRes.data as BrandConfig)
        : store.brand_config;

    const banners =
      !bannersRes.error && bannersRes.data && bannersRes.data.length > 0
        ? (bannersRes.data as HomeBanner[])
        : bannersRes.error
          ? store.home_banners
              .filter((b) => b.is_active)
              .sort((a, b) => a.sort_order - b.sort_order)
          : [];

    const categories =
      !categoriesRes.error &&
      categoriesRes.data &&
      categoriesRes.data.length > 0
        ? (categoriesRes.data as MenuCategory[])
        : categoriesRes.error
          ? store.menu_categories
              .filter((c) => c.is_active)
              .sort((a, b) => a.sort_order - b.sort_order)
          : [];

    const facilities =
      !facilitiesRes.error &&
      facilitiesRes.data &&
      facilitiesRes.data.length > 0
        ? (facilitiesRes.data as Facility[])
        : facilitiesRes.error
          ? store.facilities
              .filter((f) => f.is_active)
              .sort((a, b) => a.sort_order - b.sort_order)
          : [];

    return { brand, banners, categories, facilities };
  } catch {
    return {
      brand: store.brand_config,
      banners: store.home_banners
        .filter((b) => b.is_active)
        .sort((a, b) => a.sort_order - b.sort_order),
      categories: store.menu_categories
        .filter((c) => c.is_active)
        .sort((a, b) => a.sort_order - b.sort_order),
      facilities: store.facilities
        .filter((f) => f.is_active)
        .sort((a, b) => a.sort_order - b.sort_order),
    };
  }
}

/**
 * Fetches all data required by Route `/menu` (QR Menu Page) ordered by `sort_order ASC`
 */
export async function fetchMenuPageData(): Promise<{
  brand: BrandConfig;
  categories: MenuCategory[];
  items: MenuItem[];
  tagsMaster: TagMaster[];
}> {
  const store = readRuntimeStore();

  if (!isSupabaseConfigured()) {
    return {
      brand: store.brand_config,
      categories: store.menu_categories
        .filter((c) => c.is_active)
        .sort((a, b) => a.sort_order - b.sort_order),
      items: [...store.menu_items].sort((a, b) => a.sort_order - b.sort_order),
      tagsMaster: [...store.tags_master].sort(
        (a, b) => a.sort_order - b.sort_order,
      ),
    };
  }

  try {
    const supabase = await createSupabaseServerClient();

    const [brandRes, categoriesRes, itemsRes, tagsRes] = await Promise.all([
      supabase
        .from("brand_config")
        .select("*")
        .order("id", { ascending: true })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("menu_categories")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("menu_items")
        .select("*")
        .order("sort_order", { ascending: true }),
      supabase
        .from("tags_master")
        .select("*")
        .order("sort_order", { ascending: true }),
    ]);

    const brand =
      !brandRes.error && brandRes.data
        ? (brandRes.data as BrandConfig)
        : store.brand_config;

    const categories =
      !categoriesRes.error &&
      categoriesRes.data &&
      categoriesRes.data.length > 0
        ? (categoriesRes.data as MenuCategory[])
        : categoriesRes.error
          ? store.menu_categories
              .filter((c) => c.is_active)
              .sort((a, b) => a.sort_order - b.sort_order)
          : [];

    const items =
      !itemsRes.error && itemsRes.data && itemsRes.data.length > 0
        ? (itemsRes.data as MenuItem[])
        : itemsRes.error
          ? [...store.menu_items].sort((a, b) => a.sort_order - b.sort_order)
          : [];

    const tagsMaster =
      !tagsRes.error && tagsRes.data && tagsRes.data.length > 0
        ? (tagsRes.data as TagMaster[])
        : tagsRes.error
          ? [...store.tags_master].sort((a, b) => a.sort_order - b.sort_order)
          : [];

    return { brand, categories, items, tagsMaster };
  } catch {
    return {
      brand: store.brand_config,
      categories: store.menu_categories
        .filter((c) => c.is_active)
        .sort((a, b) => a.sort_order - b.sort_order),
      items: [...store.menu_items].sort((a, b) => a.sort_order - b.sort_order),
      tagsMaster: [...store.tags_master].sort(
        (a, b) => a.sort_order - b.sort_order,
      ),
    };
  }
}
