import { withUser } from "@/db/client";
import { getAuthUserId } from "@/lib/supabase/server";
import type { Principal } from "../domain/authorize";
import { findStaffByAuthUser } from "../repo/staff";

/**
 * The signed-in staff member, read under RLS as that user. Null when nobody is signed in, the user
 * has no staff row, or the staff member is deactivated (RLS hides an inactive row from its owner).
 */
export async function getPrincipal(): Promise<Principal | null> {
  const sub = await getAuthUserId();
  if (!sub) return null;
  return withUser({ sub, role: "authenticated" }, (tx) => findStaffByAuthUser(tx, sub));
}
