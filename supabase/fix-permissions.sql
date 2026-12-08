-- ============================================================================
-- SUPABASE SCHEMA GRANT FIX (Run once in Supabase SQL Editor if error 42501 occurs)
-- ============================================================================
-- PostgreSQL requires explicit table-level GRANT privileges alongside RLS policies
-- for PostgREST roles (`anon`, `authenticated`, `service_role`).

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Public read access (still governed by your existing RLS SELECT policies)
GRANT SELECT ON public.brand_config TO anon, authenticated;
GRANT SELECT ON public.home_banners TO anon, authenticated;
GRANT SELECT ON public.menu_categories TO anon, authenticated;
GRANT SELECT ON public.menu_items TO anon, authenticated;
GRANT SELECT ON public.tags_master TO anon, authenticated;
GRANT SELECT ON public.facilities TO anon, authenticated;

-- Authenticated RBAC & Trigger Queue access (governed by your existing RLS policies)
GRANT SELECT ON public.user_profiles TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.brand_config TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.home_banners TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.menu_categories TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.menu_items TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.tags_master TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.facilities TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.sheet_sync_queue TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.developer_sync_meta TO authenticated;

-- Full privileges for server-side Service Role & sequences
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
