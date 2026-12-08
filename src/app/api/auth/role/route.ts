import { NextResponse } from "next/server";
import { getServerAuthState } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const authState = await getServerAuthState();
  return NextResponse.json(authState);
}
