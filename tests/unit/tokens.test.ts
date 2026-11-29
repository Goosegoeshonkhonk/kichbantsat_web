import matter from "gray-matter";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const read = (relativePath: string) =>
  readFileSync(fileURLToPath(new URL(`../../${relativePath}`, import.meta.url)), "utf8");

const design = matter(read("DESIGN.md")).data as {
  colors: Record<string, string>;
  rounded: Record<string, string>;
  spacing: Record<string, string>;
};

describe("design tokens", () => {
  const tokens = read("ui/tokens.css");

  it.each(Object.entries(design.colors))("exposes colour %s from DESIGN.md", (key, value) => {
    expect(tokens).toContain(`--color-${key}: ${value};`);
  });

  it.each(Object.entries(design.rounded))("exposes radius %s from DESIGN.md", (key, value) => {
    expect(tokens).toContain(`--radius-${key}: ${value};`);
  });

  it.each(Object.entries(design.spacing))("exposes spacing %s from DESIGN.md", (key, value) => {
    expect(tokens).toContain(`--space-${key}: ${value};`);
  });

  it("pins the values the plan names", () => {
    expect(tokens).toContain("--color-primary: #AC2F30;");
    expect(tokens).toContain("--radius-control: 4px;");
    expect(tokens).toContain("--space-section: 64px;");
  });
});

describe("surfaces", () => {
  const surfaces = read("ui/surfaces.css");

  it("defines the paper and ops surfaces", () => {
    expect(surfaces).toMatch(/\.surface-paper\s*\{[^}]*var\(--color-paper\)[^}]*var\(--color-ink\)/);
    expect(surfaces).toMatch(/\.surface-ops\s*\{[^}]*var\(--color-background\)[^}]*var\(--color-text\)/);
  });

  it("defines the night frame of the guest site", () => {
    expect(surfaces).toMatch(/\.surface-night\s*\{[^}]*var\(--color-background\)[^}]*var\(--color-text\)/);
  });

  it("uses only token variables, never raw colours", () => {
    expect(surfaces).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});
