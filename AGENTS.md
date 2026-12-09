# MASTER GUIDELINE: F&B BRANDING & DIGITAL QR-MENU WEB APPLICATION

> **Target Environment:** Antigravity IDE / AI-Assisted Development  
> **Architecture Type:** Reusable White-Label F&B Template (Reference Pilot: _Gardu Coffee_)  
> **Core Focus:** High-Craft Brand Experience, Interactive Digital QR-Menu, Traffic-to-Store Conversion (Non-POS)

---

## 1. TECH STACK & SYSTEM ARCHITECTURE

| Layer                  | Technology                | Purpose & Implementation Rule                                                                               |
| :--------------------- | :------------------------ | :---------------------------------------------------------------------------------------------------------- |
| **Framework**          | **Next.js (App Router)**  | SSR/ISR untuk kecepatan muat maksimal saat scan QR dan SEO lokal (Google Maps/IG).                          |
| **Styling**            | **Tailwind CSS**          | Custom design tokens di `tailwind.config.ts` (dilarang menggunakan _arbitrary colors_ di luar palet brand). |
| **Animation**          | **Framer Motion**         | _Micro-interactions_, _tactile button press_, _bottom sheet_, dan _sticky rail transitions_.                |
| **Backend & Auth**     | **Supabase**              | PostgreSQL Database, Role-Based Access Control (RBAC), dan Storage Bucket untuk aset gambar/video.          |
| **Automation Engine**  | **Google Sheets API v4**  | Server-side _two-way sync_ menggunakan Google Service Account (terisolasi penuh di Next.js API Routes).     |
| **Media Optimization** | **Next/Image & WebP/MP4** | Wajib _lazy-loading_ dan kompresi otomatis; mendukung PNG/WebP transparan (_cutout_) untuk produk menu.     |

---

## 2. VISUAL IDENTITY & DESIGN SYSTEM (ANTI-SLOP MANDATE)

### 2.1 Filosofi Visual: _Warm Minimalism & Editorial Craft_

- **Dilarang keras (Anti-Slop):** Tidak boleh menggunakan _generic AI gradients_ (ungu/biru neon), _glassmorphism_ berlebihan, _drop-shadow_ tebal yang kotor, atau kartu putih kaku bergaya SaaS.
- **Karakter Utama:** Ruang napas (_whitespace_) terukur, tipografi editorial yang tegas namun hangat, dan fotografi produk _cutout_ (gelas/piring tanpa background) yang menonjol keluar dari kartu gelap.

### 2.2 Design Tokens (Configurable per Brand via `01_Brand_Config`)

| Token Variable           | Default Reference (_Gardu Coffee_)  | Usage                                                                                            |
| :----------------------- | :---------------------------------- | :----------------------------------------------------------------------------------------------- |
| `--color-bg-primary`     | `#0F3D39` (_Deep Pine / Dark Teal_) | Latar utama halaman Home, Menu, dan Footer.                                                      |
| `--color-accent-primary` | `#DF5A28` (_Burnt Orange_)          | Tipografi rel vertikal (`Menu`, `Facilities`, Kategori), tombol `Filter by Tag`, aksen logotype. |
| `--color-surface-card`   | `#1F2423` (_Dark Charcoal_)         | Kartu item menu dan _bottom sheet_ modal.                                                        |
| `--color-text-primary`   | `#F4F1EA` (_Warm Off-White_)        | Judul menu, teks narasi, informasi alamat & jam buka.                                            |
| `--color-text-muted`     | `#A3ABA8` (_Muted Sage Gray_)       | Deskripsi menu, _micro-tags_, teks _copyright_.                                                  |

---

## 3. UI LAYOUT & RESPONSIVE EDITORIAL SYSTEM

### 3.1 Sistem Grid Asimetris (1:2 Split Rail)

- **Referensi Mobile (`1080 × 1920 px` / Rasio `9:16`):**
  - **Kolom Kiri (Vertical Rail):** Proporsi **`33.3%`** (`360 px` pada kanvas `1080 px`). Berisi judul _section_ atau kategori yang diputar vertikal `-90deg` (_rotated typography_) dengan warna `--color-accent-primary`.
  - **Kolom Kanan (Content Area):** Proporsi **`66.7%`** (`720 px` pada kanvas `1080 px`). Berisi grid kategori, daftar kartu menu (`676 px` ref), atau kartu fasilitas.
- **Adaptasi Desktop (`16:9` Responsive Editorial Layout):**
  - Mempertahankan proporsi rata kiri-kanan yang identik dengan versi mobile agar konsistensi _brand identity_ terjaga.
  - **Left Rail:** Menempati **`25% - 30%`** lebar kontainer (`max-w-7xl mx-auto`) dan bersifat `position: sticky; top: 96px;` sehingga judul kategori tetap menemani pengguna saat _scrolling_.
  - **Right Content Area:** Menempati **`70% - 75%`** lebar kontainer (rata kanan). Khusus pada **Menu Page**, daftar kartu menu di sisi kanan otomatis melebar menjadi **2 Kolom Grid (`grid-cols-1 lg:grid-cols-2 gap-6`)** dengan tetap mempertahankan efek gambar _cutout_ yang sedikit menonjol di sisi kiri masing-masing kartu.

### 3.2 Anatomi Halaman & Pemisahan Jalur Masuk (_Entry Points_)

#### A. HOME PAGE (`/`) — _Jalur Link Bio Instagram & Google Maps_

1. **Hero Section (`ref height: 900px` | `min-h-[85vh]`):**
   - Foto/video _full-bleed_ eksterior/suasana kedai dengan _bottom dark gradient overlay_.
   - Logo emblem di tengah atas + narasi singkat brand (2-3 baris) di bagian bawah.
2. **Promo Banner (`ref height: 608px` | Rasio `16:9`):**
   - _Horizontal Carousel_ mendukung aset Gambar & Video (_autoplay muted loop_).
   - Dilengkapi _pagination dots_ minimalis di bagian bawah.
3. **Menu Preview (`ref height: 900px`):**
   - Rel kiri vertikal: `Menu`.
   - Sisi kanan: Grid `2×2` kotak kategori (`COFFEE`, `DRINKS`, `FOOD`, `FESTIVE`, rasio `1:1` / `360×360px` ref) dengan foto _overlay_ gelap dan teks kapital di tengah.
   - Di bawah grid: Tombol `Filter by Tags` yang mengarahkan ke `/menu` dengan modal filter terbuka.
4. **Facilities (`ref height: 900px`):**
   - Rel kiri vertikal: `Facilities`.
   - Sisi kanan: Daftar kartu horizontal bertumpuk (`120px` ref height per kartu) untuk _Outdoor Seating_, _Smoking Area_, _Non-Smoking Area_, _Meeting Room_, _Free Wi-Fi_, _Mushola_.
   - Wajib menerapkan efek _top & bottom gradient fade/peek_ agar terasa elegan saat di-scroll.
5. **Event Banner (`ref height: 608px` | Rasio `16:9`):**
   - _Carousel_ kedua khusus dokumentasi _event_, komunitas, atau _seasonal campaign_.
6. **Footer:**
   - Logotype brand, _Brewing Hours_, Alamat lengkap.
   - **Tombol Pil `Open in Maps`** (CTA utama navigasi).
   - _Copyright_, _Terms & Privacy_, dan ikon media sosial.

#### B. MENU PAGE (`/menu`) — _Jalur Scan QR Code Meja_

1. **Sticky Top Navigation Bar (`ref height: 80px`):**
   - _Horizontal scrollable pills_ untuk lompat cepat kategori & tag populer (`Coffee`, `Drink`, `Food`, `Festive`, `Sweet`, `Mocktail`).
   - Tombol pil oranye permanen di ujung kanan: `Filter by Tag`.
   - Tombol kecil "Home" (ikon rumah/logo mini) di ujung kiri untuk akses opsional ke `/`.
2. **Category Blocks (`ref height: 900px` per blok):**
   - Rel kiri vertikal (`sticky`): Nama kategori (`Coffee`, `Drinks`, `Food`, `Festive`).
   - Sisi kanan: Daftar **Menu Item Card**.
   - **Anatomi Menu Item Card:**
     - Latar `--color-surface-card` dengan sudut membulat lembut (`rounded-2xl`).
     - Foto produk _cutout_ (PNG/WebP transparan) di sisi kiri kartu, dibuat sedikit _overlap_ keluar batas atas/kiri kartu untuk kesan 3D editorial.
     - Sisi kanan dalam kartu: Nama Menu, Harga (tampilkan harga coret jika ada diskon), Deskripsi singkat (maks 2-3 baris), dan deretan _micro-tags_ kecil di bagian paling bawah.
     - Badge khusus (_subtle_) untuk item `is_barista_pick = true`.

---

## 4. UX, MOTION & INTERACTION STANDARDS

1. **Kenyamanan Scrolling:**
   - Gunakan _smooth scrolling_ untuk navigasi _anchor_ kategori.
   - _Carousel_ Promo & Event wajib menggunakan `scroll-snap-type: x mandatory` agar berhenti presisi di tengah saat digeser dengan jempol.
2. **Tactile Feedback & Motion (Framer Motion):**
   - Setiap tombol dan kartu menu wajib memiliki efek tekan fisik: `whileTap={{ scale: 0.97 }}` dengan transisi _spring_ (`stiffness: 400, damping: 25`).
   - _Scroll Reveal:_ Elemen muncul halus (`opacity: 0 -> 1`, `y: 16 -> 0`) tanpa mengganggu kecepatan baca.
3. **Pop-Up Modal & Bottom Sheet (Thumb-Friendly):**
   - **Klik Menu Card:** Membuka _Bottom Sheet_ (di mobile) atau _Centered Modal_ (di desktop) menampilkan foto produk besar, deskripsi penuh, daftar tag rasa, dan status ketersediaan (_Available / Sold Out_).
   - **Klik `Filter by Tag`:** Membuka _Bottom Sheet_ berisi grup tag (_Flavor_, _Category_, _Dietary_, _Promo_) dengan tombol `Apply Filter` dan `Reset`.
4. **Smart "Open in Maps" Deep Link:**
   - Tombol `Open in Maps` **wajib** menggunakan format Google Maps Directions API URL:
     ```text
     https://www.google.com/maps/dir/?api=1&destination={maps_lat_lng}&destination_place_id={maps_place_id}&travelmode=driving
     ```
   - **Hasil UX:** Saat pelanggan mengklik tombol di ponsel, aplikasi Google Maps langsung terbuka dalam mode **Rute Navigasi dari lokasi GPS terkini pelanggan menuju titik kedai**.

---

## 5. ROLE-BASED ACCESS CONTROL (RBAC) — 3 TIER SYSTEM

| Fitur / Hak Akses                             | 1. Customer (Public) |                       2. Admin (Owner / Staff)                        |        3. Developer (Agency)        |
| :-------------------------------------------- | :------------------: | :-------------------------------------------------------------------: | :---------------------------------: |
| **Login Required**                            |        Tidak         |                     Ya (`/login` — Role: `admin`)                     |  Ya (`/login` — Role: `developer`)  |
| **Tampilan Front-End (`/`, `/menu`)**         |        Publik        |                    **100% WYSIWYG identik publik**                    |  WYSIWYG + **Floating Dev Drawer**  |
| **Inline Edit (Ikon Edit Pojok Kanan Atas)**  |        Tidak         | **Ya** (Edit teks, harga, deskripsi, ganti gambar, toggle _Sold Out_) |               **Ya**                |
| **Tambah / Hapus Slot Banner (Gambar/Video)** |        Tidak         |                                 Tidak                                 |               **Ya**                |
| **Tambah / Hapus Kategori & Item Menu**       |        Tidak         |                                 Tidak                                 |               **Ya**                |
| **Akses Google Spreadsheet & Tombol Sync**    |        Tidak         |                     **TIDAK (Tersembunyi Total)**                     | **Ya (Full Import/Export Control)** |
| **Edit Global Brand Config & Naming Rules**   |        Tidak         |                                 Tidak                                 |               **Ya**                |

### 5.1 Spesifikasi UX Inline Edit untuk Role Admin (Ala _Edit Post Instagram_)

- Saat login sebagai `admin`, antarmuka tidak berubah menjadi _dashboard_ kaku yang membingungkan.
- Di pojok kanan atas setiap komponen yang boleh diedit (Hero text, Promo image, Menu Card, Facility Card, Footer address/hours), muncul **tombol ikon pensil/titik tiga mungil** (`bg-black/60 backdrop-blur-sm text-white rounded-full p-2`).
- Mengklik ikon tersebut membuka _quick modal_ khusus untuk item tersebut: ganti gambar (upload ke Supabase Storage), ubah teks/harga, atau _toggle_ status `Available / Sold Out`, lalu klik **Save**.

---

## 6. AUTOMATION PIPELINE & TWO-WAY SYNC ARCHITECTURE

### 6.1 Alur Data & Keamanan (_Zero Spreadsheet Exposure_ untuk Admin)

1. **Developer -> Website (Pull Sync):**
   - Developer membuka _Dev Drawer_ dan menekan tombol **"Sync from Master Spreadsheet"**.
   - Next.js Server Route (`/api/dev/sync-pull`) membaca 6 tab dari Google Sheets via Service Account, memvalidasi skema, dan melakukan _upsert_ ke tabel Supabase PostgreSQL.
2. **Admin -> Website -> Developer Spreadsheet (Silent Two-Way Write-Back):**
   - Ketika Admin melakukan edit (misal: mengubah harga _Iced Americano_ atau mengganti teks _Brewing Hours_) dan menekan **Save**:
     1. Data langsung diperbarui di Supabase DB agar perubahan _live_ seketika di web.
     2. Secara _asynchronous_ di _background_, Next.js Server Route (`/api/admin/update-item`) memanggil utilitas server-side `writeBackToSheet()` menggunakan `GOOGLE_SERVICE_ACCOUNT_KEY` dari `.env.local`.
     3. Baris yang sesuai di Google Spreadsheet milik Developer otomatis ter-update.
   - **Aturan Keamanan Ketat:** URL Spreadsheet, Sheet ID, dan log sinkronisasi **tidak pernah dikirim ke client-side** untuk role `admin` maupun `customer`. Admin sama sekali tidak mengetahui keberadaan Spreadsheet tersebut.

---

## 7. MASTER GOOGLE SPREADSHEET SCHEMA (6 RELATIONAL TABS)

Untuk _onboarding_ klien F&B baru, Developer cukup menduplikasi template Spreadsheet ini dan mengisi 6 tab berikut:

### Tab 1: `01_Brand_Config` (Key-Value atau Single Row)

| Column Name                      | Type   | Description / Example                               |
| :------------------------------- | :----- | :-------------------------------------------------- |
| `brand_name`                     | String | `Gardu Coffee`                                      |
| `story_text`                     | Text   | Narasi singkat di Hero Section.                     |
| `primary_hex`                    | Hex    | `#0F3D39`                                           |
| `accent_hex`                     | Hex    | `#DF5A28`                                           |
| `brewing_hours`                  | String | `08.00 - 21.00`                                     |
| `address_full`                   | Text   | Alamat lengkap kedai.                               |
| `maps_lat_lng`                   | String | `-6.902481,107.669123` (Untuk Directions Deep Link) |
| `maps_place_id`                  | String | Google Place ID resmi kedai.                        |
| `asset_base_url`                 | URL    | Base URL Supabase Storage bucket klien.             |
| `logo_asset`                     | String | `brand_logo-emblem.webp`                            |
| `ig_url`, `wa_url`, `tiktok_url` | URL    | Tautan sosial media di Footer.                      |

### Tab 2: `02_Home_Banners`

| Column Name      | Type        | Description / Example                                   |
| :--------------- | :---------- | :------------------------------------------------------ |
| `banner_id`      | String (PK) | `BNR-001`                                               |
| `section_slot`   | Enum        | `hero` / `promo` / `event`                              |
| `media_type`     | Enum        | `image` / `video`                                       |
| `asset_filename` | String      | `banner_promo_morning-bundle.webp` atau `hero_vibe.mp4` |
| `title`          | String      | Judul opsional / Alt text untuk SEO.                    |
| `cta_link`       | String      | Link tujuan saat banner diklik (opsional).              |
| `sort_order`     | Integer     | Urutan tampil di carousel (`1, 2, 3...`).               |
| `is_active`      | Boolean     | `TRUE` / `FALSE`                                        |

### Tab 3: `03_Menu_Categories`

| Column Name        | Type        | Description / Example                              |
| :----------------- | :---------- | :------------------------------------------------- |
| `category_id`      | String (PK) | `CAT-COFFEE`                                       |
| `category_name`    | String      | `Coffee` (Ditampilkan di rel vertikal & grid 2×2). |
| `home_cover_asset` | String      | `cat_cover_coffee.webp`                            |
| `sort_order`       | Integer     | `1, 2, 3, 4`                                       |
| `is_active`        | Boolean     | `TRUE` / `FALSE`                                   |

### Tab 4: `04_Menu_Items`

| Column Name       | Type        | Description / Example                                          |
| :---------------- | :---------- | :------------------------------------------------------------- |
| `item_id`         | String (PK) | `MNU-001`                                                      |
| `category_id`     | String (FK) | `CAT-COFFEE`                                                   |
| `menu_name`       | String      | `Iced Lorem Americano`                                         |
| `price`           | Integer     | `10000` (Format tampilan otomatis: `Rp. 10.000,-`)             |
| `discount_price`  | Integer     | Kosongkan jika tidak diskon.                                   |
| `description`     | Text        | Deskripsi singkat rasa/komposisi.                              |
| `tags`            | CSV String  | `Iced,Strong,No-Milk,Best-Seller`                              |
| `asset_filename`  | String      | `menu_coffee_iced-americano.webp` (Wajib transparan/_cutout_). |
| `is_barista_pick` | Boolean     | `TRUE` / `FALSE`                                               |
| `is_available`    | Boolean     | `TRUE` / `FALSE` (Admin dapat mengubah ini langsung).          |
| `sort_order`      | Integer     | Urutan dalam kategori.                                         |

### Tab 5: `05_Tags_Master`

| Column Name         | Type        | Description / Example                          |
| :------------------ | :---------- | :--------------------------------------------- |
| `tag_id`            | String (PK) | `TAG-SWEET`                                    |
| `tag_label`         | String      | `Sweet`                                        |
| `tag_group`         | Enum        | `flavor` / `temperature` / `dietary` / `promo` |
| `show_in_quick_bar` | Boolean     | `TRUE` jika muncul di sticky bar `/menu`.      |

### Tab 6: `06_Facilities`

| Column Name      | Type        | Description / Example                                   |
| :--------------- | :---------- | :------------------------------------------------------ |
| `facility_id`    | String (PK) | `FAC-001`                                               |
| `facility_name`  | String      | `Outdoor Seating`, `Smoking Area`, `Meeting Room`, dll. |
| `asset_filename` | String      | `fac_outdoor-seating.webp`                              |
| `sort_order`     | Integer     | `1, 2, 3...`                                            |
| `is_active`      | Boolean     | `TRUE` / `FALSE`                                        |

---

## 8. ASSET FILE NAMING CONVENTION (AUTOMATION RULE)

Agar kode otomatis me-resolve URL aset tanpa _broken image_, wajib mengikuti konvensi penamaan huruf kecil (_kebab-case_) tanpa spasi:

- **Brand Assets:** `brand_[nama-aset].webp` (contoh: `brand_logo-emblem.webp`)
- **Banners:** `banner_[slot]_[slug].[webp|mp4]` (contoh: `banner_promo_ramadan-pack.webp`)
- **Category Covers:** `cat_cover_[category-slug].webp` (contoh: `cat_cover_coffee.webp`)
- **Menu Cutouts:** `menu_[category-slug]_[menu-slug].webp` (contoh: `menu_coffee_iced-americano.webp`)
- **Facilities:** `fac_[facility-slug].webp` (contoh: `fac_meeting-room.webp`)

**Resolver Logic di Kode:**

```text
Full Asset URL = `${brandConfig.asset_base_url}/${asset_filename}`
Fallback Image = `/assets/placeholders/default-fallback.webp` (jika file belum diupload).
```

---

## 9. ANTIGRAVITY IMPLEMENTATION ROADMAP (PHASED EXECUTION)

Instruksikan Antigravity untuk membangun proyek ini secara bertahap agar kode tetap bersih dan terstruktur:

1. **Phase 1 — Foundation & Design Tokens:** Setup Next.js App Router, Tailwind CSS dengan CSS variables dari `01_Brand_Config`, dan struktur folder (`components/ui`, `components/home`, `components/menu`, `components/admin`, `components/dev`, `lib/supabase`, `lib/sheets`).
2. **Phase 2 — Core Customer Front-End (`/` & `/menu`):** Bangun sistem 1:2 Split Rail (_Mobile-First_ & _Desktop 2-Column Editorial_), Sticky Vertical Rail, Carousels, Facilities Stacked Fade, Menu Cards dengan _cutout overlap_, Bottom Sheet Filter/Detail, dan Smart `Open in Maps` Deep Link.
3. **Phase 3 — Supabase Schema & Auth (RBAC):** Buat tabel relasional sesuai 6 tab Spreadsheet, konfigurasi Row Level Security (RLS) untuk `public` (read-only), `admin` (update konten terbatas), dan `developer` (full CRUD).
4. **Phase 4 — Admin Inline Edit (WYSIWYG):** Pasang _wrapper_ `<EditableBlock>` yang hanya merender ikon edit pojok kanan atas jika `session.user.role === 'admin' || 'developer'`, lengkap dengan modal edit ala Instagram dan upload gambar ke Supabase Storage.
5. **Phase 5 — Developer Automation & Silent Two-Way Sync:** Bangun _Dev Drawer_ tersembunyi (untuk `sync-pull`, tambah/hapus banner & menu) serta server-side `writeBackToSheet()` yang otomatis menyinkronkan setiap editan Admin kembali ke Google Spreadsheet milik Developer.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
