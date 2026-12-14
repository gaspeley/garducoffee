-- ============================================================================
-- GARDU COFFEE: COMPLETE DATABASE SCHEMA, SEED DATA, RLS & PERMISSIONS
-- ============================================================================

-- 1. Tabel Profil & Role Admin/Developer
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'staff' check (role in ('admin', 'developer', 'staff')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Tabel Konfigurasi Brand & Footer
create table if not exists public.brand_config (
  id text primary key default 'default',
  brand_name text not null default 'Gardu Coffee',
  tagline text,
  story_text text not null default 'Ruang seduh hangat dengan racikan kopi pilihan dan suasana nyaman untuk setiap cerita.',
  logo_asset text default 'logo_gardu.webp',
  open_hours text not null default '08.00 - 22.00',
  address text not null default 'Bandung, Jawa Barat',
  wa_number text,
  ig_url text,
  tiktok_url text,
  maps_lat double precision,
  maps_lng double precision,
  maps_place_id text,
  maps_direct_url text,
  terms_url text,
  privacy_url text,
  updated_at timestamptz not null default now()
);

-- 3. Tabel Kategori Menu
create table if not exists public.menu_categories (
  category_id text primary key,
  category_name text not null,
  slug text not null,
  home_cover_asset text not null default 'cat_coffee.webp',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 4. Tabel Item Menu
create table if not exists public.menu_items (
  menu_id text primary key,
  category_id text references public.menu_categories(category_id) on delete set null,
  menu_name text not null,
  slug text,
  price integer not null default 0,
  discount_price integer,
  description text,
  tags text,
  asset_filename text not null default 'menu_placeholder.webp',
  is_available boolean not null default true,
  is_barista_pick boolean not null default false,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

-- 5. Tabel Fasilitas Kedai
create table if not exists public.facilities (
  facility_id text primary key,
  facility_name text not null,
  short_desc text,
  asset_filename text not null default 'facility_01.webp',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 6. Tabel Banner (Hero, Promo, Event)
create table if not exists public.home_banners (
  banner_id text primary key,
  section_slot text not null default 'hero',
  slot text not null default 'hero',
  title text,
  subtitle text,
  media_type text not null default 'image' check (media_type in ('image', 'video')),
  asset_filename text not null default 'banner_hero_01.webp',
  cta_link text,
  link_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 7. Tabel Master Tag
create table if not exists public.tags_master (
  tag_id text primary key,
  tag_label text not null,
  is_quick_tag boolean not null default false,
  sort_order integer not null default 0
);

-- 8. Tabel Antrean Sync Google Sheets
create table if not exists public.sheet_sync_queue (
  id uuid primary key default gen_random_uuid(),
  entity text not null,
  record_id text,
  action text not null default 'upsert',
  payload jsonb,
  status text not null default 'pending',
  error_message text,
  created_at timestamptz not null default now(),
  processed_at timestamptz
);

-- 9. Tabel Metadata Sync Developer
create table if not exists public.developer_sync_meta (
  id text primary key default 'default',
  last_push_at timestamptz,
  last_pull_at timestamptz,
  last_status text,
  last_message text,
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- AKTIFKAN ROW LEVEL SECURITY (RLS) & POLICIES
-- ============================================================================
alter table public.user_profiles enable row level security;
alter table public.brand_config enable row level security;
alter table public.menu_categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.facilities enable row level security;
alter table public.home_banners enable row level security;
alter table public.tags_master enable row level security;
alter table public.sheet_sync_queue enable row level security;
alter table public.developer_sync_meta enable row level security;

-- Public Read Policies
drop policy if exists "Public read brand_config" on public.brand_config;
create policy "Public read brand_config" on public.brand_config for select using (true);

drop policy if exists "Public read menu_categories" on public.menu_categories;
create policy "Public read menu_categories" on public.menu_categories for select using (true);

drop policy if exists "Public read menu_items" on public.menu_items;
create policy "Public read menu_items" on public.menu_items for select using (true);

drop policy if exists "Public read facilities" on public.facilities;
create policy "Public read facilities" on public.facilities for select using (true);

drop policy if exists "Public read home_banners" on public.home_banners;
create policy "Public read home_banners" on public.home_banners for select using (true);

drop policy if exists "Public read tags_master" on public.tags_master;
create policy "Public read tags_master" on public.tags_master for select using (true);

-- User Profile Self-Read Policy
drop policy if exists "Users read own profile" on public.user_profiles;
create policy "Users read own profile" on public.user_profiles for select using (auth.uid() = id);

-- Admin / Developer Write Policies
drop policy if exists "Admin manage brand_config" on public.brand_config;
create policy "Admin manage brand_config" on public.brand_config for all to authenticated
  using (exists (select 1 from public.user_profiles where id = auth.uid() and role in ('admin', 'developer')))
  with check (exists (select 1 from public.user_profiles where id = auth.uid() and role in ('admin', 'developer')));

drop policy if exists "Admin manage menu_categories" on public.menu_categories;
create policy "Admin manage menu_categories" on public.menu_categories for all to authenticated
  using (exists (select 1 from public.user_profiles where id = auth.uid() and role in ('admin', 'developer')))
  with check (exists (select 1 from public.user_profiles where id = auth.uid() and role in ('admin', 'developer')));

drop policy if exists "Admin manage menu_items" on public.menu_items;
create policy "Admin manage menu_items" on public.menu_items for all to authenticated
  using (exists (select 1 from public.user_profiles where id = auth.uid() and role in ('admin', 'developer')))
  with check (exists (select 1 from public.user_profiles where id = auth.uid() and role in ('admin', 'developer')));

drop policy if exists "Admin manage facilities" on public.facilities;
create policy "Admin manage facilities" on public.facilities for all to authenticated
  using (exists (select 1 from public.user_profiles where id = auth.uid() and role in ('admin', 'developer')))
  with check (exists (select 1 from public.user_profiles where id = auth.uid() and role in ('admin', 'developer')));

drop policy if exists "Admin manage home_banners" on public.home_banners;
create policy "Admin manage home_banners" on public.home_banners for all to authenticated
  using (exists (select 1 from public.user_profiles where id = auth.uid() and role in ('admin', 'developer')))
  with check (exists (select 1 from public.user_profiles where id = auth.uid() and role in ('admin', 'developer')));

drop policy if exists "Admin manage tags_master" on public.tags_master;
create policy "Admin manage tags_master" on public.tags_master for all to authenticated
  using (exists (select 1 from public.user_profiles where id = auth.uid() and role in ('admin', 'developer')))
  with check (exists (select 1 from public.user_profiles where id = auth.uid() and role in ('admin', 'developer')));

drop policy if exists "Admin manage sheet_sync_queue" on public.sheet_sync_queue;
create policy "Admin manage sheet_sync_queue" on public.sheet_sync_queue for all to authenticated
  using (exists (select 1 from public.user_profiles where id = auth.uid() and role in ('admin', 'developer')))
  with check (exists (select 1 from public.user_profiles where id = auth.uid() and role in ('admin', 'developer')));

drop policy if exists "Admin manage developer_sync_meta" on public.developer_sync_meta;
create policy "Admin manage developer_sync_meta" on public.developer_sync_meta for all to authenticated
  using (exists (select 1 from public.user_profiles where id = auth.uid() and role in ('admin', 'developer')))
  with check (exists (select 1 from public.user_profiles where id = auth.uid() and role in ('admin', 'developer')));

-- ============================================================================
-- TABLE-LEVEL GRANT PRIVILEGES (Dari fix-permissions.sql)
-- ============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT ON public.brand_config TO anon, authenticated;
GRANT SELECT ON public.home_banners TO anon, authenticated;
GRANT SELECT ON public.menu_categories TO anon, authenticated;
GRANT SELECT ON public.menu_items TO anon, authenticated;
GRANT SELECT ON public.tags_master TO anon, authenticated;
GRANT SELECT ON public.facilities TO anon, authenticated;

GRANT SELECT ON public.user_profiles TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.brand_config TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.home_banners TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.menu_categories TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.menu_items TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.tags_master TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.facilities TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.sheet_sync_queue TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.developer_sync_meta TO authenticated;

GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

-- ============================================================================
-- SEED DATA AWAL & REGISTRASI AKUN ADMIN
-- ============================================================================
insert into public.brand_config (id, brand_name)
values ('default', 'Gardu Coffee')
on conflict (id) do nothing;

insert into public.home_banners (banner_id, section_slot, slot, title, media_type, asset_filename, sort_order, is_active)
values ('hero-01', 'hero', 'hero', 'Gardu Coffee', 'image', 'banner_hero_01.webp', 1, true)
on conflict (banner_id) do nothing;

insert into public.developer_sync_meta (id, last_status)
values ('default', 'initialized')
on conflict (id) do nothing;

-- Otomatis jadikan semua user di Authentication -> Users sebagai Admin
insert into public.user_profiles (id, email, role)
select id, email, 'admin'
from auth.users
on conflict (id) do update set role = 'admin';