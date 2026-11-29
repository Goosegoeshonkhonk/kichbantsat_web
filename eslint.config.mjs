import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";

// Module boundaries (docs/superpowers/specs/2026-11-16-kien-truc-ky-thuat-design.md, mục 4.2).
// Order matters: modules-domain must be matched before modules.
const ELEMENTS = [
  { type: "modules-domain", pattern: "modules/*/domain", capture: ["module"] },
  { type: "modules", pattern: "modules/*", capture: ["module"] },
  { type: "app", pattern: "app" },
  { type: "integrations", pattern: "integrations/*" },
  { type: "db", pattern: "db" },
  { type: "ui", pattern: "ui" },
  { type: "contracts", pattern: "contracts" },
  { type: "lib", pattern: "lib" },
];

const allow = (from, to) => ({
  from: { element: { type: from } },
  allow: { to: { element: { types: to } } },
});

// Only app/ and lib/ may touch the framework and the cookie-bound Supabase client (spec 4.2).
const FRAMEWORK = ["next", "@supabase/ssr"];
const NO_FRAMEWORK = ["modules", "modules-domain", "integrations", "db", "contracts", "ui"];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    plugins: { boundaries },
    settings: {
      "boundaries/elements": ELEMENTS,
      "import/resolver": {
        typescript: {
          alwaysTryTypes: true,
          project: ["./tsconfig.json", "./tests/fixtures/boundaries/tsconfig.json"],
        },
      },
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          checkAllOrigins: true,
          // Later policies override earlier ones.
          policies: [
            { allow: { to: { module: { origin: ["external", "core"] } } } },
            allow("app", ["modules", "ui", "contracts", "lib"]),
            allow("modules", ["modules", "modules-domain", "db", "contracts", "lib"]),
            allow("integrations", ["modules", "contracts"]),
            allow("lib", ["modules", "contracts"]),
            allow("db", ["contracts"]),
            allow("ui", ["contracts"]),
            {
              from: { element: { types: NO_FRAMEWORK } },
              disallow: { to: { module: { source: FRAMEWORK } } },
              message: "Chỉ app/ và lib/ được dùng next/* hoặc @supabase/ssr; ở đây hãy đi qua lib/.",
            },
            {
              from: { element: { type: "app" } },
              disallow: { to: { module: { source: "@supabase/ssr" } } },
              message: "app/ lấy client Supabase qua lib/supabase, không dùng @supabase/ssr trực tiếp.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".open-next/**",
    ".wrangler/**",
    ".superpowers/**",
    ".gstack/**",
    ".claude/**",
    "prototype/**",
    "tests/fixtures/**",
  ]),
]);

export default eslintConfig;
