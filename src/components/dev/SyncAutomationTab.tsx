"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  Clock,
  Copy,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
  RotateCcw,
  SearchCheck,
} from "lucide-react";
import { DeveloperSyncMeta, SheetSyncQueueItem } from "@/types/schema";
import type { PullSyncReport } from "@/lib/sync/pull-from-sheet";

interface SyncStatusResponse {
  ok: boolean;
  sheetConfigured: boolean;
  serviceAccountEmail: string | null;
  meta: DeveloperSyncMeta;
  counts: {
    pending: number;
    failed: number;
    synced: number;
  };
  recentQueue: SheetSyncQueueItem[];
  error?: string;
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "Belum pernah";
  try {
    return new Date(iso).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function SyncAutomationTab({
  onNotifyAction: onNotify,
}: {
  onNotifyAction: (msg: string, variant?: "success" | "error") => void;
}) {
  const [statusData, setStatusData] = useState<SyncStatusResponse | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [dryRunReport, setDryRunReport] = useState<PullSyncReport | null>(null);

  const loadStatus = useCallback(async () => {
    setIsLoadingStatus(true);
    try {
      const res = await fetch("/api/dev/sync/status", { cache: "no-store" });
      const json = (await res.json()) as SyncStatusResponse;
      if (res.ok && json.ok) {
        setStatusData(json);
      }
    } catch {
      // Keep previous state
    } finally {
      setIsLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleInitHeaders = async (exportCurrentData: boolean) => {
    const actionKey = exportCurrentData ? "export" : "headers";
    setBusyAction(actionKey);
    try {
      const res = await fetch("/api/dev/sync/init-headers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exportCurrentData }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Gagal menginisialisasi Google Sheet.");
      }
      onNotify(
        exportCurrentData
          ? `Berhasil mengekspor ${json.rowsExported} baris ke 6 tab Google Sheet.`
          : "Header 6 tab Google Sheet berhasil disiapkan.",
      );
      await loadStatus();
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal inisialisasi Sheet.",
        "error",
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handlePull = async (dryRun: boolean) => {
    const actionKey = dryRun ? "dry-run" : "apply-pull";
    setBusyAction(actionKey);
    try {
      const res = await fetch("/api/dev/sync/pull", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dryRun }),
      });
      const json = (await res.json()) as PullSyncReport & { error?: string };
      if (!res.ok && json.error) {
        throw new Error(json.error);
      }

      setDryRunReport(json);

      if (dryRun) {
        if (json.errors.length > 0) {
          onNotify(
            `Dry Run menemukan ${json.errors.length} error validasi pada Sheet.`,
            "error",
          );
        } else {
          onNotify(
            `Preview siap: +${json.totalToInsert} baris baru, ~${json.totalToUpdate} pembaruan.`,
          );
        }
      } else if (json.applied) {
        onNotify(
          `Pull selesai! +${json.totalToInsert} ditambahkan, ~${json.totalToUpdate} diperbarui ke Supabase.`,
        );
        setDryRunReport(null);
        await loadStatus();
      }
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Operasi Pull gagal.",
        "error",
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handlePushQueue = async (retryFailed: boolean) => {
    const actionKey = retryFailed ? "retry-failed" : "push-now";
    setBusyAction(actionKey);
    try {
      const res = await fetch("/api/dev/sync/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ retryFailed }),
      });
      const json = await res.json();
      if (!res.ok && json.error) {
        throw new Error(json.error);
      }
      if (json.processed === 0) {
        onNotify("Tidak ada antrean pending untuk dikirim.");
      } else if (json.failed > 0) {
        onNotify(
          `Terkirim ${json.synced}, gagal ${json.failed}. Cek pesan error pada tabel antrean.`,
          "error",
        );
      } else {
        onNotify(
          `Berhasil menyinkronkan ${json.synced} perubahan ke Google Sheet.`,
        );
      }
      await loadStatus();
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal mengirim antrean.",
        "error",
      );
    } finally {
      setBusyAction(null);
    }
  };

  const copyServiceEmail = async () => {
    if (!statusData?.serviceAccountEmail) return;
    await navigator.clipboard.writeText(statusData.serviceAccountEmail);
    onNotify("Service Account email disalin ke clipboard.");
  };

  return (
    <div className="space-y-6">
      {/* Status Overview Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-content-light/10 bg-[#1B1D1C] p-4">
          <span className="font-sans text-[10px] font-semibold uppercase tracking-[0.15em] text-content-muted">
            Engine Connection
          </span>
          <div className="mt-2 flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                statusData?.sheetConfigured
                  ? "bg-emerald-400"
                  : "bg-brand-accent"
              }`}
            />
            <span className="font-sans text-sm font-semibold text-content-light">
              {statusData?.sheetConfigured
                ? "Google Sheets API Ready"
                : "Env Belum Lengkap"}
            </span>
          </div>
          {statusData?.serviceAccountEmail && (
            <button
              type="button"
              onClick={copyServiceEmail}
              title="Salin email Service Account untuk di-share sebagai Editor di Google Sheet"
              className="mt-2 inline-flex max-w-full items-center gap-1.5 truncate text-left font-sans text-[11px] text-content-muted transition-colors hover:text-content-light"
            >
              <Copy className="h-3 w-3 shrink-0 text-brand-accent" />
              <span className="truncate">{statusData.serviceAccountEmail}</span>
            </button>
          )}
        </div>

        <div className="rounded-2xl border border-content-light/10 bg-[#1B1D1C] p-4">
          <span className="font-sans text-[10px] font-semibold uppercase tracking-[0.15em] text-content-muted">
            Last Pull (Sheet → DB)
          </span>
          <p className="mt-2 font-sans text-sm font-semibold text-content-light">
            {formatDateTime(statusData?.meta?.last_import_from_sheet_at)}
          </p>
          <p className="mt-1 font-sans text-[11px] text-content-muted">
            Ordered relational upsert
          </p>
        </div>

        <div className="rounded-2xl border border-content-light/10 bg-[#1B1D1C] p-4">
          <span className="font-sans text-[10px] font-semibold uppercase tracking-[0.15em] text-content-muted">
            Last Push (DB → Sheet)
          </span>
          <p className="mt-2 font-sans text-sm font-semibold text-content-light">
            {formatDateTime(statusData?.meta?.last_push_to_sheet_at)}
          </p>
          <p className="mt-1 font-sans text-[11px] text-content-muted">
            Silent write-back automation
          </p>
        </div>

        <div className="rounded-2xl border border-content-light/10 bg-[#1B1D1C] p-4">
          <span className="font-sans text-[10px] font-semibold uppercase tracking-[0.15em] text-content-muted">
            Sync Queue Health
          </span>
          <div className="mt-2 flex items-baseline gap-3 font-sans">
            <span className="text-sm font-semibold text-amber-300">
              {statusData?.counts.pending ?? 0} Pending
            </span>
            <span className="text-sm font-semibold text-brand-accent">
              {statusData?.counts.failed ?? 0} Failed
            </span>
            <span className="text-xs text-emerald-400">
              {statusData?.counts.synced ?? 0} Synced
            </span>
          </div>
          <p className="mt-1 font-sans text-[11px] text-content-muted">
            Trigger `enqueue_sheet_sync()`
          </p>
        </div>
      </div>

      {/* Action Controls Panel */}
      <div className="rounded-2xl border border-content-light/10 bg-[#1B1D1C] p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h3 className="font-serif text-xl font-semibold text-content-light">
              Two-Way Spreadsheet Operations
            </h3>
            <p className="mt-0.5 font-sans text-xs text-content-muted">
              Gunakan Dry Run sebelum menerapkan Pull agar integritas relasi
              kategori dan harga selalu tervalidasi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* 1. Initialize Headers / Export DB */}
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => handleInitHeaders(false)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-content-light/20 bg-content-light/[0.04] px-3.5 py-2 font-sans text-xs font-medium text-content-light transition-colors hover:border-content-light/50 disabled:opacity-50"
            >
              {busyAction === "headers" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileSpreadsheet className="h-3.5 w-3.5 text-brand-accent" />
              )}
              <span>Init Empty Headers</span>
            </button>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => handleInitHeaders(true)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-content-light/25 bg-content-light/[0.07] px-4 py-2 font-sans text-xs font-medium text-content-light transition-colors hover:border-brand-accent hover:bg-brand-accent/20 disabled:opacity-50"
            >
              {busyAction === "export" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ArrowUpFromLine className="h-3.5 w-3.5 text-brand-accent" />
              )}
              <span>Initialize / Export DB to Sheet</span>
            </button>

            {/* 2. Preview Pull (Dry Run) */}
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => handlePull(true)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-brand-accent px-4 py-2 font-sans text-xs font-semibold text-content-light transition-opacity hover:opacity-95 disabled:opacity-50"
            >
              {busyAction === "dry-run" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <SearchCheck className="h-3.5 w-3.5" />
              )}
              <span>Preview Pull (Dry Run)</span>
            </button>

            {/* 3. Push Pending Edits Now */}
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => handlePushQueue(false)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/12 px-4 py-2 font-sans text-xs font-medium text-emerald-200 transition-colors hover:bg-emerald-500/20 disabled:opacity-50"
            >
              {busyAction === "push-now" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ArrowUpFromLine className="h-3.5 w-3.5" />
              )}
              <span>Push Pending Edits Now</span>
            </button>
          </div>
        </div>

        {/* Dry-Run Preview Report & Apply Confirmation */}
        {dryRunReport && (
          <div className="mt-5 rounded-2xl border border-brand-accent/35 bg-black/30 p-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h4 className="font-sans text-xs font-bold uppercase tracking-[0.14em] text-brand-accent">
                  Dry-Run Pull Preview Report
                </h4>
                <p className="mt-0.5 font-sans text-xs text-content-light/85">
                  Ringkasan: <strong>+{dryRunReport.totalToInsert}</strong>{" "}
                  baris baru, <strong>~{dryRunReport.totalToUpdate}</strong>{" "}
                  baris diperbarui,{" "}
                  <strong>{dryRunReport.totalUnchanged}</strong> tidak berubah.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDryRunReport(null)}
                  className="min-h-11 rounded-full border border-content-light/20 px-3.5 py-1.5 font-sans text-xs text-content-muted hover:text-content-light"
                >
                  Tutup Preview
                </button>
                {dryRunReport.canApply && (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => handlePull(false)}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-1.5 font-sans text-xs font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-50"
                  >
                    {busyAction === "apply-pull" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ArrowDownToLine className="h-3.5 w-3.5" />
                    )}
                    <span>Apply Pull from Sheet</span>
                  </button>
                )}
              </div>
            </div>

            {/* Per-Tab Diff Breakdown */}
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left font-sans text-xs">
                <thead>
                  <tr className="border-b border-content-light/10 text-[11px] uppercase tracking-wider text-content-muted">
                    <th className="py-2 pr-4">Sheet Tab</th>
                    <th className="py-2 pr-4">Supabase Table</th>
                    <th className="py-2 pr-4">Sheet Rows</th>
                    <th className="py-2 pr-4 text-emerald-400">+ Insert</th>
                    <th className="py-2 pr-4 text-amber-300">~ Update</th>
                    <th className="py-2 text-content-muted">= Unchanged</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-content-light/[0.06]">
                  {dryRunReport.tables.map((t) => (
                    <tr key={t.tab}>
                      <td className="py-2 pr-4 font-medium text-content-light">
                        {t.tab}
                      </td>
                      <td className="py-2 pr-4 text-content-muted">
                        {t.table}
                      </td>
                      <td className="py-2 pr-4">{t.sheetRows}</td>
                      <td className="py-2 pr-4 font-semibold text-emerald-400">
                        +{t.toInsert}
                      </td>
                      <td className="py-2 pr-4 font-semibold text-amber-300">
                        ~{t.toUpdate}
                      </td>
                      <td className="py-2 text-content-muted">{t.unchanged}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Validation Errors List */}
            {dryRunReport.errors.length > 0 && (
              <div className="mt-4 space-y-1.5 rounded-xl border border-brand-accent/40 bg-brand-accent/10 p-3">
                <div className="flex items-center gap-1.5 font-sans text-xs font-semibold text-brand-accent">
                  <AlertTriangle className="h-4 w-4" />
                  <span>
                    Ditemukan {dryRunReport.errors.length} Error Validasi
                    (Perbaiki di Sheet sebelum Apply):
                  </span>
                </div>
                <ul className="max-h-40 space-y-1 overflow-y-auto pl-5 font-sans text-xs text-content-light/90 list-disc">
                  {dryRunReport.errors.map((err, i) => (
                    <li key={`${err.tab}-${err.rowNumber}-${i}`}>
                      <strong>{err.tab}</strong> (Baris {err.rowNumber},{" "}
                      <code>{err.recordId}</code>): {err.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Live Queue Monitor (`sheet_sync_queue`) */}
      <div className="rounded-2xl border border-content-light/10 bg-[#1B1D1C] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-xl font-semibold text-content-light">
              Queue Monitor (`sheet_sync_queue`)
            </h3>
            <p className="font-sans text-xs text-content-muted">
              20 log mutasi terbaru dari Admin WYSIWYG maupun Structure Builder
            </p>
          </div>

          <div className="flex items-center gap-2">
            {(statusData?.counts.failed ?? 0) > 0 && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => handlePushQueue(true)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-brand-accent/45 bg-brand-accent/15 px-3.5 py-1.5 font-sans text-xs font-semibold text-content-light hover:bg-brand-accent disabled:opacity-50"
              >
                {busyAction === "retry-failed" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RotateCcw className="h-3.5 w-3.5" />
                )}
                <span>Retry Failed ({statusData?.counts.failed})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void loadStatus()}
              disabled={isLoadingStatus}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-content-light/20 px-3 py-1.5 font-sans text-xs text-content-light/85 hover:border-content-light/50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isLoadingStatus ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left font-sans text-xs">
            <thead>
              <tr className="border-b border-content-light/10 text-[11px] uppercase tracking-wider text-content-muted">
                <th className="py-2.5 pr-3">ID</th>
                <th className="py-2.5 pr-3">Created</th>
                <th className="py-2.5 pr-3">Target Tab</th>
                <th className="py-2.5 pr-3">Op</th>
                <th className="py-2.5 pr-3">Record ID</th>
                <th className="py-2.5 pr-3">Role</th>
                <th className="py-2.5 pr-3">Status</th>
                <th className="py-2.5">Synced / Error</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-content-light/[0.06]">
              {(statusData?.recentQueue ?? []).length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-8 text-center text-xs text-content-muted"
                  >
                    Belum ada antrean sinkronisasi tercatat.
                  </td>
                </tr>
              ) : (
                (statusData?.recentQueue ?? []).map((q) => (
                  <tr key={q.id} className="align-top">
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-content-muted">
                      #{q.id}
                    </td>
                    <td className="py-2.5 pr-3 whitespace-nowrap text-content-muted">
                      {formatDateTime(q.created_at)}
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-content-light">
                      {q.target_sheet_tab || q.table_name}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span className="rounded bg-content-light/10 px-1.5 py-0.5 font-mono text-[10px] text-content-light">
                        {q.operation}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-content-light">
                      {q.record_id}
                    </td>
                    <td className="py-2.5 pr-3 text-content-muted">
                      {q.changed_role || "system"}
                    </td>
                    <td className="py-2.5 pr-3">
                      {q.status === "synced" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          synced
                        </span>
                      ) : q.status === "failed" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-brand-accent/20 px-2 py-0.5 text-[10px] font-semibold text-brand-accent">
                          <AlertTriangle className="h-3 w-3" />
                          failed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                          <Clock className="h-3 w-3" />
                          pending
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 text-[11px] text-content-muted">
                      {q.error_message ? (
                        <span className="text-brand-accent">
                          {q.error_message}
                        </span>
                      ) : (
                        formatDateTime(q.synced_at)
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
