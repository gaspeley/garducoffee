# F&B DIGITAL STOREFRONT & QR-MENU — MASTER GUIDELINE BIBLE

Dokumen referensi operasional, manajemen aset, pemetaan perubahan UI, otomasi Google Sheets dua arah, dan standar maintenance untuk template **White-Label F&B Storefront & Digital QR-Menu** (_Pilot: Gardu Coffee_).

---

## 1. Pemisahan 3 Role Pengguna (RBAC)

| Role                     | Jalur Akses              | Hak Akses Utama                                                                                                                                      | Batasan Isolasi                                                                                                       |
| :----------------------- | :----------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------- |
| **Customer (Publik)**    | `/` & `/menu`            | Melihat profil brand, promo, fasilitas, katalog QR menu, filter tag, & navigasi GPS Maps.                                                            | Read-only, `0ms` beban auth middleware, tidak melihat link `/manage` atau `/dev`.                                     |
| **Admin (Staf / Owner)** | Login via `/manage`      | Inline edit WYSIWYG (ikon **Pensil** pojok kanan atas) untuk mengganti foto/video, teks, harga, diskon, jam buka, & toggle _Sold Out_ harian.        | Tidak bisa menambah/menghapus struktur, tidak melihat info Google Sheets, dan mendapat **`404`** jika membuka `/dev`. |
| **Developer (Agency)**   | Login `/manage` → `/dev` | Akses penuh **Developer Control Studio** (4 Tab): Two-Way Google Sheets Sync, Structure Builder, Bulk Asset Audit, serta Brand Hex Theme & GPS Maps. | Terisolasi lewat dynamic import & `requireDeveloper()` server gate.                                                   |

---

## 2. Letak File Aset & Prioritas Penyimpanan

1. **Cloud Utama (Production Live): Supabase Storage — Bucket `brand-assets` (Public)**
   - `brand-assets/` _(root)_ → Lokasi hasil **Bulk Upload** yang mencocokkan nama file persis dengan kolom `asset_filename` di Google Spreadsheet.
   - `brand-assets/brand/` → Logo & aset identitas brand.
   - `brand-assets/banners/` → Media Hero, Promo Carousel 16:9, & Event Carousel 16:9 (`.webp`, `.png`, `.jpg`, `.mp4`).
   - `brand-assets/categories/` → Sampul kotak 1:1 kategori di Home.
   - `brand-assets/menu/` → Foto produk **transparan / cutout** (`.webp` / `.png`).
   - `brand-assets/facilities/` → Foto latar kartu fasilitas.
2. **Lokal Repository (`public/assets/`)**:
   - Menyimpan 23 aset starter `.webp` bawaan template serta gambar pengaman `public/assets/placeholders/default-fallback.webp` agar website tidak pernah menampilkan ikon _broken image_ bila ada aset baru yang belum sempat diunggah ke Storage.

---

## 3. Spesifikasi Media & Konvensi Penamaan File

Seluruh nama file disarankan menggunakan huruf kecil tanpa spasi (**`kebab-case`**):

| Slot Visual                             | Rasio & Resolusi Resmi                | Format Didukung                 | Maks Ukuran                      | Nama File Resmi Saat Ini                                                                                                                       | Catatan Penting                                                                                                                               |
| :-------------------------------------- | :------------------------------------ | :------------------------------ | :------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------- |
| **Brand Logos**                         | `342×440` (Hero) & `322×124` (Footer) | `.png`, `.webp` Transparan      | **5 MB**                         | `brand_logo_gardu.png`<br/>`brand_logo_gardu_bawah.png`                                                                                        | Emblem ilustrasi untuk Hero & wordmark oranye untuk Footer.                                                                                   |
| **Hero Storefront**                     | `1080×900` (`6:5` mobile)             | `.webp`, `.jpg`, `.png`, `.mp4` | Gambar **5 MB**, Video **15 MB** | `banner_hero_01.webp`                                                                                                                          | Area tengah untuk emblem, bawah untuk cerita singkat.                                                                                         |
| **Promo & Event Banner (+ Sub-Banner)** | `1080×608` (`16:9`)                   | `.webp`, `.jpg`, `.png`, `.mp4` | Gambar **5 MB**, Video **15 MB** | `banner_promo_01.webp`, `banner_promo_02.webp`<br/>`banner_event_01.webp`, `banner_event_02.webp`                                              | Mendukung Slide Carousel utama + **Stacked Sub-Banner** tepat di bawahnya (`cta_label = STACKED_SUB_BANNER` atau ID `-SUB`).                  |
| **Category Cover 2×2**                  | `344×344` (`1:1`)                     | `.webp`, `.jpg`, `.png`         | **5 MB**                         | `cat_cover_coffee.webp`, `cat_cover_drinks.webp`, `cat_cover_food.webp`, `cat_cover_festive.webp`                                              | Foto moody agar teks serif putih di tengah kontras.                                                                                           |
| **Menu Card Studio Photo**              | `677×311` (`~2.18:1`)                 | `.webp`, `.png`, `.jpg`         | **5 MB**                         | `menu_coffee_iced-americano.webp`, `menu_drinks_iced-matcha.webp`, `menu_food_mie-kuah.webp`, `menu_festive_cheese-cake.webp`                  | Foto studio _full-card_ berlatar _dark charcoal_ `#232323`: objek produk di paruh kiri, ruang kosong gelap di paruh kanan untuk teks & harga. |
| **Facilities Strip**                    | `697×121` (`~5.76:1`)                 | `.webp`, `.jpg`, `.png`         | **5 MB**                         | `fac_outdoor_seating.webp`, `fac_smoking_area.webp`, `fac_non_smoking.webp`, `fac_meeting_room.webp`, `fac_free_wifi.webp`, `fac_mushola.webp` | Fokus objek di sisi kanan; sisi kiri otomatis diberi gradasi gelap untuk judul.                                                               |

---

## 4. Tata Cara Mengupload Gambar & Video (3 Jalur)

### A. Jalur Harian Admin (Inline Edit ala Instagram)

1. Buka `/manage` dan login menggunakan akun **Admin**.
2. Klik tombol **Pensil** di pojok kanan atas blok atau kartu menu yang ingin diganti medianya.
3. Klik **`Ganti Media`** di sudut kotak pratinjau, pilih file gambar (`≤ 5 MB`) atau video `.mp4` khusus banner (`≤ 15 MB`).
4. Pastikan pratinjau tampil sesuai, lalu klik **`Simpan`**.

### B. Jalur Massal Developer (Bulk Drag & Drop + Missing Asset Audit)

1. Siapkan file gambar produk di komputer dengan nama persis seperti yang tertulis di kolom `asset_filename` Google Sheet.
2. Buka `/dev` → **Tab 3: Asset Manager & Audit**.
3. Pastikan dropdown prefix berada di **`Root Bucket (Exact Sheet Filename)`**, lalu **Drag & Drop** puluhan file sekaligus ke kotak upload.
4. Periksa tabel **Storage Naming Audit (Missing Assets)** di bawahnya: jika ada nama file di database/Sheet yang belum terunggah, klik tombol **`Upload Exact File`** tepat pada baris tersebut.

### C. Jalur Sinkronisasi Penuh 1-Klik (Spreadsheet + Storage + DB)

- Taruh aset resmi di folder `aset/` & `public/assets/`, lalu jalankan:
  ```powershell
  npm.cmd run sync:init
  ```
  Skrip `scripts/sync-all-initial.ts` otomatis menyinkronkan ke-6 tab Google Spreadsheet (73 baris termasuk 41 item menu), mengunggah ke-21 aset resmi ke bucket `brand-assets`, serta menyelaraskan cache database.

---

## 7. Deployment: Vercel (Full-Stack Dynamic) vs GitHub Pages (Static Showcase)

1. **Full-Stack Production (Direkomendasikan: Vercel / Node Server):**
   - Mendukung penuh fitur Login `/manage`, Inline Edit Admin, Developer Studio `/dev`, dan Two-Way Google Sheets Sync API.
2. **GitHub Pages Static Showcase (Otomatis via `.github/workflows/deploy-pages.yml`):**
   - Setiap `git push` ke branch `main` otomatis mengekspor halaman Customer (`/` dan `/menu`) beserta deck presentasi di `/guideline/` ke `https://<username>.github.io/<repo-name>/` lengkap dengan penyesuaian `basePath` aset otomatis.
   - Aktifkan di GitHub Repository: **Settings → Pages → Build and deployment → Source: `GitHub Actions`**.

---

## 5. Peta Bagian Website & Tempat Mengubahnya

| Bagian UI                        | Cara Ubah Konten Harian (Admin)                                                                                                 | Cara Ubah Struktur / Tema / Kode (Developer)                                                             |
| :------------------------------- | :------------------------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------- |
| **Hero Section (`/`)**           | Klik Pensil Hero → ubah foto/video, Tagline, & Story Text.                                                                      | Emblem SVG di `src/components/shared/GarduLogoEmblem.tsx`.                                               |
| **Promo & Event Carousel (`/`)** | Geser ke slide aktif → klik Pensil → ubah media, judul, subjudul, & CTA link.                                                   | Tambah/hapus/reorder slide di `/dev` → **Tab 2 (Banners)** atau tab `02_Home_Banners`.                   |
| **Menu Preview 2×2 (`/`)**       | Klik Pensil tiap kotak kategori → ubah foto cover & nama kategori.                                                              | Tambah/urutkan kategori di `/dev` → **Tab 2 (Categories)** atau tab `03_Menu_Categories`.                |
| **Facilities (`/`)**             | Klik Pensil tiap kartu fasilitas → ubah foto, judul, & deskripsi singkat.                                                       | Tambah/hapus/reorder fasilitas di `/dev` → **Tab 2 (Facilities)** atau tab `06_Facilities`.              |
| **Footer Info (`/` & `/menu`)**  | Klik Pensil Footer → ubah Jam Buka, Alamat, No. WA, link IG & TikTok.                                                           | Koordinat GPS (`maps_lat`, `maps_lng`, `maps_place_id`) di `/dev` → **Tab 4**.                           |
| **Sticky Top Bar (`/menu`)**     | Mengikuti kategori & quick-tags aktif secara otomatis.                                                                          | Centang _Tampilkan di Sticky Quick Bar_ pada `/dev` → **Tab 2 (Master Tags)**.                           |
| **Kartu Menu (`/menu`)**         | Klik Pensil kartu menu → ubah foto cutout, nama, harga, harga diskon, deskripsi, toggle _Tersedia / Sold Out_ & _Barista Pick_. | Tambah/hapus menu & edit daftar `tags` rasa di `/dev` → **Tab 2 (Menu Items)** atau tab `04_Menu_Items`. |
| **Warna Tema Brand**             | — _(Khusus Developer)_                                                                                                          | Buka `/dev` → **Tab 4 (Brand Theme & Maps)** → pilih warna `Primary`, `Accent`, & `Card` → Simpan.       |

---

## 6. Komplimen Penting: Maintenance, Otomasi & Keamanan

1. **SOP Two-Way Google Sheets Sync:**
   - **Sebelum Pull dari Sheet:** Selalu jalankan **`Preview Pull (Dry Run)`** di `/dev` Tab 1 dan pastikan `0 Error Validasi` sebelum menekan **`Apply Pull from Sheet`**.
   - **Silent Auto-Push:** Editan Admin otomatis masuk ke `sheet_sync_queue` dan dikirim ke Google Sheet di belakang layar. Bila koneksi Google sempat gagal, data website **tetap aman** dan Developer cukup menekan **`Retry Failed`** di `/dev` Tab 1.
2. **Keamanan Environment Variables (`.env.local` / Vercel):**
   - Wajib terpasang di server: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_SHEET_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`.
   - **Dilarang keras** memberi awalan `NEXT_PUBLIC_` pada `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_SHEET_ID`, atau `GOOGLE_PRIVATE_KEY`.
   - Bagikan akses Google Sheet hanya ke alamat `GOOGLE_SERVICE_ACCOUNT_EMAIL` sebagai **Editor**.
3. **Optimasi Performa & Housekeeping Berkala:**
   - Kompres foto produk `.webp` ke kisaran **100–300 KB** dan video banner `.mp4` tanpa audio ke **2–6 MB** (5–10 detik) agar pemuatan scan QR meja di jaringan seluler tetap di bawah 1.2 detik.
   - Setiap 3 bulan, bersihkan histori antrean lama di Supabase SQL Editor:
     ```sql
     DELETE FROM public.sheet_sync_queue
     WHERE status = 'synced' AND synced_at < now() - interval '90 days';
     ```
   - Pada mesin lokal Windows/OneDrive, selalu hentikan `npm run dev` (`Ctrl + C`) sebelum menjalankan `npm run build` agar cache folder `.next` tidak saling menimpa.
