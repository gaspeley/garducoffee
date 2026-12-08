import { NextResponse } from "next/server";
import { requireDeveloper } from "@/lib/supabase/require-developer";
import { pushPendingQueueToSheet } from "@/lib/sync/push-to-sheet";

export async function POST(request: Request) {
  const gate = await requireDeveloper();
  if (!gate.authorized) return gate.response;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      retryFailed?: boolean;
    };

    const report = await pushPendingQueueToSheet({
      includeFailed: Boolean(body.retryFailed),
      limit: 100,
    });

    return NextResponse.json(report);
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Gagal mengirim antrean ke Google Sheets.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
