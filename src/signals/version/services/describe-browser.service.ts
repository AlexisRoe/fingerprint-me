import type {
  BrowserDescription,
  UaBrand,
  VersionValue,
} from "@/signals/version/types/version.types";

/** Brand names in client hints mapped to the names people know; GREASE and generic brands drop out. */
const BRAND_NAMES: ReadonlyArray<readonly [pattern: RegExp, name: string]> = [
  [/^Microsoft Edge$/, "Edge"],
  [/^Opera$/, "Opera"],
  [/^Brave$/, "Brave"],
  [/^Samsung Internet$/, "Samsung Internet"],
  [/^Vivaldi$/, "Vivaldi"],
  [/^Google Chrome$/, "Chrome"],
];

/** User agent tokens, most specific first: [pattern with the version in group 1, name]. */
const UA_BROWSERS: ReadonlyArray<readonly [pattern: RegExp, name: string]> = [
  [/Edg(?:A|iOS)?\/([\d.]+)/, "Edge"],
  [/OPR\/([\d.]+)/, "Opera"],
  [/SamsungBrowser\/([\d.]+)/, "Samsung Internet"],
  [/(?:Firefox|FxiOS)\/([\d.]+)/, "Firefox"],
  [/CriOS\/([\d.]+)/, "Chrome"],
  [/Chrome\/([\d.]+)/, "Chrome"],
  [/Version\/([\d.]+).*Safari\//, "Safari"],
];

/** The best-known brand of a client hints list, or `null` (only GREASE / Chromium). */
function brandFromHints(brands: readonly UaBrand[] | null | undefined): UaBrand | null {
  if (!brands) return null;
  for (const [pattern, name] of BRAND_NAMES) {
    const match = brands.find((entry) => pattern.test(entry.brand));
    if (match) return { brand: name, version: match.version };
  }
  const chromium = brands.find((entry) => entry.brand === "Chromium");
  return chromium ? { brand: "Chromium", version: chromium.version } : null;
}

/** `"15.2.0"` → `"15.2"`; drops trailing `.0` groups. */
function trimVersion(version: string): string {
  return version.replace(/(\.0)+$/, "");
}

/** OS from client hints, where Chromium reveals the real version. */
function osFromHints(platform: string | null, version: string | undefined): string | null {
  if (!platform) return null;
  const name = platform.replace(/"/g, "");
  if (!version) return name;
  if (name === "Windows") {
    const major = Number.parseInt(version, 10);
    return major >= 13 ? "Windows 11" : major > 0 ? "Windows 10" : "Windows";
  }
  return `${name} ${trimVersion(version)}`;
}

/** OS from the user agent string (frozen at old versions in modern browsers). */
function osFromUserAgent(userAgent: string): string | null {
  const ios = /(?:iPhone|iPad|iPod).*? OS (\d+)_(\d+)/.exec(userAgent);
  if (ios) return `iOS ${ios[1]}.${ios[2]}`;
  const android = /Android (\d+(?:\.\d+)?)/.exec(userAgent);
  if (android) return `Android ${android[1]}`;
  if (/Windows NT/.test(userAgent)) return "Windows";
  if (/CrOS/.test(userAgent)) return "ChromeOS";
  if (/Mac OS X/.test(userAgent)) return "macOS";
  if (/Linux/.test(userAgent)) return "Linux";
  return null;
}

/**
 * Describes a browser for people from the version signal's raw value: name, version and operating
 * system. Prefers the high-entropy client hints (exact build, real OS version) and falls back to the
 * user agent string, whose OS version modern browsers freeze. Unknown parts are `null`.
 *
 * @example
 * describeBrowser(value); // { browser: "Chrome", version: "143.0.7499.40", os: "macOS 15.2" }
 */
export function describeBrowser(value: VersionValue): BrowserDescription {
  const fromHints =
    brandFromHints(value.highEntropy?.fullVersionList) ?? brandFromHints(value.brands);
  const fromUa = UA_BROWSERS.map(([pattern, name]) => {
    const match = pattern.exec(value.userAgent);
    return match ? { brand: name, version: match[1] ?? "" } : null;
  }).find(Boolean);
  const brand = fromHints ?? fromUa ?? null;

  return {
    browser: brand?.brand ?? null,
    version: brand?.version || null,
    os:
      osFromHints(value.uaPlatform, value.highEntropy?.platformVersion) ??
      osFromUserAgent(value.userAgent),
  };
}
