import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { resolveAssetUrl } from "@/lib/assets";
import { SUPABASE_STORAGE_BUCKET } from "@/lib/supabase/config";
import { requireDeveloper } from "@/lib/supabase/require-developer";

const ALLOWED_MIMES = new Set([
  "image/webp",
  "image/png",
  "image/jpeg",
  "image/jpg",
  "video/mp4",
]);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_VIDEO_BYTES = 15 * 1024 * 1024; // 15 MB

function sanitizeExactStorageFilename(rawName: string): string {
  return rawName
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .split("/")
    .map((segment) =>
      segment
        .trim()
        .replace(/\s+/g, "-")
        .replace(/[^a-zA-Z0-9._-]/g, ""),
    )
    .filter(Boolean)
    .join("/");
}

/**
 * POST /api/dev/assets/bulk-upload
 * Multi-file uploader preserving EXACT filenames (or `exactTargetKey` when resolving a Missing Asset)
 * so uploaded assets automatically match `asset_filename` values imported from Google Sheets.
 */
export async function POST(request: Request) {
  const gate = await requireDeveloper();
  if (!gate.authorized) return gate.response;

  try {
    const { serviceClient } = gate;
    const formData = await request.formData();

    const files = formData
      .getAll("files")
      .filter((entry): entry is File => entry instanceof File);

    const exactTargetKey = String(formData.get("exactTargetKey") ?? "").trim();
    const optionalPrefix = String(formData.get("folderPrefix") ?? "").trim();

    if (files.length === 0) {
      return NextResponse.json(
        { error: "Tidak ada file yang dipilih untuk diunggah." },
        { status: 400 },
      );
    }

    const uploaded: {
      originalName: string;
      storageKey: string;
      publicUrl: string;
    }[] = [];
    const failed: { originalName: string; error: string }[] = [];

    for (const file of files) {
      const mime = file.type.toLowerCase();
      if (!ALLOWED_MIMES.has(mime)) {
        failed.push({
          originalName: file.name,
          error: "Format wajib .webp, .png, .jpg, atau .mp4.",
        });
        continue;
      }

      const isVideo = mime === "video/mp4";
      const maxSize = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
      if (file.size > maxSize) {
        failed.push({
          originalName: file.name,
          error: isVideo
            ? "Ukuran video melebihi 15 MB."
            : "Ukuran gambar melebihi 5 MB.",
        });
        continue;
      }

      // Preserve exact filename so Spreadsheet `asset_filename` links automatically
      let targetKey =
        files.length === 1 && exactTargetKey
          ? sanitizeExactStorageFilename(exactTargetKey)
          : sanitizeExactStorageFilename(file.name);

      if (optionalPrefix && !exactTargetKey && !targetKey.includes("/")) {
        targetKey = `${sanitizeExactStorageFilename(optionalPrefix)}/${targetKey}`;
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const { error } = await serviceClient.storage
        .from(SUPABASE_STORAGE_BUCKET)
        .upload(targetKey, buffer, {
          contentType: mime,
          upsert: true,
        });

      if (error) {
        failed.push({
          originalName: file.name,
          error: error.message,
        });
      } else {
        uploaded.push({
          originalName: file.name,
          storageKey: targetKey,
          publicUrl: resolveAssetUrl(targetKey),
        });
      }
    }

    revalidatePath("/");
    revalidatePath("/menu");

    return NextResponse.json({
      ok: failed.length === 0,
      uploadedCount: uploaded.length,
      failedCount: failed.length,
      uploaded,
      failed,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menjalankan bulk upload.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
