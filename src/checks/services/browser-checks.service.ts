import {
  GREASE_BRAND_PATTERN,
  PRIVATE_WINDOW_QUOTA_GB,
  SHOWN_PATCHED_APIS,
} from "@/checks/constants/checks.constants";
import type { CheckFinding, CheckInput } from "@/checks/types/check.types";
import { shortenText } from "@/checks/utils/check-text.utils";
import type { InfoResponse } from "@/shared/types/api.types";
import { readingValue } from "@/signals/utils/reading-value.utils";

/** The finding when a check lacks the data it compares. */
const NOT_ENOUGH_DATA: CheckFinding = { outcome: "unknown", message: "notEnoughData" };

/** Pattern of the Chrome major version in a user agent string (`HeadlessChrome/` included). */
const CHROME_VERSION = /(?:\b|Headless)Chrome\/(\d+)/;

/** Pattern of a brand and its version in a `Sec-CH-UA` header. */
const HINT_BRAND = /"([^"]*)";\s*v="(\d+)"/g;

/** A request header as the server saw it, or `null`. */
function header(serverInfo: InfoResponse | null, name: string): string | null {
  return serverInfo?.headers.find(([key]) => key === name)?.[1] ?? null;
}

/** A field of the version signal's raw value, or `undefined`. */
function versionField(input: CheckInput, field: "userAgent" | "webdriver"): unknown {
  const value = readingValue(input.results, "version");
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)[field]
    : undefined;
}

/**
 * Whether the first language of the `Accept-Language` header (what servers get) is the first
 * language `navigator.languages` reports to scripts. Spoofing extensions often change one only.
 *
 * @example
 * checkAcceptLanguage({ results, serverInfo, now: new Date() });
 */
export function checkAcceptLanguage(input: CheckInput): CheckFinding {
  const sent = header(input.serverInfo, "accept-language");
  const languages = readingValue(input.results, "languages");
  const reported =
    Array.isArray(languages) && typeof languages[0] === "string" ? languages[0] : null;
  const first = sent?.split(",")[0]?.split(";")[0]?.trim() ?? "";
  if (!sent || !first || !reported) return NOT_ENOUGH_DATA;

  const params = { header: shortenText(sent), language: reported };
  return first.toLowerCase() === reported.toLowerCase()
    ? { outcome: "consistent", message: "languageSame", params }
    : { outcome: "mismatch", message: "languageDifferent", params };
}

/**
 * Whether the `User-Agent` header servers get is exactly the `navigator.userAgent` scripts read.
 *
 * @example
 * checkUserAgent({ results, serverInfo, now: new Date() });
 */
export function checkUserAgent(input: CheckInput): CheckFinding {
  const sent = header(input.serverInfo, "user-agent");
  const reported = versionField(input, "userAgent");
  if (!sent || typeof reported !== "string") return NOT_ENOUGH_DATA;
  return sent === reported
    ? { outcome: "consistent", message: "uaSame" }
    : { outcome: "mismatch", message: "uaDifferent" };
}

/**
 * Whether the client hints (`Sec-CH-UA`, Chromium only) fit the user agent: the same major version
 * for a Chrome user agent, none for a browser that has no client hints (Firefox, Safari). A Chrome
 * user agent without hints is `info` (privacy tools strip them).
 *
 * @example
 * checkClientHints({ results, serverInfo, now: new Date() });
 */
export function checkClientHints(input: CheckInput): CheckFinding {
  const userAgent = versionField(input, "userAgent");
  if (typeof userAgent !== "string" || !input.serverInfo) return NOT_ENOUGH_DATA;
  const hints = input.serverInfo.clientHints.brands;
  const chromeMajor = CHROME_VERSION.exec(userAgent)?.[1] ?? null;

  if (!hints) {
    return chromeMajor
      ? { outcome: "info", message: "hintsMissing" }
      : { outcome: "consistent", message: "hintsNone" };
  }
  if (!chromeMajor) return { outcome: "mismatch", message: "hintsUnexpected" };
  const versions = [...hints.matchAll(HINT_BRAND)]
    .filter(([, brand = ""]) => !GREASE_BRAND_PATTERN.test(brand))
    .map(([, , version = ""]) => version);
  if (versions.length === 0) return NOT_ENOUGH_DATA;
  return versions.includes(chromeMajor)
    ? { outcome: "consistent", message: "hintsSame", params: { version: chromeMajor } }
    : {
        outcome: "mismatch",
        message: "hintsDifferent",
        params: { hints: versions[0] ?? "?", ua: chromeMajor },
      };
}

/**
 * Whether the browser says it is remote-controlled (`navigator.webdriver`), as automated tests and
 * bots must.
 *
 * @example
 * checkAutomation({ results, serverInfo, now: new Date() });
 */
export function checkAutomation(input: CheckInput): CheckFinding {
  const webdriver = versionField(input, "webdriver");
  if (typeof webdriver !== "boolean") return NOT_ENOUGH_DATA;
  return webdriver
    ? { outcome: "mismatch", message: "automationYes" }
    : { outcome: "consistent", message: "automationNo" };
}

/**
 * Whether the storage quota is as small as in a private window (`info`, a heuristic below 1 GB).
 *
 * @example
 * checkPrivateMode({ results, serverInfo, now: new Date() });
 */
export function checkPrivateMode(input: CheckInput): CheckFinding {
  const storage = readingValue(input.results, "storage");
  const quota =
    typeof storage === "object" && storage !== null
      ? (storage as Record<string, unknown>).quotaGb
      : undefined;
  if (typeof quota !== "number") return NOT_ENOUGH_DATA;
  return quota < PRIVATE_WINDOW_QUOTA_GB
    ? { outcome: "info", message: "privateLikely", params: { quota } }
    : { outcome: "consistent", message: "privateUnlikely", params: { quota } };
}

/**
 * Whether the APIs fingerprinting scripts read are still the browser's own (from the tampering
 * signal). A patched one means a user agent switcher, an anti-fingerprinting extension or a bot
 * framework rewrites what the page sees, which anti-fraud systems treat as lying.
 *
 * @example
 * checkTampering({ results, serverInfo, now: new Date(), gpuTiming: null });
 */
export function checkTampering(input: CheckInput): CheckFinding {
  const value = readingValue(input.results, "tampering");
  const { patched, checked } =
    typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
  if (
    !Array.isArray(patched) ||
    !patched.every((name) => typeof name === "string") ||
    typeof checked !== "number" ||
    checked === 0
  ) {
    return NOT_ENOUGH_DATA;
  }
  if (patched.length === 0) {
    return { outcome: "consistent", message: "tamperingNo", params: { checked } };
  }
  const shown = patched.slice(0, SHOWN_PATCHED_APIS).join(", ");
  return {
    outcome: "mismatch",
    message: "tamperingYes",
    params: {
      count: patched.length,
      apis: patched.length > SHOWN_PATCHED_APIS ? `${shown} …` : shown,
    },
  };
}
