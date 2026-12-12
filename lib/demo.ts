/**
 * Everything that is not production may hold demo data (pnpm demo:apply), so guests are told so.
 * A missing APP_ENV counts as demo: a production build that forgot it shows the notice, which is
 * noticed at once, instead of a demo passing itself off as the real venue.
 */
export function isDemoEnvironment(appEnv: string | undefined): boolean {
  return appEnv !== "production";
}
