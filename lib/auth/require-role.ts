import { redirect } from "next/navigation";
import { cache } from "react";
import { type Action, authorize, deniedRedirect, getPrincipal, LOGIN_PATH, type Principal } from "@/modules/identity";

// Nested portal layouts both ask; read the session and staff row once per request.
const currentPrincipal = cache(getPrincipal);

/**
 * Server-side gate for portal and admin layouts. proxy.ts already bounced signed-out visitors (with
 * ?next=); this is the authoritative check and also catches deactivated or role-less accounts.
 */
export async function requireRole(action: Action): Promise<Principal> {
  const principal = await currentPrincipal();
  if (!principal) redirect(LOGIN_PATH);
  if (!authorize(principal, action)) redirect(deniedRedirect(action));
  return principal;
}
