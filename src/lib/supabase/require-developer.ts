import { NextResponse } from "next/server";
import { getServerAuthState } from "./queries";
import {
  createSupabaseServerClient,
  createSupabaseServiceClient,
} from "./server";

/**
 * Strict Server-Side Developer Role Gate
 * Returns HTTP 404 (notFound semantics) for anonymous Customers AND logged-in Admins
 * so non-developers cannot discover or invoke any `/api/dev/*` endpoint.
 */
export async function requireDeveloper() {
  const auth = await getServerAuthState();

  if (!auth.isAuthenticated || auth.role !== "developer") {
    return {
      authorized: false as const,
      response: NextResponse.json(
        { error: "Not Found" },
        { status: 404 }
      ),
    };
  }

  const userClient = await createSupabaseServerClient();
  const serviceClient = createSupabaseServiceClient();

  if (!serviceClient) {
    return {
      authorized: false as const,
      response: NextResponse.json(
        {
          error:
            "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di environment server.",
        },
        { status: 500 }
      ),
    };
  }

  return {
    authorized: true as const,
    userEmail: auth.userEmail,
    userClient,
    serviceClient,
  };
}
