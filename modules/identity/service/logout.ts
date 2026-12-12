/** The part of the Supabase auth client that signing out needs. */
export type DeviceSignOut = {
  signOut(options: { scope: "local" }): Promise<{ error: { code?: string; status?: number } | null }>;
};

/**
 * Signs out this device only. Staff share a tablet at the counter, so signing out there must not end
 * their session on their own phone. With `local` the session cookie is removed before Supabase is
 * called, so the device is signed out even when revoking the refresh token fails; with the default
 * `global`, a network error would leave the session on the shared tablet.
 */
export async function signOutThisDevice(auth: DeviceSignOut): Promise<void> {
  const { error } = await auth.signOut({ scope: "local" });
  if (error) console.error("logout: could not revoke the refresh token", { code: error.code, status: error.status });
}
