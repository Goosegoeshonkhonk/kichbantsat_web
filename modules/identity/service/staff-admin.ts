import { createClient } from "@supabase/supabase-js";
import { and, asc, eq, ne } from "drizzle-orm";
import type { StaffAccountInput } from "@/contracts/staff";
import { withService } from "@/db/client";
import { auditLog, locations, staff, staffRoles } from "@/db/schema";

export const STAFF_EMAIL_DOMAIN = "staff.kichbansat.vn";

function supabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Tài khoản nhân viên chưa được cấu hình.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function listStaffAccounts(locationId?: string) {
  return withService((tx) => {
    const query = tx.select({ id: staff.id, name: staff.name, username: staff.username, active: staff.active, role: staffRoles.role, locationId: staffRoles.locationId, locationName: locations.name })
      .from(staff).leftJoin(staffRoles, eq(staffRoles.staffId, staff.id)).leftJoin(locations, eq(locations.id, staffRoles.locationId));
    return locationId
      ? query.where(eq(staffRoles.locationId, locationId)).orderBy(asc(staff.name))
      : query.orderBy(asc(staff.name));
  });
}

export async function listStaffLocations() {
  return withService((tx) => tx.select({ id: locations.id, city: locations.city, name: locations.name }).from(locations).where(eq(locations.active, true)).orderBy(asc(locations.city), asc(locations.name)));
}

export async function createStaffAccount(input: StaffAccountInput, actorStaffId: string) {
  const username = input.username.toLowerCase();
  const email = `${username}@${STAFF_EMAIL_DOMAIN}`;
  const client = supabaseAdmin();
  const { data, error } = await client.auth.admin.createUser({ email, password: input.password, email_confirm: true });
  if (error || !data.user) return { ok: false as const, reason: "username" as const };
  try {
    await withService(async (tx) => {
      const [created] = await tx.insert(staff).values({ authUserId: data.user.id, name: input.name, username, email }).returning({ id: staff.id });
      await tx.insert(staffRoles).values({ staffId: created.id, role: input.role, locationId: input.role === "admin" ? null : input.locationId || null });
      await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: "staff", rowId: created.id, action: "create", after: { username, role: input.role, locationId: input.role === "admin" ? null : input.locationId } });
    });
    return { ok: true as const };
  } catch (error) {
    await client.auth.admin.deleteUser(data.user.id);
    if (error instanceof Error && /staff_username_unique_idx|duplicate key/.test(error.message)) return { ok: false as const, reason: "username" as const };
    throw error;
  }
}

export async function resetStaffPassword(staffId: string, password: string, actorStaffId: string) {
  const [record] = await withService((tx) => tx.select({ authUserId: staff.authUserId, username: staff.username }).from(staff).where(eq(staff.id, staffId)));
  if (!record?.authUserId) return false;
  const { error } = await supabaseAdmin().auth.admin.updateUserById(record.authUserId, { password });
  if (!error) await withService((tx) => tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: "staff", rowId: staffId, action: "reset_password", after: { username: record.username } }));
  return !error;
}

export async function setStaffAccountActive(staffId: string, active: boolean, actorStaffId: string) {
  return withService(async (tx) => {
    if (!active && staffId === actorStaffId) return false;
    if (!active) {
      const adminAccounts = await tx.select({ id: staff.id }).from(staff).innerJoin(staffRoles, eq(staffRoles.staffId, staff.id))
        .where(and(eq(staff.active, true), eq(staffRoles.role, "admin"), ne(staff.id, staffId)));
      if (adminAccounts.length === 0) return false;
    }
    const rows = await tx.update(staff).set({ active }).where(eq(staff.id, staffId)).returning({ id: staff.id, username: staff.username });
    if (rows[0]) await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: "staff", rowId: staffId, action: active ? "activate" : "deactivate", after: { active, username: rows[0].username } });
    return rows.length > 0;
  });
}
