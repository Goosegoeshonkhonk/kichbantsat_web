import { randomUUID } from "node:crypto";
import { inArray, sql } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDb, withService, withUser } from "@/db/client";
import { scenarios, staff, staffRoles } from "@/db/schema";

const hasDb = Boolean(process.env.DATABASE_URL);
const tag = `rls-${randomUUID().slice(0, 8)}`;

const gm = { id: randomUUID(), authUserId: randomUUID() };
const other = { id: randomUUID(), authUserId: randomUUID() };
const admin = { id: randomUUID(), authUserId: randomUUID() };
const inactive = { id: randomUUID(), authUserId: randomUUID() };
const people = [gm, other, admin, inactive];
const claims = (p: { authUserId: string }) => ({ sub: p.authUserId, role: "authenticated" as const });

const scenario = (slug: string, status: "draft" | "published" | "hidden") => ({
  slug: `${tag}-${slug}`,
  name: `Test ${slug}`,
  difficulty: 3,
  playersMin: 5,
  playersMax: 7,
  durationMin: 120,
  durationMax: 180,
  priceDay: 1,
  priceNight: 1,
  status,
});

describe.skipIf(!hasDb)("row level security on the dev database", () => {
  beforeAll(async () => {
    await withService(async (tx) => {
      await tx.insert(staff).values(
        people.map((p, i) => ({
          id: p.id,
          authUserId: p.authUserId,
          name: `${tag} ${i}`,
          email: `${tag}-${i}@example.test`,
          active: p !== inactive,
        })),
      );
      await tx.insert(staffRoles).values([
        { staffId: gm.id, role: "gm" },
        { staffId: other.id, role: "page_duty" },
        { staffId: admin.id, role: "admin" },
        { staffId: inactive.id, role: "admin" },
      ]);
      await tx.insert(scenarios).values([
        scenario("published", "published"),
        scenario("draft", "draft"),
        scenario("hidden", "hidden"),
      ]);
    });
  });

  afterAll(async () => {
    await withService(async (tx) => {
      await tx.delete(staff).where(inArray(staff.id, people.map((p) => p.id)));
      await tx.execute(sql`delete from scenarios where slug like ${`${tag}-%`}`);
    });
  });

  const visibleStaff = (p: { authUserId: string }) =>
    withUser(claims(p), async (tx) => {
      const rows = await tx.select({ id: staff.id }).from(staff).where(inArray(staff.id, people.map((x) => x.id)));
      return rows.map((r) => r.id).sort();
    });

  it("a GM sees only their own staff row", async () => {
    expect(await visibleStaff(gm)).toEqual([gm.id]);
  });

  it("an admin sees every staff row", async () => {
    expect(await visibleStaff(admin)).toEqual(people.map((p) => p.id).sort());
  });

  it("a deactivated staff member sees nothing, even with the admin role", async () => {
    expect(await visibleStaff(inactive)).toEqual([]);
  });

  it("withUser runs as authenticated and leaves the pooled connection as it was", async () => {
    const inside = await withUser(claims(gm), async (tx) => {
      const [row] = await tx.execute<{ role: string }>(sql`select current_user as role`);
      return row.role;
    });
    expect(inside).toBe("authenticated");
    for (let i = 0; i < 5; i++) {
      const after = await withService(async (tx) => {
        const [row] = await tx.execute<{ role: string }>(sql`select current_user as role`);
        return row.role;
      });
      expect(after).not.toBe("authenticated");
    }
  });

  it("SET LOCAL ROLE sent outside a transaction does nothing, so RLS would not apply (Review Focus 5)", async () => {
    const client = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
    try {
      await client`select set_config('request.jwt.claims', ${JSON.stringify(claims(gm))}, true)`;
      await client`set local role authenticated`;
      const [{ role }] = await client<{ role: string }[]>`select current_user as role`;
      const rows = await client`select id from staff where id in ${client(people.map((p) => p.id))}`;
      expect(role).not.toBe("authenticated");
      expect(rows.length).toBe(people.length);
    } finally {
      await client.end({ timeout: 2 });
    }
  });

  it("the anon role sees only published scenarios", async () => {
    const slugs = await getDb().transaction(async (tx) => {
      await tx.execute(sql`set local role anon`);
      const rows = await tx.select({ slug: scenarios.slug }).from(scenarios).where(sql`${scenarios.slug} like ${`${tag}-%`}`);
      return rows.map((r) => r.slug);
    });
    expect(slugs).toEqual([`${tag}-published`]);
  });

  it("a signed-in user with no staff row sees only published scenarios", async () => {
    const stranger = { authUserId: randomUUID() };
    const slugs = await withUser(claims(stranger), async (tx) => {
      const rows = await tx.select({ slug: scenarios.slug }).from(scenarios).where(sql`${scenarios.slug} like ${`${tag}-%`}`);
      return rows.map((r) => r.slug);
    });
    expect(slugs).toEqual([`${tag}-published`]);
  });

  it("neither guests nor staff sessions can read the GM pay rate (BR-34)", async () => {
    await expect(
      getDb().transaction(async (tx) => {
        await tx.execute(sql`set local role anon`);
        return tx.execute(sql`select gm_rate from scenarios limit 1`);
      }),
    ).rejects.toMatchObject({ cause: { code: "42501" } });
    await expect(
      withUser(claims(gm), (tx) => tx.execute(sql`select gm_rate from scenarios limit 1`)),
    ).rejects.toMatchObject({ cause: { code: "42501" } });
  });

  it("guests can still read the public scenario columns", async () => {
    const rows = await getDb().transaction(async (tx) => {
      await tx.execute(sql`set local role anon`);
      return tx.execute(sql`select slug, name, price_day, players_min from scenarios where slug like ${`${tag}-%`}`);
    });
    expect(rows.length).toBe(1);
  });

  it("the anon role cannot read staff at all", async () => {
    await expect(
      getDb().transaction(async (tx) => {
        await tx.execute(sql`set local role anon`);
        return tx.select().from(staff).limit(1);
      }),
    ).rejects.toMatchObject({ cause: { code: "42501" } });
  });
});
