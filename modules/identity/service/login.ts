import { createHash } from "node:crypto";
import { loginSchema } from "@/contracts/auth";
import { withService } from "@/db/client";
import { auditLog } from "@/db/schema";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Principal } from "../domain/authorize";
import { isLocked, nextLockoutState } from "../domain/lockout";
import { getLockout, saveLockout } from "../repo/login-attempts";
import { findStaffByAuthUser } from "../repo/staff";

export const LOGIN_ERRORS = {
  wrong: "Email hoặc mật khẩu chưa đúng.",
  locked: "Tài khoản tạm khoá 15 phút vì đăng nhập sai nhiều lần.",
  disabled: "Tài khoản đã bị khoá. Liên hệ admin.",
} as const;

export type LoginResult = { ok: true; principal: Principal } | { ok: false; error: string };

// Store a hash, not the email, in login_attempts (spec 7.2: no personal data where it is not needed).
const hashEmail = (email: string) => createHash("sha256").update(email).digest("hex");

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
  if (error || !data.user) {
    await withService((tx) => saveLockout(tx, emailHash, nextLockoutState(lockout, now, "fail")));
    return { ok: false, error: LOGIN_ERRORS.wrong };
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
