import { NextResponse } from "next/server";
import { requireDeveloper } from "@/lib/supabase/require-developer";
import {
  getGoogleServiceAccountEmail,
  isGoogleSheetsConfigured,
} from "@/lib/sync/google-sheets-client";

export const dynamic = "force-dynamic";

export async function GET() {
  const gate = await requireDeveloper();
  if (!gate.authorized) return gate.response;

  try {
    const { serviceClient } = gate;

    const [metaRes, pendingRes, failedRes, syncedRes, recentLogsRes] =
      await Promise.all([
        serviceClient
          .from("developer_sync_meta")
          .select("*")
          .eq("id", 1)
          .maybeSingle(),
        serviceClient
          .from("sheet_sync_queue")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending"),
        serviceClient
          .from("sheet_sync_queue")
          .select("id", { count: "exact", head: true })
          .eq("status", "failed"),
        serviceClient
          .from("sheet_sync_queue")
          .select("id", { count: "exact", head: true })
          .eq("status", "synced"),
        serviceClient
          .from("sheet_sync_queue")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(20),
      ]);

    return NextResponse.json({
      ok: true,
      sheetConfigured: isGoogleSheetsConfigured(),
      serviceAccountEmail: getGoogleServiceAccountEmail() || null,
      meta: metaRes.data ?? {
        id: 1,
        asset_base_url: null,
        last_import_from_sheet_at: null,
        last_push_to_sheet_at: null,
        notes: null,
      },
      counts: {
        pending: pendingRes.count ?? 0,
        failed: failedRes.count ?? 0,
        synced: syncedRes.count ?? 0,
      },
      recentQueue: recentLogsRes.data ?? [],
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat status sinkronisasi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
