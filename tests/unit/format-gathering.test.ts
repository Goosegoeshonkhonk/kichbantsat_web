import { describe, expect, it } from "vitest";
import { formatGathering } from "@/ui/format";

describe("how far a slot's group has gathered", () => {
  it("says no group has started when nobody holds a seat", () => {
    expect(formatGathering(0, 5)).toBe("chưa có nhóm");
    expect(formatGathering(0, null)).toBe("chưa có nhóm");
  });

  it("counts the guests gathered towards the script's minimum", () => {
    expect(formatGathering(2, 5)).toBe("đang gom 2/5");
    expect(formatGathering(4, 5)).toBe("đang gom 4/5");
  });

  it("says the group is complete once the minimum is reached", () => {
    expect(formatGathering(5, 5)).toBe("đã đủ người");
    expect(formatGathering(7, 5)).toBe("đã đủ người");
  });

  it("still counts guests when the slot has no script to compare against", () => {
    expect(formatGathering(3, null)).toBe("đang gom 3");
  });
});
