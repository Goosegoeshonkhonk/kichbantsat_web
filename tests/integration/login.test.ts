import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { eq, inArray, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { withService } from "@/db/client";
import { auditLog, loginAttempts, staff, staffRoles } from "@/db/schema";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ready = Boolean(url && anonKey && serviceKey && process.env.DATABASE_URL);

// attemptLogin talks to Supabase through lib/supabase/server, which needs Next's cookies().
// Here it gets one plain client, so the test can inspect its session afterwards.
let client: SupabaseClient;
vi.mock("@/lib/supabase/server", () => ({
  createServerSupabase: async () => client,
  getAuthUserId: async () => (await client.auth.getSession()).data.session?.user.id ?? null,
}));

const { attemptLogin, LOGIN_ERRORS, resolveLoginEmail } = await import("@/modules/identity/service/login");

const tag = randomUUID().slice(0, 8);
const password = randomBytes(12).toString("base64url");
const users: Record<string, { email: string; active: boolean; username?: string }> = {
  locked: { email: `lock-${tag}@example.test`, active: true },
  inactive: { email: `inactive-${tag}@example.test`, active: false },
  admin: { email: `admin-${tag}@example.test`, active: true },
  // bootstrap-admin keeps a real email and adds a username, unlike accounts made in the portal.
  named: { email: `named-${tag}@example.test`, active: true, username: `named-${tag}` },
};
const unknownEmail = `nobody-${tag}@example.test`;
const extraEmails: string[] = [];
const created: { authId: string; staffId: string; email: string }[] = [];

describe.skipIf(!ready)("attemptLogin against the dev Supabase project", () => {
  const admin = ready ? createClient(url!, serviceKey!, { auth: { persistSession: false } }) : null!;

  beforeAll(async () => {
    for (const u of Object.values(users)) {
      const { data, error } = await admin.auth.admin.createUser({ email: u.email, password, email_confirm: true });
      if (error) throw error;
      const staffId = randomUUID();
      await withService(async (tx) => {
        await tx.insert(staff).values({ id: staffId, authUserId: data.user.id, name: `Test ${u.email}`, email: u.email, username: u.username, active: u.active });
        await tx.insert(staffRoles).values({ staffId, role: "admin" });
      });
      created.push({ authId: data.user.id, staffId, email: u.email });
    }
  });

  afterAll(async () => {
    for (const c of created) {
      await withService(async (tx) => {
        await tx.delete(auditLog).where(eq(auditLog.actorStaffId, c.staffId));
        await tx.delete(staff).where(eq(staff.id, c.staffId));
      });
      await admin.auth.admin.deleteUser(c.authId);
    }
    const emails = [...created.map((c) => c.email), unknownEmail, ...extraEmails];
    const hashes = emails.map((e) => createHash("sha256").update(e).digest("hex"));
    await withService((tx) => tx.delete(loginAttempts).where(inArray(loginAttempts.emailHash, hashes)));
  });

  const freshClient = () => {
    client = createClient(url!, anonKey!, { auth: { persistSession: false, autoRefreshToken: false } });
  };

  it("signs in an active admin, accepting spaces and capitals in the email (Review Focus 1)", async () => {
    freshClient();
    const result = await attemptLogin({ email: `  ${users.admin.email.toUpperCase()} `, password });
    expect(result).toMatchObject({ ok: true, principal: { active: true } });
    expect((await client.auth.getSession()).data.session?.user.email).toBe(users.admin.email);
    const audits = await withService((tx) =>
      tx.select().from(auditLog).where(eq(auditLog.actorStaffId, created.find((c) => c.email === users.admin.email)!.staffId)),
    );
    expect(audits.map((a) => a.action)).toContain("login");
  });

  it("locks the account after 10 wrong passwords, even for the right one next", async () => {
    freshClient();
    for (let i = 0; i < 10; i++) {
      const r = await attemptLogin({ email: users.locked.email, password: "wrong-password" });
      expect(r).toEqual({ ok: false, error: LOGIN_ERRORS.wrong });
    }
    const r = await attemptLogin({ email: users.locked.email, password });
    expect(r).toEqual({ ok: false, error: "Tài khoản tạm khoá 15 phút vì đăng nhập sai nhiều lần." });
    expect((await client.auth.getSession()).data.session).toBeNull();
    const rows = await withService((tx) => tx.select().from(loginAttempts).where(sql`${loginAttempts.lockedUntil} > now()`));
    expect(rows.length).toBeGreaterThan(0);
  });

  it("refuses a deactivated staff member and leaves no session (Review Focus 2)", async () => {
    freshClient();
    const r = await attemptLogin({ email: users.inactive.email, password });
    expect(r).toEqual({ ok: false, error: "Tài khoản đã bị khoá. Liên hệ admin." });
    expect((await client.auth.getSession()).data.session).toBeNull();
  });

  it.each([
    ["rate limited", { code: "over_request_rate_limit", status: 429 }],
    ["Auth server down", { code: "unexpected_failure", status: 500 }],
    ["network failure", { code: undefined, status: 0 }],
  ])("does not count a sign-in that failed for another reason (%s)", async (_label, failure) => {
    const email = `outage-${tag}-${failure.status}@example.test`;
    extraEmails.push(email);
    client = {
      auth: {
        signInWithPassword: async () => ({ data: { user: null, session: null }, error: { name: "AuthApiError", message: "x", ...failure } }),
      },
    } as unknown as SupabaseClient;
    const r = await attemptLogin({ email, password: "whatever-password" });
    expect(r).toEqual({ ok: false, error: "Chưa đăng nhập được, thử lại sau ít phút." });
    const hash = createHash("sha256").update(email).digest("hex");
    const rows = await withService((tx) => tx.select().from(loginAttempts).where(eq(loginAttempts.emailHash, hash)));
    expect(rows).toEqual([]);
  });

  it("gives the same answer for an unknown email as for a wrong password", async () => {
    freshClient();
    const r = await attemptLogin({ email: unknownEmail, password: "wrong-password" });
    expect(r).toEqual({ ok: false, error: LOGIN_ERRORS.wrong });
  });

  it("signs in by username when the account keeps a real email, as bootstrap-admin creates it", async () => {
    freshClient();
    const email = await resolveLoginEmail(`  ${users.named.username!.toUpperCase()} `);
    expect(email).toBe(users.named.email);
    expect(await attemptLogin({ email, password })).toMatchObject({ ok: true, principal: { active: true } });
  });

  it("keeps a typed email as it is and maps an unknown username to the staff domain", async () => {
    expect(await resolveLoginEmail(` ${users.admin.email.toUpperCase()} `)).toBe(users.admin.email);
    expect(await resolveLoginEmail(`ghost-${tag}`)).toBe(`ghost-${tag}@staff.kichbansat.vn`);
  });
});
