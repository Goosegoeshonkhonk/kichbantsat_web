import { redirect } from "next/navigation";
import { type Action, authorize, deniedRedirect, getPrincipal, LOGIN_PATH, type Principal } from "@/modules/identity";

/**
 * Server-side gate for portal and admin layouts. proxy.ts already bounced signed-out visitors (with
 * ?next=); this is the authoritative check and also catches deactivated or role-less accounts.
 */
export async function requireRole(action: Action): Promise<Principal> {
  const principal = await getPrincipal();
  if (!principal) redirect(LOGIN_PATH);
  if (!authorize(principal, action)) redirect(deniedRedirect(action));
  return principal;
}
