import { type ExtractTablesWithRelations, sql } from "drizzle-orm";
import { drizzle, type PostgresJsDatabase, type PostgresJsTransaction } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type Schema = typeof schema;

/** Every repo function receives a transaction opened by withService or withUser. */
export type Db = PostgresJsTransaction<Schema, ExtractTablesWithRelations<Schema>>;

export type UserClaims = { sub: string; role: "authenticated" };

let db: PostgresJsDatabase<Schema> | undefined;

/**
 * Local connection uses DATABASE_URL (Supabase transaction pooler, port 6543).
 * prepare:false is required because the transaction pooler does not keep prepared statements.
 * Task 11's Workers adapter must use a new client per invocation with Hyperdrive and prepare:true.
 */
export function getDb(): PostgresJsDatabase<Schema> {
  if (!db) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    db = drizzle(postgres(url, { prepare: false, max: 5, connect_timeout: 5 }), { schema });
  }
  return db;
}

/**
 * Runs fn in a transaction as the connection's own role (the table owner), so row level security
 * does not apply. Only for cron, webhooks, account bootstrap and public pages that filter
 * themselves (spec 7.1): every call site is listed in code review.
 */
export function withService<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
  return getDb().transaction(fn);
}

/**
 * Runs fn in a transaction as the Postgres role `authenticated` with the user's JWT claims, so row
 * level security applies. Both settings are LOCAL to the transaction: through the transaction
 * pooler they must be, or they would leak to whoever gets the connection next (Review Focus 5).
 */
export function withUser<T>(claims: UserClaims, fn: (tx: Db) => Promise<T>): Promise<T> {
  return getDb().transaction(async (tx) => {
    await tx.execute(
      sql`select set_config('request.jwt.claims', ${JSON.stringify(claims)}, true), set_config('role', 'authenticated', true)`,
    );
    return fn(tx);
  });
}
