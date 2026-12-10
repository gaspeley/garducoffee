"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FolderUp,
  Loader2,
  RefreshCw,
  Upload,
} from "lucide-react";

interface MissingAssetRow {
  asset_filename: string;
  entity: string;
  recordId: string;
  recordLabel: string;
}

interface AuditResponse {
  ok: boolean;
  totalReferenced: number;
  presentInStorage: number;
  missingAssets: MissingAssetRow[];
  storageFiles: { name: string; size?: number }[];
}

export function AssetAuditTab({
  onNotifyAction: onNotify,
}: {
  onNotifyAction: (msg: string, variant?: "success" | "error") => void;
}) {
  const bulkInputRef = useRef<HTMLInputElement>(null);
  const quickUploadInputRef = useRef<HTMLInputElement>(null);

  const [audit, setAudit] = useState<AuditResponse | null>(null);
  const [isLoadingAudit, setIsLoadingAudit] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [folderPrefix, setFolderPrefix] = useState("");
  const [quickTargetKey, setQuickTargetKey] = useState<string | null>(null);

  const loadAudit = useCallback(async () => {
    setIsLoadingAudit(true);
    try {
      const res = await fetch("/api/dev/assets/audit", { cache: "no-store" });
      const json = (await res.json()) as AuditResponse;
      if (res.ok && json.ok) {
        setAudit(json);
      }
    } catch {
      // Ignore
    } finally {
      setIsLoadingAudit(false);
    }
  }, []);

  useEffect(() => {
    void loadAudit();
  }, [loadAudit]);

  const executeUpload = async (fileList: File[], exactTargetKey?: string) => {
    if (fileList.length === 0) return;
    setIsUploading(true);
    try {
      const formData = new FormData();
      fileList.forEach((f) => formData.append("files", f));
      if (exactTargetKey) {
        formData.append("exactTargetKey", exactTargetKey);
      } else if (folderPrefix) {
        formData.append("folderPrefix", folderPrefix);
      }

      const res = await fetch("/api/dev/assets/bulk-upload", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok && json.error) {
        throw new Error(json.error);
      }

      if (json.failedCount > 0) {
        onNotify(
          `Terunggah ${json.uploadedCount} file, gagal ${json.failedCount} file.`,
          "error",
        );
      } else {
        onNotify(
          `Berhasil mengunggah ${json.uploadedCount} aset ke bucket brand-assets.`,
        );
      }

      await loadAudit();
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Bulk upload gagal.",
        "error",
      );
    } finally {
      setIsUploading(false);
      setQuickTargetKey(null);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFiles = Array.from(e.dataTransfer.files ?? []);
    void executeUpload(droppedFiles);
  };

  return (
    <div className="space-y-6">
      {/* Drag & Drop Bulk Uploader */}
      <div className="rounded-2xl border border-content-light/10 bg-[#1B1D1C] p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <h3 className="font-serif text-xl font-semibold text-content-light">
              Bulk Upload ke Bucket `brand-assets`
            </h3>
            <p className="font-sans text-xs text-content-muted">
              Mempertahankan nama file asli (*exact filename match*) agar
              langsung tersambung dengan kolom `asset_filename` di Spreadsheet.
            </p>
          </div>

          <select
            value={folderPrefix}
            onChange={(e) => setFolderPrefix(e.target.value)}
            aria-label="Folder prefix opsional"
            className="min-h-11 w-full max-w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 font-sans text-xs text-content-light focus:border-brand-accent focus:outline-none sm:w-auto"
          >
            <option value="">Root Bucket (Exact Sheet Filename)</option>
            <option value="menu">menu/</option>
            <option value="banners">banners/</option>
            <option value="categories">categories/</option>
            <option value="facilities">facilities/</option>
            <option value="brand">brand/</option>
          </select>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => bulkInputRef.current?.click()}
          className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-10 text-center transition-colors sm:px-6 ${
            isDragging
              ? "border-brand-accent bg-brand-accent/10"
              : "border-content-light/20 bg-black/25 hover:border-content-light/45"
          }`}
        >
          {isUploading ? (
            <>
              <Loader2 className="h-7 w-7 animate-spin text-brand-accent" />
              <p className="mt-2 font-sans text-xs font-semibold text-content-light">
                Mengunggah file ke Supabase Storage...
              </p>
            </>
          ) : (
            <>
              <FolderUp className="h-7 w-7 text-brand-accent" />
              <p className="mt-2 font-sans text-sm font-medium text-content-light">
                Drag & drop puluhan file `.webp`, `.png`, `.jpg`, atau `.mp4` ke
                sini
              </p>
              <p className="mt-1 font-sans text-xs text-content-muted">
                Gambar maks 5 MB per file • Video banner `.mp4` maks 15 MB
              </p>
            </>
          )}
        </div>

        <input
          ref={bulkInputRef}
          type="file"
          multiple
          accept=".webp,.png,.jpg,.jpeg,.mp4,image/webp,image/png,image/jpeg,video/mp4"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            void executeUpload(files);
            e.target.value = "";
          }}
          className="hidden"
        />

        {/* Hidden single-file input for 1-click Missing Asset quick upload */}
        <input
          ref={quickUploadInputRef}
          type="file"
          accept=".webp,.png,.jpg,.jpeg,.mp4,image/webp,image/png,image/jpeg,video/mp4"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file && quickTargetKey) {
              void executeUpload([file], quickTargetKey);
            }
            e.target.value = "";
          }}
          className="hidden"
        />
      </div>

      {/* Missing Assets Audit Panel */}
      <div className="rounded-2xl border border-content-light/10 bg-[#1B1D1C] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-xl font-semibold text-content-light">
              Storage Naming Audit (Missing Assets)
            </h3>
            <p className="font-sans text-xs text-content-muted">
              Membandingkan `asset_filename` pada 5 tabel DB dengan file nyata
              di bucket `brand-assets` ({audit?.presentInStorage ?? 0} tersedia
              / {audit?.missingAssets.length ?? 0} belum diunggah ke Storage).
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadAudit()}
            disabled={isLoadingAudit}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-content-light/20 px-3.5 py-1.5 font-sans text-xs text-content-light hover:border-content-light/50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoadingAudit ? "animate-spin" : ""}`}
            />
            <span>Re-scan Bucket</span>
          </button>
        </div>

        {(audit?.missingAssets.length ?? 0) === 0 ? (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-3 font-sans text-xs text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              Seluruh `asset_filename` yang tercatat di database sudah tersedia
              di bucket Supabase Storage `brand-assets`!
            </span>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left font-sans text-xs">
              <thead>
                <tr className="border-b border-content-light/10 text-[11px] uppercase tracking-wider text-content-muted">
                  <th className="py-2.5 pr-4">Expected `asset_filename`</th>
                  <th className="py-2.5 pr-4">Table</th>
                  <th className="py-2.5 pr-4">Used By</th>
                  <th className="py-2.5 text-right">Quick Upload</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-content-light/[0.06]">
                {(audit?.missingAssets ?? []).map((item, idx) => (
                  <tr key={`${item.entity}-${item.recordId}-${idx}`}>
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-amber-300">
                      <span className="inline-flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-brand-accent" />
                        {item.asset_filename}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-content-muted">
                      {item.entity}
                    </td>
                    <td className="py-2.5 pr-4 text-content-light">
                      {item.recordLabel}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        disabled={isUploading}
                        onClick={() => {
                          setQuickTargetKey(item.asset_filename);
                          quickUploadInputRef.current?.click();
                        }}
                        className="inline-flex min-h-11 items-center gap-1 rounded-full border border-brand-accent/45 bg-brand-accent/15 px-3 py-1 text-[11px] font-medium text-content-light hover:bg-brand-accent"
                      >
                        <Upload className="h-3 w-3" />
                        <span>Upload Exact File</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
