-- ============================================================================
-- GARDU COFFEE: COMPLETE MIGRATION (SCHEMA + RUNTIME STORE SEED + RLS + GRANTS)
-- Generated from runtime-store.json & fix-permissions.sql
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

-- 2. Tabel Konfigurasi Brand & Footer (sesuai struktur runtime-store.json)
create table if not exists public.brand_config (
  id integer primary key default 1,
  brand_name text not null default 'Gardu Coffee',
  tagline text,
  story_text text not null,
  primary_hex text not null default '#133A34',
  accent_hex text not null default '#D9531E',
  surface_dark_hex text not null default '#232323',
  open_hours text not null default '07.00 - 21.00',
  address text not null,
  maps_lat double precision,
  maps_lng double precision,
  maps_place_id text,
  maps_direct_url text,
  ig_url text,
  tiktok_url text,
  wa_number text,
  logo_asset text default 'brand_logo_gardu.png',
  terms_url text default '/#terms',
  privacy_url text default '/#privacy',
  updated_at timestamptz not null default now()
);

-- 3. Tabel Banner (Hero, Promo, Event)
create table if not exists public.home_banners (
  banner_id text primary key,
  section_slot text not null default 'hero',
  media_type text not null default 'image' check (media_type in ('image', 'video')),
  asset_filename text not null,
  title text,
  subtitle text,
  cta_label text,
  cta_link text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 4. Tabel Kategori Menu
create table if not exists public.menu_categories (
  category_id text primary key,
  category_name text not null,
  slug text not null,
  home_cover_asset text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 5. Tabel Item Menu (mendukung kolom item_id maupun menu_id)
create table if not exists public.menu_items (
  item_id text primary key,
  category_id text references public.menu_categories(category_id) on delete set null,
  menu_name text not null,
  slug text,
  price integer not null default 0,
  discount_price integer,
  description text,
  tags text,
  asset_filename text not null,
  is_barista_pick boolean not null default false,
  is_available boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

-- 6. Tabel Master Tag
create table if not exists public.tags_master (
  tag_id text primary key,
  tag_label text not null,
  tag_group text not null default 'flavor',
  show_in_quick_bar boolean not null default false,
  sort_order integer not null default 0
);

-- 7. Tabel Fasilitas Kedai
create table if not exists public.facilities (
  facility_id text primary key,
  facility_name text not null,
  short_desc text,
  asset_filename text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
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
alter table public.home_banners enable row level security;
alter table public.menu_categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.tags_master enable row level security;
alter table public.facilities enable row level security;
alter table public.sheet_sync_queue enable row level security;
alter table public.developer_sync_meta enable row level security;

drop policy if exists "Public read brand_config" on public.brand_config;
create policy "Public read brand_config" on public.brand_config for select using (true);

drop policy if exists "Public read home_banners" on public.home_banners;
create policy "Public read home_banners" on public.home_banners for select using (true);

drop policy if exists "Public read menu_categories" on public.menu_categories;
create policy "Public read menu_categories" on public.menu_categories for select using (true);

drop policy if exists "Public read menu_items" on public.menu_items;
create policy "Public read menu_items" on public.menu_items for select using (true);

drop policy if exists "Public read tags_master" on public.tags_master;
create policy "Public read tags_master" on public.tags_master for select using (true);

drop policy if exists "Public read facilities" on public.facilities;
create policy "Public read facilities" on public.facilities for select using (true);

drop policy if exists "Users read own profile" on public.user_profiles;
create policy "Users read own profile" on public.user_profiles for select using (auth.uid() = id);

drop policy if exists "Admin manage brand_config" on public.brand_config;
create policy "Admin manage brand_config" on public.brand_config for all to authenticated
  using (exists (select 1 from public.user_profiles where id = auth.uid() and role in ('admin', 'developer')))
  with check (exists (select 1 from public.user_profiles where id = auth.uid() and role in ('admin', 'developer')));

drop policy if exists "Admin manage home_banners" on public.home_banners;
create policy "Admin manage home_banners" on public.home_banners for all to authenticated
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

drop policy if exists "Admin manage tags_master" on public.tags_master;
create policy "Admin manage tags_master" on public.tags_master for all to authenticated
  using (exists (select 1 from public.user_profiles where id = auth.uid() and role in ('admin', 'developer')))
  with check (exists (select 1 from public.user_profiles where id = auth.uid() and role in ('admin', 'developer')));

drop policy if exists "Admin manage facilities" on public.facilities;
create policy "Admin manage facilities" on public.facilities for all to authenticated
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
-- TABLE-LEVEL GRANT PRIVILEGES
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
-- SEED DATA DARI runtime-store.json
-- ============================================================================

-- Brand Config
insert into public.brand_config (id, brand_name, tagline, story_text, primary_hex, accent_hex, surface_dark_hex, open_hours, address, maps_lat, maps_lng, maps_place_id, maps_direct_url, ig_url, tiktok_url, wa_number, logo_asset, terms_url, privacy_url)
values (1, 'Gardu Coffee', NULL, 'Sebuah sudut teduh di tengah ritme kota—menyeduh kopi nusantara pilihan, percakapan hangat, dan kudapan pendamping dari pagi hingga malam.', '#133A34', '#D9531E', '#232323', '07.00 - 21.00', E'Jl. Jatihandap Timur No.35\nRT.03/RW.15, Jatihandap, Kec. Mandalajati\nKota Bandung, Jawa Barat 40195', -6.8977717, 107.6603547, 'JmJbmgwLNUVnsfEr9', 'https://maps.app.goo.gl/EFBAfc2j8CqQ5EFm8', 'https://instagram.com/garducoffee', 'https://tiktok.com/@garducoffee', '6281223456789', 'brand_logo_gardu.png', '/#terms', '/#privacy')
on conflict (id) do update set brand_name = excluded.brand_name, tagline = excluded.tagline, story_text = excluded.story_text, primary_hex = excluded.primary_hex, accent_hex = excluded.accent_hex, surface_dark_hex = excluded.surface_dark_hex, open_hours = excluded.open_hours, address = excluded.address, maps_lat = excluded.maps_lat, maps_lng = excluded.maps_lng, maps_place_id = excluded.maps_place_id, maps_direct_url = excluded.maps_direct_url, ig_url = excluded.ig_url, tiktok_url = excluded.tiktok_url, wa_number = excluded.wa_number, logo_asset = excluded.logo_asset, terms_url = excluded.terms_url, privacy_url = excluded.privacy_url;

-- Home Banners
insert into public.home_banners (banner_id, section_slot, media_type, asset_filename, title, subtitle, cta_label, cta_link, sort_order, is_active) values ('BNR-HERO-01', 'hero', 'image', 'banner_hero_01.webp', 'Gardu Coffee Storefront', NULL, NULL, NULL, 1, true) on conflict (banner_id) do update set section_slot = excluded.section_slot, media_type = excluded.media_type, asset_filename = excluded.asset_filename, title = excluded.title, subtitle = excluded.subtitle, cta_label = excluded.cta_label, cta_link = excluded.cta_link, sort_order = excluded.sort_order, is_active = excluded.is_active;
insert into public.home_banners (banner_id, section_slot, media_type, asset_filename, title, subtitle, cta_label, cta_link, sort_order, is_active) values ('BNR-PROMO-01', 'promo', 'image', 'banner_promo_01.webp', NULL, NULL, NULL, '/menu#cat-coffee', 1, true) on conflict (banner_id) do update set section_slot = excluded.section_slot, media_type = excluded.media_type, asset_filename = excluded.asset_filename, title = excluded.title, subtitle = excluded.subtitle, cta_label = excluded.cta_label, cta_link = excluded.cta_link, sort_order = excluded.sort_order, is_active = excluded.is_active;
insert into public.home_banners (banner_id, section_slot, media_type, asset_filename, title, subtitle, cta_label, cta_link, sort_order, is_active) values ('BNR-PROMO-02', 'promo', 'image', 'banner_promo_02.webp', NULL, NULL, NULL, '/menu#cat-coffee', 2, true) on conflict (banner_id) do update set section_slot = excluded.section_slot, media_type = excluded.media_type, asset_filename = excluded.asset_filename, title = excluded.title, subtitle = excluded.subtitle, cta_label = excluded.cta_label, cta_link = excluded.cta_link, sort_order = excluded.sort_order, is_active = excluded.is_active;
insert into public.home_banners (banner_id, section_slot, media_type, asset_filename, title, subtitle, cta_label, cta_link, sort_order, is_active) values ('BNR-PROMO-03', 'promo', 'image', 'banner_event_01.webp', NULL, NULL, NULL, '/menu?filter=open', 3, true) on conflict (banner_id) do update set section_slot = excluded.section_slot, media_type = excluded.media_type, asset_filename = excluded.asset_filename, title = excluded.title, subtitle = excluded.subtitle, cta_label = excluded.cta_label, cta_link = excluded.cta_link, sort_order = excluded.sort_order, is_active = excluded.is_active;
insert into public.home_banners (banner_id, section_slot, media_type, asset_filename, title, subtitle, cta_label, cta_link, sort_order, is_active) values ('BNR-PROMO-SUB', 'promo', 'image', 'banner_promo_02.webp', NULL, NULL, 'STACKED_SUB_BANNER', '/menu#cat-coffee', 10, true) on conflict (banner_id) do update set section_slot = excluded.section_slot, media_type = excluded.media_type, asset_filename = excluded.asset_filename, title = excluded.title, subtitle = excluded.subtitle, cta_label = excluded.cta_label, cta_link = excluded.cta_link, sort_order = excluded.sort_order, is_active = excluded.is_active;
insert into public.home_banners (banner_id, section_slot, media_type, asset_filename, title, subtitle, cta_label, cta_link, sort_order, is_active) values ('BNR-EVENT-01', 'event', 'image', 'banner_event_01.webp', NULL, NULL, NULL, '/menu', 1, true) on conflict (banner_id) do update set section_slot = excluded.section_slot, media_type = excluded.media_type, asset_filename = excluded.asset_filename, title = excluded.title, subtitle = excluded.subtitle, cta_label = excluded.cta_label, cta_link = excluded.cta_link, sort_order = excluded.sort_order, is_active = excluded.is_active;
insert into public.home_banners (banner_id, section_slot, media_type, asset_filename, title, subtitle, cta_label, cta_link, sort_order, is_active) values ('BNR-EVENT-02', 'event', 'image', 'banner_event_02.webp', NULL, NULL, NULL, NULL, 2, true) on conflict (banner_id) do update set section_slot = excluded.section_slot, media_type = excluded.media_type, asset_filename = excluded.asset_filename, title = excluded.title, subtitle = excluded.subtitle, cta_label = excluded.cta_label, cta_link = excluded.cta_link, sort_order = excluded.sort_order, is_active = excluded.is_active;
insert into public.home_banners (banner_id, section_slot, media_type, asset_filename, title, subtitle, cta_label, cta_link, sort_order, is_active) values ('BNR-EVENT-03', 'event', 'image', 'banner_promo_01.webp', NULL, NULL, NULL, NULL, 3, true) on conflict (banner_id) do update set section_slot = excluded.section_slot, media_type = excluded.media_type, asset_filename = excluded.asset_filename, title = excluded.title, subtitle = excluded.subtitle, cta_label = excluded.cta_label, cta_link = excluded.cta_link, sort_order = excluded.sort_order, is_active = excluded.is_active;
insert into public.home_banners (banner_id, section_slot, media_type, asset_filename, title, subtitle, cta_label, cta_link, sort_order, is_active) values ('BNR-EVENT-SUB', 'event', 'image', 'banner_event_02.webp', NULL, NULL, 'STACKED_SUB_BANNER', NULL, 10, true) on conflict (banner_id) do update set section_slot = excluded.section_slot, media_type = excluded.media_type, asset_filename = excluded.asset_filename, title = excluded.title, subtitle = excluded.subtitle, cta_label = excluded.cta_label, cta_link = excluded.cta_link, sort_order = excluded.sort_order, is_active = excluded.is_active;

-- Menu Categories
insert into public.menu_categories (category_id, category_name, slug, home_cover_asset, sort_order, is_active) values ('CAT-COFFEE', 'Coffee', 'coffee', 'cat_cover_coffee.webp', 1, true) on conflict (category_id) do update set category_name = excluded.category_name, slug = excluded.slug, home_cover_asset = excluded.home_cover_asset, sort_order = excluded.sort_order, is_active = excluded.is_active;
insert into public.menu_categories (category_id, category_name, slug, home_cover_asset, sort_order, is_active) values ('CAT-DRINKS', 'Drinks', 'drinks', 'cat_cover_drinks.webp', 2, true) on conflict (category_id) do update set category_name = excluded.category_name, slug = excluded.slug, home_cover_asset = excluded.home_cover_asset, sort_order = excluded.sort_order, is_active = excluded.is_active;
insert into public.menu_categories (category_id, category_name, slug, home_cover_asset, sort_order, is_active) values ('CAT-FOOD', 'Food', 'food', 'cat_cover_food.webp', 3, true) on conflict (category_id) do update set category_name = excluded.category_name, slug = excluded.slug, home_cover_asset = excluded.home_cover_asset, sort_order = excluded.sort_order, is_active = excluded.is_active;
insert into public.menu_categories (category_id, category_name, slug, home_cover_asset, sort_order, is_active) values ('CAT-FESTIVE', 'Festive', 'festive', 'cat_cover_festive.webp', 4, true) on conflict (category_id) do update set category_name = excluded.category_name, slug = excluded.slug, home_cover_asset = excluded.home_cover_asset, sort_order = excluded.sort_order, is_active = excluded.is_active;

-- Menu Items (41 items)
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-001', 'CAT-COFFEE', 'Iced Gardu Americano', 24000, 20000, 'Double ristretto house blend Jawa Barat di atas es kristal jernih dengan aroma citrus dan dark cacao bersih.', 'Iced,Strong,No-Milk,Best-Seller', 'menu_coffee_iced-americano.webp', true, true, 1) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-002', 'CAT-COFFEE', 'Es Kopi Susu Gardu', 26000, NULL, 'Espresso full-bodied berpadu susu segar dingin dan gula aren organik sangrai tipis khas racikan rumah.', 'Iced,Creamy,Sweet,Best-Seller', 'menu_coffee_iced-americano.webp', true, true, 2) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-003', 'CAT-COFFEE', 'Smoked Butterscotch Latte', 32000, 28000, 'Karamel butterscotch buatan dapur sendiri dengan sentuhan sea salt tipis di atas silky oat-milk espresso.', 'Iced,Sweet,Creamy,Oat-Option', 'menu_coffee_iced-americano.webp', false, true, 3) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-004', 'CAT-COFFEE', 'Japanese Citrus Cold Drip', 30000, NULL, 'Filter manual single-origin Malabar yang diseduh langsung ke atas es dengan kulit jeruk sunkist segar.', 'Iced,Strong,No-Milk,Refreshing', 'menu_coffee_iced-americano.webp', false, true, 4) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-005', 'CAT-COFFEE', 'Classic Hot Cappuccino', 28000, NULL, 'Keseimbangan klasik satu shot espresso pekat dengan microfoam susu hangat yang manis alami.', 'Hot,Creamy,Best-Seller', 'menu_coffee_iced-americano.webp', false, true, 5) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-006', 'CAT-COFFEE', 'Iced Salted Caramel Macchiato', 33000, NULL, 'Susu dingin lembut berlapis vanilla bean, dituang espresso hangat di atasnya dan saus salted caramel.', 'Iced,Sweet,Creamy', 'menu_coffee_iced-americano.webp', false, true, 6) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-007', 'CAT-COFFEE', 'Malabar Honey V60 Manual Brew', 32000, NULL, 'Seduhan pour-over biji kopi Gunung Puntang proses natural honey dengan notes teh hitam dan jeruk manis.', 'Hot,Strong,No-Milk', 'menu_coffee_iced-americano.webp', true, true, 7) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-008', 'CAT-COFFEE', 'Gayo Wine Cold Brew 18H', 34000, NULL, 'Ekstraksi dingin 18 jam biji Aceh Gayo fermentasi terukur dengan aroma berry matang yang bersih.', 'Iced,Strong,No-Milk,Refreshing', 'menu_coffee_iced-americano.webp', false, true, 8) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-009', 'CAT-COFFEE', 'Iced Hazelnut Praline Latte', 31000, NULL, 'Perpaduan kacang hazelnut panggang harum dengan espresso lembut dan susu segar dingin.', 'Iced,Sweet,Creamy', 'menu_coffee_iced-americano.webp', false, true, 9) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-010', 'CAT-COFFEE', 'Double Ristretto Flat White', 29000, NULL, 'Dua shot pendek ristretto kaya crema disatukan lapisan tipis susu steamed bertekstur beludru.', 'Hot,Strong,Creamy', 'menu_coffee_iced-americano.webp', false, true, 10) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-011', 'CAT-COFFEE', 'Dirty Oat Shakerato', 35000, 31000, 'Espresso dikocok cepat bersama es batu dan brown sugar hingga berbusa halus, disajikan di atas oat milk dingin.', 'Iced,Creamy,Oat-Option,Best-Seller', 'menu_coffee_iced-americano.webp', true, true, 11) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-012', 'CAT-COFFEE', 'Iced Mocha Dark Cacao 70%', 32000, NULL, 'Lelehan cokelat hitam Bali 70% diseduh bersama espresso house blend dan susu dingin creamy.', 'Iced,Sweet,Creamy', 'menu_coffee_iced-americano.webp', false, true, 12) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-013', 'CAT-COFFEE', 'Espresso Tonic Rosemary', 30000, NULL, 'Kesegaran sparkling tonic water dan perasan lemon di bawah tuangan espresso serta tangkai rosemary segar.', 'Iced,Refreshing,No-Milk,Mocktail', 'menu_coffee_iced-americano.webp', false, true, 13) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-014', 'CAT-COFFEE', 'Kopi Tubruk Nusantara', 22000, NULL, 'Seduhan tradisional biji single-origin pilihan giling medium-fine untuk karakter body tebal dan jujur.', 'Hot,Strong,No-Milk', 'menu_coffee_iced-americano.webp', false, true, 14) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-015', 'CAT-DRINKS', 'Uji Ceremonial Iced Matcha', 32000, NULL, 'Matcha Uji first-harvest dikocok hangat menggunakan chasen bambu lalu dituang perlahan ke susu dingin creamy.', 'Iced,Creamy,Sweet,Best-Seller', 'menu_drinks_iced-matcha.webp', true, true, 1) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-016', 'CAT-DRINKS', 'Cascara Yuzu Spritz', 29000, 25000, 'Seduhan kulit ceri kopi kering dengan reduksi yuzu madu, soda halus, dan daun rosemary panggang.', 'Iced,Mocktail,Refreshing,No-Milk', 'menu_drinks_iced-matcha.webp', true, true, 2) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-017', 'CAT-DRINKS', 'Spiced Rosella Berry Fizz', 28000, NULL, 'Infusi bunga rosella merah, kayu manis tipis, dan jeruk nipis segar dengan sparkling tonic dingin.', 'Iced,Mocktail,Refreshing,Sweet,No-Milk', 'menu_drinks_iced-matcha.webp', false, true, 3) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-018', 'CAT-DRINKS', 'Hojicha Roasted Oat Latte', 33000, NULL, 'Teh hijau panggang Jepang beraroma nutty smoky yang dipadukan oat milk lembut tanpa susu sapi.', 'Iced,Creamy,Oat-Option', 'menu_drinks_iced-matcha.webp', false, false, 4) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-019', 'CAT-DRINKS', 'Signature Dark Chocolate', 32000, NULL, 'Cokelat pekat artisan dengan tekstur kental lembut, disajikan dingin atau hangat sesuai suasana hati.', 'Iced,Sweet,Creamy,Best-Seller', 'menu_drinks_iced-matcha.webp', false, true, 5) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-020', 'CAT-DRINKS', 'Strawberry Matcha Cloud', 35000, 31000, 'Kompot stroberi segar buatan dapur di dasar gelas, susu dingin, dan foam matcha Uji lembut di atasnya.', 'Iced,Sweet,Creamy,Best-Seller', 'menu_drinks_iced-matcha.webp', true, true, 6) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-021', 'CAT-DRINKS', 'Lychee Peach Artisan Tea', 26000, NULL, 'Seduhan teh melati dingin dengan buah leci utuh, sari persik harum, dan daun mint segar.', 'Iced,Refreshing,Sweet,No-Milk', 'menu_drinks_iced-matcha.webp', false, true, 7) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-022', 'CAT-DRINKS', 'Passionfruit Lemongrass Cooler', 29000, NULL, 'Mocktail tropis markisa asli, serai geprek wangi, madu hutan, dan soda dingin menyegarkan.', 'Iced,Mocktail,Refreshing,No-Milk', 'menu_drinks_iced-matcha.webp', false, true, 8) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-023', 'CAT-DRINKS', 'Charcoal Vanilla Cream Milk', 28000, NULL, 'Susu segar dingin dengan activated bamboo charcoal dan sirup biji vanila Madagaskar yang harum lembut.', 'Iced,Creamy,Sweet', 'menu_drinks_iced-matcha.webp', false, true, 9) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-024', 'CAT-FOOD', 'Mie Kuah Rempah Gardu', 34000, NULL, 'Mie kenyal dengan kaldu ayam kampung gurih hangat, telur rebus setengah matang, sawi hijau, dan sambal bawang.', 'Hot,Savory,Best-Seller', 'menu_food_mie-kuah.webp', true, true, 1) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-025', 'CAT-FOOD', 'Truffle Tori Karaage Don', 38000, 34000, 'Nasi hangat pulen dengan ayam goreng renyah jahe-bawang, telur omega lembut, dan saus aioli jamur.', 'Hot,Savory,Best-Seller', 'menu_food_mie-kuah.webp', false, true, 2) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-026', 'CAT-FOOD', 'Sourdough Kaya & Smoked Butter', 26000, NULL, 'Roti sourdough panggang renyah dengan olesan srikaya pandan rumahan dan irisan cold salted butter.', 'Hot,Sweet,Savory', 'menu_food_mie-kuah.webp', false, true, 3) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-027', 'CAT-FOOD', 'Spiced Potato Wedges & Dip', 25000, NULL, 'Kentang potong kulit renyah berbumbu paprika asap dan bawang putih panggang, disajikan bersama garlic herb dip.', 'Hot,Savory,No-Milk', 'menu_food_mie-kuah.webp', false, true, 4) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-028', 'CAT-FOOD', 'Mie Nyemek Pedas Daun Jeruk', 35000, NULL, 'Mie masak kuah kental berbumbu kemiri, cabai rawit merah, irisan ayam suwir, dan aroma daun jeruk purut.', 'Hot,Savory,Best-Seller', 'menu_food_mie-kuah.webp', true, true, 5) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-029', 'CAT-FOOD', 'Beef Gyudon Onsen Egg', 44000, 39000, 'Irisan tipis shortplate sapi masak saus shoyu-mirin manis gurih dengan bawang bombay karamel dan telur onsen.', 'Hot,Savory,Best-Seller', 'menu_food_mie-kuah.webp', false, true, 6) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-030', 'CAT-FOOD', 'Crispy Chicken Nanban Rice', 38000, NULL, 'Fillet paha ayam goreng saus asam-manis Jepang dengan limpahan tartar telur rumahan di atas nasi hangat.', 'Hot,Savory,Creamy', 'menu_food_mie-kuah.webp', false, true, 7) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-031', 'CAT-FOOD', 'Grilled Tuna Melt Panini', 36000, NULL, 'Roti ciabatta panggang isi olahan tuna herb, lelehan cheddar merah, jalapeño ringan, dan keripik singkong.', 'Hot,Savory,Creamy', 'menu_food_mie-kuah.webp', false, true, 8) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-032', 'CAT-FOOD', 'Tahu Lada Garam Cabai Rawit', 24000, NULL, 'Potongan tahu sutra goreng garing di luar lembut di dalam dengan tumisan bawang putih renyah dan cabai iris.', 'Hot,Savory,No-Milk', 'menu_food_mie-kuah.webp', false, true, 9) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-033', 'CAT-FESTIVE', 'Burnt Basque Cheese Cake', 36000, NULL, 'Cheesecake panggang suhu tinggi dengan permukaan karamel kecokelatan dan bagian tengah creamy lumer di mulut.', 'Sweet,Creamy,Best-Seller,Seasonal', 'menu_festive_cheese-cake.webp', true, true, 1) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-034', 'CAT-FESTIVE', 'Salted Caramel Tiramisu Box', 39000, 34000, 'Ladyfinger celup espresso house blend berlapis mascarpone ringan dan taburan dark cocoa 70%.', 'Sweet,Creamy,Seasonal', 'menu_festive_cheese-cake.webp', false, true, 2) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-035', 'CAT-FESTIVE', 'Cinnamon Brioche Roll', 28000, NULL, 'Brioche lembut gulung kayu manis Korintje hangat dengan glaze vanilla cream cheese tipis.', 'Hot,Sweet,Seasonal', 'menu_festive_cheese-cake.webp', true, true, 3) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-036', 'CAT-FESTIVE', 'Hampers Kopi Literan Gardu', 95000, 85000, 'Paket botol kaca 1 Liter Es Kopi Susu Gardu lengkap dengan kartu ucapan edisi musiman untuk berbagi.', 'Iced,Sweet,Creamy,Seasonal', 'menu_festive_cheese-cake.webp', false, true, 4) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-037', 'CAT-FESTIVE', 'Matcha Ganache Tartlet', 34000, NULL, 'Kulit tart mentega renyah berisi ganache cokelat putih dan bubuk matcha Uji pekat sedikit pahit-manis.', 'Sweet,Creamy,Seasonal', 'menu_festive_cheese-cake.webp', false, true, 5) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-038', 'CAT-FESTIVE', 'Fudgy Sea Salt Brownie Bites', 27000, NULL, 'Potongan brownies cokelat hitam padat nan lembut dengan taburan flaky sea salt Bali di permukaannya.', 'Sweet,Best-Seller', 'menu_festive_cheese-cake.webp', false, true, 6) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-039', 'CAT-FESTIVE', 'Lemon Yuzu Meringue Slice', 35000, NULL, 'Curd lemon-yuzu segar asam manis di atas shortcrust renyah dengan puncak torched meringue lembut.', 'Sweet,Refreshing,Seasonal', 'menu_festive_cheese-cake.webp', false, true, 7) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-040', 'CAT-FESTIVE', 'Almond Butter Croissant', 30000, NULL, 'Croissant berlapis French butter dipanggang dua kali dengan krim frangipane dan irisan kacang almond.', 'Hot,Sweet', 'menu_festive_cheese-cake.webp', false, true, 8) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;
insert into public.menu_items (item_id, category_id, menu_name, price, discount_price, description, tags, asset_filename, is_barista_pick, is_available, sort_order) values ('MNU-041', 'CAT-FESTIVE', 'Festive Sharing Pastry Platter', 78000, 69000, 'Piring berbagi isi potongan Basque Cheesecake, Cinnamon Roll, dan Fudgy Brownies untuk teman ngopi berdua.', 'Sweet,Creamy,Seasonal,Best-Seller', 'menu_festive_cheese-cake.webp', true, true, 9) on conflict (item_id) do update set category_id = excluded.category_id, menu_name = excluded.menu_name, price = excluded.price, discount_price = excluded.discount_price, description = excluded.description, tags = excluded.tags, asset_filename = excluded.asset_filename, is_barista_pick = excluded.is_barista_pick, is_available = excluded.is_available, sort_order = excluded.sort_order;

-- Tags Master (12 tags)
insert into public.tags_master (tag_id, tag_label, tag_group, show_in_quick_bar, sort_order) values ('TAG-SWEET', 'Sweet', 'flavor', true, 1) on conflict (tag_id) do update set tag_label = excluded.tag_label, tag_group = excluded.tag_group, show_in_quick_bar = excluded.show_in_quick_bar, sort_order = excluded.sort_order;
insert into public.tags_master (tag_id, tag_label, tag_group, show_in_quick_bar, sort_order) values ('TAG-MOCKTAIL', 'Mocktail', 'flavor', true, 2) on conflict (tag_id) do update set tag_label = excluded.tag_label, tag_group = excluded.tag_group, show_in_quick_bar = excluded.show_in_quick_bar, sort_order = excluded.sort_order;
insert into public.tags_master (tag_id, tag_label, tag_group, show_in_quick_bar, sort_order) values ('TAG-STRONG', 'Strong', 'flavor', false, 3) on conflict (tag_id) do update set tag_label = excluded.tag_label, tag_group = excluded.tag_group, show_in_quick_bar = excluded.show_in_quick_bar, sort_order = excluded.sort_order;
insert into public.tags_master (tag_id, tag_label, tag_group, show_in_quick_bar, sort_order) values ('TAG-CREAMY', 'Creamy', 'flavor', false, 4) on conflict (tag_id) do update set tag_label = excluded.tag_label, tag_group = excluded.tag_group, show_in_quick_bar = excluded.show_in_quick_bar, sort_order = excluded.sort_order;
insert into public.tags_master (tag_id, tag_label, tag_group, show_in_quick_bar, sort_order) values ('TAG-SAVORY', 'Savory', 'flavor', false, 5) on conflict (tag_id) do update set tag_label = excluded.tag_label, tag_group = excluded.tag_group, show_in_quick_bar = excluded.show_in_quick_bar, sort_order = excluded.sort_order;
insert into public.tags_master (tag_id, tag_label, tag_group, show_in_quick_bar, sort_order) values ('TAG-REFRESHING', 'Refreshing', 'flavor', false, 6) on conflict (tag_id) do update set tag_label = excluded.tag_label, tag_group = excluded.tag_group, show_in_quick_bar = excluded.show_in_quick_bar, sort_order = excluded.sort_order;
insert into public.tags_master (tag_id, tag_label, tag_group, show_in_quick_bar, sort_order) values ('TAG-ICED', 'Iced', 'temperature', false, 7) on conflict (tag_id) do update set tag_label = excluded.tag_label, tag_group = excluded.tag_group, show_in_quick_bar = excluded.show_in_quick_bar, sort_order = excluded.sort_order;
insert into public.tags_master (tag_id, tag_label, tag_group, show_in_quick_bar, sort_order) values ('TAG-HOT', 'Hot', 'temperature', false, 8) on conflict (tag_id) do update set tag_label = excluded.tag_label, tag_group = excluded.tag_group, show_in_quick_bar = excluded.show_in_quick_bar, sort_order = excluded.sort_order;
insert into public.tags_master (tag_id, tag_label, tag_group, show_in_quick_bar, sort_order) values ('TAG-NOMILK', 'No-Milk', 'dietary', false, 9) on conflict (tag_id) do update set tag_label = excluded.tag_label, tag_group = excluded.tag_group, show_in_quick_bar = excluded.show_in_quick_bar, sort_order = excluded.sort_order;
insert into public.tags_master (tag_id, tag_label, tag_group, show_in_quick_bar, sort_order) values ('TAG-OAT', 'Oat-Option', 'dietary', false, 10) on conflict (tag_id) do update set tag_label = excluded.tag_label, tag_group = excluded.tag_group, show_in_quick_bar = excluded.show_in_quick_bar, sort_order = excluded.sort_order;
insert into public.tags_master (tag_id, tag_label, tag_group, show_in_quick_bar, sort_order) values ('TAG-BESTSELLER', 'Best-Seller', 'promo', false, 11) on conflict (tag_id) do update set tag_label = excluded.tag_label, tag_group = excluded.tag_group, show_in_quick_bar = excluded.show_in_quick_bar, sort_order = excluded.sort_order;
insert into public.tags_master (tag_id, tag_label, tag_group, show_in_quick_bar, sort_order) values ('TAG-SEASONAL', 'Seasonal', 'promo', false, 12) on conflict (tag_id) do update set tag_label = excluded.tag_label, tag_group = excluded.tag_group, show_in_quick_bar = excluded.show_in_quick_bar, sort_order = excluded.sort_order;

-- Facilities (6 facilities)
insert into public.facilities (facility_id, facility_name, short_desc, asset_filename, sort_order, is_active) values ('FAC-001', 'Outdoor Seating', NULL, 'fac_outdoor_seating.webp', 1, true) on conflict (facility_id) do update set facility_name = excluded.facility_name, short_desc = excluded.short_desc, asset_filename = excluded.asset_filename, sort_order = excluded.sort_order, is_active = excluded.is_active;
insert into public.facilities (facility_id, facility_name, short_desc, asset_filename, sort_order, is_active) values ('FAC-002', 'Smoking Area', NULL, 'fac_smoking_area.webp', 2, true) on conflict (facility_id) do update set facility_name = excluded.facility_name, short_desc = excluded.short_desc, asset_filename = excluded.asset_filename, sort_order = excluded.sort_order, is_active = excluded.is_active;
insert into public.facilities (facility_id, facility_name, short_desc, asset_filename, sort_order, is_active) values ('FAC-003', 'Non-Smoking Area', NULL, 'fac_non_smoking.webp', 3, true) on conflict (facility_id) do update set facility_name = excluded.facility_name, short_desc = excluded.short_desc, asset_filename = excluded.asset_filename, sort_order = excluded.sort_order, is_active = excluded.is_active;
insert into public.facilities (facility_id, facility_name, short_desc, asset_filename, sort_order, is_active) values ('FAC-004', 'Meeting Room', NULL, 'fac_meeting_room.webp', 4, true) on conflict (facility_id) do update set facility_name = excluded.facility_name, short_desc = excluded.short_desc, asset_filename = excluded.asset_filename, sort_order = excluded.sort_order, is_active = excluded.is_active;
insert into public.facilities (facility_id, facility_name, short_desc, asset_filename, sort_order, is_active) values ('FAC-005', 'Free Wi-Fi', NULL, 'fac_free_wifi.webp', 5, true) on conflict (facility_id) do update set facility_name = excluded.facility_name, short_desc = excluded.short_desc, asset_filename = excluded.asset_filename, sort_order = excluded.sort_order, is_active = excluded.is_active;
insert into public.facilities (facility_id, facility_name, short_desc, asset_filename, sort_order, is_active) values ('FAC-006', 'Mushola', NULL, 'fac_mushola.webp', 6, true) on conflict (facility_id) do update set facility_name = excluded.facility_name, short_desc = excluded.short_desc, asset_filename = excluded.asset_filename, sort_order = excluded.sort_order, is_active = excluded.is_active;

-- Sync Meta & Auto-Assign Role Admin untuk user yang ada di auth.users
insert into public.developer_sync_meta (id, last_status)
values ('default', 'seeded_from_runtime_store')
on conflict (id) do nothing;

insert into public.user_profiles (id, email, role)
select id, email, 'admin'
from auth.users
where email = 'admin@garducoffee.com'
on conflict (id) do update set role = 'admin';
