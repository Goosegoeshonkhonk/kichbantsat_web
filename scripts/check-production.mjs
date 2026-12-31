// Do not print connection strings, even on parse errors.
function requireSetting(valid, name) {
  if (!valid) throw new Error("Invalid production setting: " + name);
}
function parse(value, name) {
  requireSetting(value && URL.canParse(value), name);
  return new URL(value);
}
const env = process.env;
const ref = env.PROD_PROJECT_REF;
requireSetting(/^https:\/\/kichbansat\.vn\/?$/.test(env.SITE_URL), "SITE_URL");
requireSetting(/^[a-z]{20}$/.test(ref), "PROD_PROJECT_REF");
const host = ref + ".supabase.co";
requireSetting(parse(env.DEV_SUPABASE_URL, "DEV_SUPABASE_URL").hostname !== host, "production matches development");
requireSetting([ "https://" + host, "https://" + host + "/" ].includes(env.NEXT_PUBLIC_SUPABASE_URL), "SUPABASE_URL");
for (const [name, port] of [["DATABASE_URL", "6543"], ["MIGRATION_DATABASE_URL", "5432"]]) {
  const db = parse(env[name], name);
  requireSetting(["postgres:", "postgresql:"].includes(db.protocol) &&
    /^[a-z0-9-]+\.pooler\.supabase\.com$/.test(db.hostname) &&
    db.port === port && db.username === "postgres." + ref && db.password &&
    db.pathname === "/postgres" && !db.hash &&
    [...db.searchParams.keys()].every(key => ["sslmode", "pgbouncer"].includes(key)), name);
}
