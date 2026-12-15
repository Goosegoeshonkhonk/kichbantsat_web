import { expect, it } from "vitest";
import { availableFor, overlaps } from "@/contracts/calendar";
it("matches an evening through midnight without treating midnight as a morning cutoff", () => {
  const day = "2026-12-20T19:00";
  const windows = [{ from: "18:00", to: "00:00" }];
  expect(availableFor(windows, day, "2026-12-21T00:00")).toBe(true);
  expect(availableFor(windows, day, "2026-12-21T00:30")).toBe(false);
  expect(availableFor(windows, day, "2026-12-21T00:30", [{ from: "00:00", to: "01:00" }])).toBe(true);
  expect(availableFor([{ from: "19:00", to: "00:30" }], day, "2026-12-21T00:30")).toBe(true);
  expect(overlaps(windows[0], { from: "22:00", to: "23:30" })).toBe(true);
});
