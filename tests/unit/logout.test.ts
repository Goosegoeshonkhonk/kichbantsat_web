import { afterEach, describe, expect, it, vi } from "vitest";
import { signOutThisDevice } from "@/modules/identity/service/logout";

afterEach(() => vi.restoreAllMocks());

describe("signOutThisDevice", () => {
  it("ends only this device's session, so signing out at the shared counter tablet keeps the staff member's phone signed in", async () => {
    const scopes: unknown[] = [];
    await signOutThisDevice({
      signOut: async (options) => {
        scopes.push(options.scope);
        return { error: null };
      },
    });
    expect(scopes).toEqual(["local"]);
  });

  it("finishes when the refresh token cannot be revoked, because the local session is already gone", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(
      signOutThisDevice({ signOut: async () => ({ error: { code: "unexpected_failure", status: 500 } }) }),
    ).resolves.toBeUndefined();
    expect(logged).toHaveBeenCalledWith("logout: could not revoke the refresh token", {
      code: "unexpected_failure",
      status: 500,
    });
  });
});
