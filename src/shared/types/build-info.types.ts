/**
 * Which build of the app is running: fixed when `vite build` runs and shown in the footer, so anyone
 * can tell which version is actually served.
 */
export interface BuildInfo {
  /** The app version from `package.json` (semver, without a leading `v`), or `unknown`. */
  version: string;
  /** The first 7 hex characters of the built commit, or `unknown` when it could not be determined. */
  commit: string;
  /** When the build ran, as an ISO 8601 UTC timestamp (`2026-12-06T20:31:00.000Z`). */
  builtAt: string;
}
