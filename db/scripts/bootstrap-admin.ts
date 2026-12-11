import { createClient } from "@supabase/supabase-js";
import { sql } from "drizzle-orm";
import { config } from "dotenv";
import { randomBytes } from "node:crypto";
import { parseArgs } from "node:util";
import { withService } from "../client";
import { staff, staffRoles } from "../schema";

config({ path: ".env.local", quiet: true });

/**
 * pnpm bootstrap-admin --email <e> --name <n>
 * Creates (or links) a Supabase Auth user, a staff row and the admin role. Idempotent by email:
 * running it again never changes an existing password. A new password is printed once.
 */
async function main() {
  const { values } = parseArgs({ options: { email: { type: "string" }, name: { type: "string" }, username: { type: "string" } } });
  const email = values.email?.trim().toLowerCase();
  const name = values.name?.trim();
  const username = (values.username?.trim().toLowerCase() ?? email?.split("@")[0]?.toLowerCase()) || "";
  if (!email || !email.includes("@") || !name) throw new Error("Usage: pnpm bootstrap-admin --email <email> --name <name>");
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) throw new Error("Username must be 3–32 letters, numbers, dots, underscores, or dashes.");

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set");
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  let authUserId: string | undefined;
  for (let page = 1; !authUserId; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    authUserId = data.users.find((u) => u.email?.toLowerCase() === email)?.id;
    if (data.users.length < 200) break;
  }

  let password: string | undefined;
  if (!authUserId) {
    password = randomBytes(18).toString("base64url");
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    authUserId = data.user.id;
  }

  await withService(async (tx) => {
    const [row] = await tx
      .insert(staff)
      .values({ authUserId, name, email, username })
      .onConflictDoUpdate({ target: staff.email, set: { authUserId, username: sql`coalesce(${staff.username}, ${username})` } })
      .returning({ id: staff.id });
    await tx.insert(staffRoles).values({ staffId: row.id, role: "admin" }).onConflictDoNothing();
  });

  console.log(password ? `Đã tạo admin ${email}.\nUsername: ${username}\nMật khẩu (chỉ hiện một lần): ${password}` : `Admin ${email} đã có; username ${username}, mật khẩu giữ nguyên.`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
