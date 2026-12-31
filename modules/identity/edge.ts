// Keep Next.js proxy imports separate from the identity barrel, which also exports server services.
export { isProtectedPath, LOGIN_PATH, loginRedirect, safeNextPath } from "./domain/routes";
