import { UNKNOWN_BUILD_VALUE } from "@/shared/constants/build-info.constants";

/** An ISO 8601 UTC timestamp as `vite build` records it (`2026-12-06T20:31:05.123Z`). */
const ISO_TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;

/**
 * The build time as shown in the footer: to the minute, in UTC, so every visitor sees the same value
 * and can compare it with the deploy log.
 *
 * @param builtAt The ISO 8601 UTC timestamp of the build.
 * @returns `YYYY-MM-DD HH:mm UTC`, or `unknown` for anything that is not a valid timestamp.
 * @example
 * formatBuildDate("2026-12-06T20:31:05.123Z"); // "2026-12-06 20:31 UTC"
 */
export function formatBuildDate(builtAt: string): string {
  const date = new Date(builtAt);
  if (!ISO_TIMESTAMP_PATTERN.test(builtAt) || Number.isNaN(date.getTime())) {
    return UNKNOWN_BUILD_VALUE;
  }
  const iso = date.toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
}
