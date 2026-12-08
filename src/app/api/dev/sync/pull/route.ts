import { NextResponse } from "next/server";
import { requireDeveloper } from "@/lib/supabase/require-developer";
import { pullFromGoogleSheet } from "@/lib/sync/pull-from-sheet";

export async function POST(request: Request) {
  const gate = await requireDeveloper();
  if (!gate.authorized) return gate.response;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      dryRun?: boolean;
    };
    const dryRun = body.dryRun ?? true;

    const report = await pullFromGoogleSheet({ dryRun });
    return NextResponse.json(report);
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Gagal membaca data dari Google Sheets.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
