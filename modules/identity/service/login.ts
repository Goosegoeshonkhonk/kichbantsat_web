import { createHash } from "node:crypto";
import { loginSchema } from "@/contracts/auth";
import { withService } from "@/db/client";
import { auditLog } from "@/db/schema";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Principal } from "../domain/authorize";
import { isLocked, nextLockoutState } from "../domain/lockout";
import { getLockout, recordFailure, saveLockout } from "../repo/login-attempts";
import { findStaffByAuthUser, findStaffEmailByUsername } from "../repo/staff";
import { STAFF_EMAIL_DOMAIN } from "./staff-admin";

export const LOGIN_ERRORS = {
  wrong: "Username/email hoặc mật khẩu chưa đúng.",
  locked: "Tài khoản tạm khoá 15 phút vì đăng nhập sai nhiều lần.",
  disabled: "Tài khoản đã bị khoá. Liên hệ admin.",
  unavailable: "Chưa đăng nhập được, thử lại sau ít phút.",
} as const;

export type LoginResult = { ok: true; principal: Principal } | { ok: false; error: string };

// Store a hash, not the email, in login_attempts (spec 7.2: no personal data where it is not needed).
const hashEmail = (email: string) => createHash("sha256").update(email).digest("hex");

/**
 * Turns what the login form received into the email to sign in with. An email is kept as typed.
 * A username is looked up, because bootstrap-admin keeps the admin's real email; an unknown one maps
 * to the staff domain the portal uses, so a wrong guess still counts toward that account's lockout.
 */
export async function resolveLoginEmail(login: string): Promise<string> {
  const value = login.trim().toLowerCase();
  if (value.includes("@")) return value;
  const email = await withService((tx) => findStaffEmailByUsername(tx, value));
  return email?.toLowerCase() ?? `${value}@${STAFF_EMAIL_DOMAIN}`;
}

/**
 * Staff login (spec 7.1). Does not redirect and does not import Next: the Server Action does that.
 * Supabase only rate-limits by IP, so the per-account lockout lives here.
 */
export async function attemptLogin(input: unknown): Promise<LoginResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: LOGIN_ERRORS.wrong };
  const { email, password } = parsed.data;
  const emailHash = hashEmail(email);
  const now = new Date();

  const lockout = await withService((tx) => getLockout(tx, emailHash));
  if (isLocked(lockout, now)) return { ok: false, error: LOGIN_ERRORS.locked };

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error?.code === "invalid_credentials") {
    await withService((tx) => recordFailure(tx, emailHash, now));
    return { ok: false, error: LOGIN_ERRORS.wrong };
  }
  if (error || !data.user) {
    // Rate limit, Auth outage or network: not the user's fault, so it must not count toward lockout.
    console.error("login: Supabase sign-in failed", { code: error?.code, status: error?.status });
    return { ok: false, error: LOGIN_ERRORS.unavailable };
  }

  const principal = await withService((tx) => findStaffByAuthUser(tx, data.user.id));
  if (!principal || !principal.active) {
    await supabase.auth.signOut();
    return { ok: false, error: LOGIN_ERRORS.disabled };
  }

  await withService(async (tx) => {
    await saveLockout(tx, emailHash, nextLockoutState(lockout, now, "success"));
    await tx.insert(auditLog).values({
      actorStaffId: principal.staffId,
      source: "portal",
      tableName: "staff",
      rowId: principal.staffId,
      action: "login",
    });
  });
  return { ok: true, principal };
}
