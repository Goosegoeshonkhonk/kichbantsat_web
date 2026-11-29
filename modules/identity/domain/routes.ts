import type { Action } from "./authorize";

export const LOGIN_PATH = "/nhan-vien/dang-nhap";
const PORTAL_HOME = "/nhan-vien";

/** Which area a path belongs to: the admin area, the staff portal, or neither (public). */
export function isProtectedPath(pathname: string): "admin" | "portal" | null {
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return "admin";
  if (pathname === LOGIN_PATH || pathname.startsWith(`${LOGIN_PATH}/`)) return null;
  if (pathname === PORTAL_HOME || pathname.startsWith(`${PORTAL_HOME}/`)) return "portal";
  return null;
}

export const loginRedirect = (pathname: string) => `${LOGIN_PATH}?next=${encodeURIComponent(pathname)}`;

/**
 * Where to send a signed-in user who may not do `action`. Someone without portal rights goes to the
 * login page: sending them to /nhan-vien would deny them again and loop.
 */
export const deniedRedirect = (action: Action) =>
  action === "admin.enter" ? `${PORTAL_HOME}?loi=khong-co-quyen` : `${LOGIN_PATH}?loi=khong-co-quyen`;

// Browsers and the WHATWG URL parser drop tabs and newlines and treat "\\" as "/", so "/\t/evil.example"
// would become "//evil.example". Reject them outright, then let the URL parser decide the origin.
const UNSAFE_CHARS = /[\u0000-\u001f\u007f\\]/;
const PROBE_ORIGIN = "http://same-site.invalid";

/** Only same-site paths are accepted as ?next=, so the login form cannot be used as an open redirect. */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || UNSAFE_CHARS.test(next)) return PORTAL_HOME;
  try {
    const url = new URL(next, PROBE_ORIGIN);
    return url.origin === PROBE_ORIGIN ? url.pathname + url.search + url.hash : PORTAL_HOME;
  } catch {
    return PORTAL_HOME;
  }
}
