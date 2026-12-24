import { type NextRequest, NextResponse } from "next/server";
import { refreshSession } from "@/lib/supabase/proxy";
import { isProtectedPath, loginRedirect } from "@/modules/identity/edge";

/**
 * Optimistic gate for the staff portal (Next 16 proxy): refresh the Supabase session and send
 * signed-out visitors to the login page. Authorization itself happens in requireRole on the server.
 * Keep this entrypoint on the session adapter and the pure identity edge API; the identity barrel also
 * exports server services and would pull the PostgreSQL client into the middleware bundle.
 */
export async function proxy(request: NextRequest) {
  if (!isProtectedPath(request.nextUrl.pathname)) return NextResponse.next();
  const { response, userId } = await refreshSession(request);
  if (!userId) return NextResponse.redirect(new URL(loginRedirect(request.nextUrl.pathname), request.url));
  return response;
}

// Guest pages never touch the session, so the proxy only runs for the portal and admin areas.
export const config = { matcher: ["/nhan-vien/:path*", "/admin/:path*"] };
