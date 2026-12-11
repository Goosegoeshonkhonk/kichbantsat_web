import { describe, expect, it } from "vitest";
import { csvCell, parseExportRange, toCsv } from "@/modules/exports";

describe("CSV export helpers", () => {
  it("quotes fields and protects spreadsheet formula prefixes", () => {
    expect(csvCell('=HYPERLINK("https://bad.test")')).toBe('"\'=HYPERLINK(""https://bad.test"")"');
    expect(csvCell("Tên, có dấu xuống dòng\n" )).toBe('"Tên, có dấu xuống dòng\n"');
    expect(toCsv(["Tên"], [["An"]])).toBe('"Tên"\r\n"An"');
  });

  it("validates calendar days and caps a range at 92 inclusive days", () => {
    expect(parseExportRange("2026-02-30", "2026-03-01").ok).toBe(false);
    expect(parseExportRange("2026-04-01", "2026-03-31").ok).toBe(false);
    expect(parseExportRange("2026-01-01", "2026-04-03").ok).toBe(false);
    const result = parseExportRange("2026-12-11", "2026-12-11");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.toExclusive.getTime() - result.from.getTime()).toBe(24 * 60 * 60 * 1000);
  });
});
