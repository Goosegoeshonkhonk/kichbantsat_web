import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { staff, staffRoles } from "@/db/schema";
import type { Principal } from "../domain/authorize";

/** The staff member linked to a Supabase user, with their roles, or null. */
export async function findStaffByAuthUser(tx: Db, authUserId: string): Promise<Principal | null> {
  const rows = await tx
    .select({ id: staff.id, name: staff.name, active: staff.active, role: staffRoles.role, locationId: staffRoles.locationId })
    .from(staff)
    .leftJoin(staffRoles, eq(staffRoles.staffId, staff.id))
    .where(eq(staff.authUserId, authUserId));
  if (rows.length === 0) return null;
  return {
    staffId: rows[0].id,
    name: rows[0].name,
    active: rows[0].active,
    roles: rows.flatMap((r) => (r.role ? [{ role: r.role, locationId: r.locationId }] : [])),
  };
}

/** The email a staff member signs in with, found by username, or null. */
export async function findStaffEmailByUsername(tx: Db, username: string): Promise<string | null> {
  const [row] = await tx.select({ email: staff.email }).from(staff).where(eq(staff.username, username)).limit(1);
  return row?.email ?? null;
}
