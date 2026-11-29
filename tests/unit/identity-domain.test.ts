import { describe, expect, it } from "vitest";
import { authorize, type Principal } from "@/modules/identity/domain/authorize";
import {
  LOCKOUT_DURATION_MS,
  LOCKOUT_MAX_FAILS,
  LOCKOUT_WINDOW_MS,
  isLocked,
  nextLockoutState,
  type LockoutState,
} from "@/modules/identity/domain/lockout";

const principal = (roles: Principal["roles"], active = true): Principal => ({ staffId: "s1", name: "Lan", active, roles });

describe("authorize", () => {
  it("denies everything to a deactivated admin", () => {
    const p = principal([{ role: "admin", locationId: null }], false);
    expect(authorize(p, "portal.enter")).toBe(false);
    expect(authorize(p, "admin.enter")).toBe(false);
  });

  it("lets a GM into the portal but not the admin area", () => {
    const p = principal([{ role: "gm", locationId: "hn" }]);
    expect(authorize(p, "portal.enter")).toBe(true);
    expect(authorize(p, "admin.enter")).toBe(false);
  });

  it("lets an admin into both", () => {
    const p = principal([{ role: "admin", locationId: null }]);
    expect(authorize(p, "portal.enter")).toBe(true);
    expect(authorize(p, "admin.enter")).toBe(true);
  });

  it("keeps someone with no role out of the portal", () => {
    expect(authorize(principal([]), "portal.enter")).toBe(false);
  });
});

describe("login lockout", () => {
  const t0 = new Date("2026-11-29T10:00:00Z");
  const after = (ms: number) => new Date(t0.getTime() + ms);

  function failTimes(n: number, start: LockoutState | null = null, at = t0): LockoutState {
    let s = start;
    for (let i = 0; i < n; i++) s = nextLockoutState(s, at, "fail");
    return s!;
  }

  it("uses 10 failures in 15 minutes, then a 15 minute lock", () => {
    expect(LOCKOUT_MAX_FAILS).toBe(10);
    expect(LOCKOUT_WINDOW_MS).toBe(15 * 60 * 1000);
    expect(LOCKOUT_DURATION_MS).toBe(15 * 60 * 1000);
  });

  it("does not lock after 9 failures", () => {
    const s = failTimes(9);
    expect(s.failedCount).toBe(9);
    expect(s.lockedUntil).toBeNull();
    expect(isLocked(s, t0)).toBe(false);
  });

  it("locks for 15 minutes on the 10th failure", () => {
    const s = failTimes(10);
    expect(s.lockedUntil).toEqual(after(LOCKOUT_DURATION_MS));
    expect(isLocked(s, after(LOCKOUT_DURATION_MS - 1))).toBe(true);
    expect(isLocked(s, after(LOCKOUT_DURATION_MS))).toBe(false);
  });

  it("starts a new window when the old one has passed", () => {
    const s = nextLockoutState(failTimes(9), after(LOCKOUT_WINDOW_MS + 1), "fail");
    expect(s.failedCount).toBe(1);
    expect(s.windowStart).toEqual(after(LOCKOUT_WINDOW_MS + 1));
    expect(s.lockedUntil).toBeNull();
  });

  it("resets on success", () => {
    const s = nextLockoutState(failTimes(5), after(1000), "success");
    expect(s).toEqual({ failedCount: 0, windowStart: after(1000), lockedUntil: null });
  });

  it("is not locked with no history", () => {
    expect(isLocked(null, t0)).toBe(false);
  });
});
