import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";

// Module boundaries (docs/superpowers/specs/2026-11-16-kien-truc-ky-thuat-design.md, mục 4.2).
// partialMatch: false anchors each pattern at the repo root, so a nested folder named lib/, db/ or
// ui/ inside a module stays part of that module. Order matters: modules-domain before modules.
const ELEMENTS = [
  { type: "modules-domain", pattern: "modules/*/domain", capture: ["module"], partialMatch: false },
  { type: "modules", pattern: "modules/*", capture: ["module"], partialMatch: false },
  { type: "app", pattern: "app", partialMatch: false },
  { type: "integrations", pattern: "integrations/*", partialMatch: false },
  { type: "db", pattern: "db", partialMatch: false },
  { type: "ui", pattern: "ui", partialMatch: false },
  { type: "contracts", pattern: "contracts", partialMatch: false },
  { type: "lib", pattern: "lib", partialMatch: false },
];

const from = (type) => ({ element: { type } });
const allowTo = (fromType, types) => ({ from: from(fromType), allow: { to: { element: { types } } } });
// Other layers, and other modules, may only enter a module through its index.ts.
const MODULE_INDEX = { element: { type: "modules", fileInternalPath: "index.{ts,tsx}" } };
const SAME_MODULE = "{{ from.element.captured.module }}";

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
          project: ["./tsconfig.json"],
        },
      },
    },
    rules: {
      // Parameters kept for a later phase are prefixed with _ (e.g. authorize's ctx).
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          checkAllOrigins: true,
          // Later policies override earlier ones.
          policies: [
            // npm packages and Node built-ins are allowed by default; the rules below narrow that.
            { allow: { to: { module: { origin: ["external", "core"] } } } },
            // Business rules stay plain TypeScript: no packages, no Node, no other layer.
            {
              from: from("modules-domain"),
              disallow: { to: { module: { origin: ["external", "core"] } } },
              message: "modules/*/domain chỉ chứa TypeScript thuần, không import thư viện hay Node.",
            },
            { from: from("app"), allow: { to: [MODULE_INDEX, { element: { types: ["ui", "contracts", "lib"] } }] } },
            {
              from: from("modules"),
              allow: {
                to: [
                  MODULE_INDEX,
                  { element: { types: ["modules", "modules-domain"], captured: { module: SAME_MODULE } } },
                  { element: { types: ["db", "contracts", "lib"] } },
                ],
              },
            },
            { from: from("integrations"), allow: { to: [MODULE_INDEX, { element: { type: "contracts" } }] } },
            { from: from("lib"), allow: { to: [MODULE_INDEX, { element: { type: "contracts" } }] } },
            allowTo("db", ["contracts"]),
            allowTo("ui", ["contracts"]),
            {
              from: { element: { types: ["modules", "modules-domain", "integrations", "db", "contracts"] } },
              disallow: { to: { module: { source: ["next", "@supabase/ssr"] } } },
              message: "Chỉ app/, lib/ (và next/image, next/link trong ui/) được dùng next/*; ở đây hãy đi qua lib/.",
            },
            {
              from: from("ui"),
              disallow: [
                { to: { module: { source: "next", internalPath: ["headers", "server", "cache", "navigation"] } } },
                { to: { module: { source: "@supabase/ssr" } } },
              ],
              message: "ui/ chỉ hiển thị: được dùng next/image, next/link, không đọc request hay cache.",
            },
            {
              from: from("app"),
              disallow: [
                { to: { module: { source: "@supabase/ssr" } } },
                { to: { module: { source: "next", internalPath: "headers" } } },
              ],
              message: "app/ đọc cookie, header và client Supabase qua lib/, không trực tiếp.",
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
    "**/.wrangler/**",
    ".superpowers/**",
    ".gstack/**",
    ".claude/**",
    "prototype/**",
    "tests/fixtures/**",
  ]),
]);

export default eslintConfig;
