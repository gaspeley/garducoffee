import { NextResponse } from "next/server";
import { resolveAssetUrl, toAssetSlug } from "@/lib/assets";
import { SUPABASE_STORAGE_BUCKET } from "@/lib/supabase/config";
import { getServerAuthState } from "@/lib/supabase/queries";
import {
  createSupabaseServerClient,
  createSupabaseServiceClient,
} from "@/lib/supabase/server";

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/webp": "webp",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
};

const ALLOWED_VIDEO_TYPES: Record<string, string> = {
  "video/mp4": "mp4",
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_VIDEO_BYTES = 15 * 1024 * 1024; // 15 MB

type UploadFolder = "brand" | "banners" | "categories" | "menu" | "facilities";
const VALID_FOLDERS = new Set<UploadFolder>([
  "brand",
  "banners",
  "categories",
  "menu",
  "facilities",
]);

function buildConventionStoragePath(options: {
  folder: UploadFolder;
  slugHint: string;
  slotHint?: string;
  ext: string;
}): string {
  const { folder, slugHint, slotHint, ext } = options;
  const slug = toAssetSlug(slugHint);
  const stamp = Date.now().toString(36);

  switch (folder) {
    case "brand":
      return `brand/brand_${slug}-${stamp}.${ext}`;
    case "banners": {
      const cleanSlot = toAssetSlug(slotHint || "promo");
      return `banners/banner_${cleanSlot}_${slug}-${stamp}.${ext}`;
    }
    case "categories":
      return `categories/cat_cover_${slug}-${stamp}.${ext}`;
    case "menu":
      return `menu/menu_${slug}-${stamp}.${ext}`;
    case "facilities":
      return `facilities/fac_${slug}-${stamp}.${ext}`;
  }
}

export async function POST(request: Request) {
  try {
    const auth = await getServerAuthState();
    if (!auth.isAuthenticated || !auth.role) {
      return NextResponse.json(
        { error: "Sesi login tidak ditemukan atau telah berakhir." },
        { status: 401 },
      );
    }

    if (auth.role !== "admin" && auth.role !== "developer") {
      return NextResponse.json(
        { error: "Anda tidak memiliki izin untuk mengunggah aset." },
        { status: 403 },
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const rawFolder = String(
      formData.get("folder") ?? "menu",
    ).trim() as UploadFolder;
    const slugHint = String(formData.get("slugHint") ?? "").trim();
    const slotHint = String(formData.get("slot") ?? "promo").trim();

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File media tidak ditemukan dalam permintaan." },
        { status: 400 },
      );
    }

    if (!VALID_FOLDERS.has(rawFolder)) {
      return NextResponse.json(
        { error: "Target folder penyimpanan tidak valid." },
        { status: 400 },
      );
    }

    const mimeType = file.type.toLowerCase();
    const isImage = mimeType in ALLOWED_IMAGE_TYPES;
    const isVideo = mimeType in ALLOWED_VIDEO_TYPES;

    if (!isImage && !isVideo) {
      return NextResponse.json(
        {
          error:
            "Format file tidak didukung. Gunakan .webp, .png, .jpg untuk gambar atau .mp4 untuk video banner.",
        },
        { status: 400 },
      );
    }

    if (isVideo && rawFolder !== "banners") {
      return NextResponse.json(
        { error: "File video (.mp4) hanya diizinkan pada slot Banner." },
        { status: 400 },
      );
    }

    if (isImage && file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: "Ukuran gambar melebihi batas maksimal 5 MB." },
        { status: 400 },
      );
    }

    if (isVideo && file.size > MAX_VIDEO_BYTES) {
      return NextResponse.json(
        { error: "Ukuran video banner melebihi batas maksimal 15 MB." },
        { status: 400 },
      );
    }

    const ext = isVideo
      ? ALLOWED_VIDEO_TYPES[mimeType]
      : ALLOWED_IMAGE_TYPES[mimeType];

    const storagePath = buildConventionStoragePath({
      folder: rawFolder,
      slugHint: slugHint || file.name,
      slotHint,
      ext,
    });

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const userSupabase = await createSupabaseServerClient();
    let uploadError: { message: string } | null = null;

    const { error: userUploadErr } = await userSupabase.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .upload(storagePath, buffer, {
        contentType: mimeType,
        upsert: true,
      });

    if (userUploadErr) {
      // Fallback to verified server service role client if Storage RLS restricts authenticated role
      const serviceClient = createSupabaseServiceClient();
      if (serviceClient) {
        const { error: serviceUploadErr } = await serviceClient.storage
          .from(SUPABASE_STORAGE_BUCKET)
          .upload(storagePath, buffer, {
            contentType: mimeType,
            upsert: true,
          });
        uploadError = serviceUploadErr;
      } else {
        uploadError = userUploadErr;
      }
    }

    if (uploadError) {
      return NextResponse.json(
        { error: `Gagal mengunggah file ke Storage: ${uploadError.message}` },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      asset_filename: storagePath,
      public_url: resolveAssetUrl(storagePath),
      media_type: isVideo ? "video" : "image",
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Terjadi kesalahan server saat upload.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
