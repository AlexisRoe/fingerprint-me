import type { SignalReading } from "@/signals/types/signal.types";
import { booleanOrNull, textOrNull } from "@/signals/utils/value-guards.utils";
import { describeBrowser } from "@/signals/version/services/describe-browser.service";
import type {
  HighEntropyHints,
  UaBrand,
  VersionValue,
} from "@/signals/version/types/version.types";

/** High-entropy client hints the signal requests. */
const HIGH_ENTROPY_HINTS = [
  "platformVersion",
  "fullVersionList",
  "architecture",
  "bitness",
  "model",
  "formFactors",
];

/** The browser globals the version signal reads. */
export interface VersionSource {
  /** The browser's `navigator`. */
  navigator?: {
    /** The user agent string. */
    userAgent?: string;
    /** Legacy platform string, e.g. `"MacIntel"`. */
    platform?: string;
    /** Legacy vendor string, e.g. `"Google Inc."`. */
    vendor?: string;
    /** Legacy vendor version; empty in every current browser. */
    vendorSub?: string;
    /** Legacy version string, e.g. `"5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/…"`. */
    appVersion?: string;
    /** Legacy build date: `"20030107"` in Chromium and Safari, `"20100101"` in Firefox. */
    productSub?: string;
    /** Build ID; Firefox only, frozen at `"20181001000000"` since Firefox 64. */
    buildID?: string;
    /** Whether PDFs open inside the browser; `false` when the built-in viewer is switched off. */
    pdfViewerEnabled?: boolean;
    /** Whether the browser is remote-controlled (WebDriver, automation). */
    webdriver?: boolean;
    /** User-Agent Client Hints (Chromium only). */
    userAgentData?: {
      /** Brands with major versions. */
      brands?: UaBrand[];
      /** Whether the browser is mobile. */
      mobile?: boolean;
      /** OS name, e.g. `"macOS"`. */
      platform?: string;
      /** Requests detailed hints; may reject when a policy forbids them. */
      getHighEntropyValues?: (hints: string[]) => Promise<HighEntropyHints>;
    };
  };
}

/**
 * Reads the browser's identity: the user agent string, the legacy navigator fields that tell engines
 * apart (`appVersion`, `productSub`, `buildID`, `vendorSub`), whether the built-in PDF viewer is on and,
 * in Chromium, the User-Agent Client Hints including the high-entropy ones (exact build, OS version,
 * architecture, model). The card shows e.g.
 * "Chrome 143.0.7499.40 · macOS 15.2". Changes with every browser update, so not part of the ID.
 *
 * @param source Defaults to the browser window; tests pass a fake.
 * @example
 * await collectVersion();
 */
export async function collectVersion(
  source: VersionSource = globalThis as unknown as VersionSource,
): Promise<SignalReading> {
  const navigator = source.navigator;
  if (!navigator || typeof navigator.userAgent !== "string") return { status: "unsupported" };
  const data = navigator.userAgentData;

  let highEntropy: HighEntropyHints | null = null;
  try {
    highEntropy = (await data?.getHighEntropyValues?.(HIGH_ENTROPY_HINTS)) ?? null;
  } catch {
    highEntropy = null;
  }

  const value: VersionValue = {
    userAgent: navigator.userAgent,
    platform: textOrNull(navigator.platform),
    vendor: textOrNull(navigator.vendor),
    vendorSub: textOrNull(navigator.vendorSub),
    appVersion: textOrNull(navigator.appVersion),
    productSub: textOrNull(navigator.productSub),
    buildID: textOrNull(navigator.buildID),
    pdfViewerEnabled: booleanOrNull(navigator.pdfViewerEnabled),
    brands: data?.brands ? data.brands.map(({ brand, version }) => ({ brand, version })) : null,
    mobile: typeof data?.mobile === "boolean" ? data.mobile : null,
    uaPlatform: textOrNull(data?.platform),
    highEntropy: highEntropy
      ? {
          platformVersion: highEntropy.platformVersion,
          fullVersionList: highEntropy.fullVersionList?.map(({ brand, version }) => ({
            brand,
            version,
          })),
          architecture: highEntropy.architecture,
          bitness: highEntropy.bitness,
          model: highEntropy.model,
          formFactors: highEntropy.formFactors,
        }
      : null,
    webdriver: typeof navigator.webdriver === "boolean" ? navigator.webdriver : null,
  };
  const described = describeBrowser(value);

  return {
    status: "ok",
    value: JSON.parse(JSON.stringify(value)),
    summary: {
      key: "version",
      params: {
        browser: described.browser ?? "?",
        version: described.version ?? "",
        os: described.os ?? "?",
      },
    },
  };
}
