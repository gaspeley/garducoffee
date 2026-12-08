import { NextResponse } from "next/server";
import { requireDeveloper } from "@/lib/supabase/require-developer";
import { initializeSheetHeaders } from "@/lib/sync/push-to-sheet";

export async function POST(request: Request) {
  const gate = await requireDeveloper();
  if (!gate.authorized) return gate.response;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      exportCurrentData?: boolean;
    };

    const report = await initializeSheetHeaders({
      exportCurrentData: Boolean(body.exportCurrentData),
    });

    return NextResponse.json(report);
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Gagal menginisialisasi header Google Sheets.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
