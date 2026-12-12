import { describe, expect, it } from "vitest";
import { isFinalEsmsCallback, shouldIgnoreEsmsProgressCallback } from "@/modules/notifications/domain/esms-status";

describe("eSMS delivery status ordering", () => {
  it("treats rejected and completed statuses as final", () => {
    expect(isFinalEsmsCallback("4")).toBe(true);
    expect(isFinalEsmsCallback("5")).toBe(true);
    expect(isFinalEsmsCallback("7")).toBe(false);
  });

  it("does not allow a delayed progress callback to replace a final result", () => {
    expect(shouldIgnoreEsmsProgressCallback("5 | Đã gửi 1/1 tin", "7")).toBe(true);
    expect(shouldIgnoreEsmsProgressCallback("4 | Từ chối gửi", "2")).toBe(true);
    expect(shouldIgnoreEsmsProgressCallback("7 | Đã gửi, đang chờ báo cáo cuối", "5")).toBe(false);
    expect(shouldIgnoreEsmsProgressCallback(null, "1")).toBe(false);
  });
});
