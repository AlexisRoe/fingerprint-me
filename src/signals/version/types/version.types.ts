/** One brand of the User-Agent Client Hints brand list, e.g. `{ brand: "Google Chrome", version: "143" }`. */
export interface UaBrand {
  /** Brand name; includes GREASE entries such as `"Not.A/Brand"`. */
  brand: string;
  /** Major (brands) or full (fullVersionList) version. */
  version: string;
}

/** The high-entropy client hints a page can request (Chromium only). */
export interface HighEntropyHints {
  /** OS version, e.g. `"15.2.0"` on macOS, `"15.0.0"` (= Windows 11) on Windows. */
  platformVersion?: string;
  /** Brands with full versions. */
  fullVersionList?: UaBrand[];
  /** CPU architecture, e.g. `"arm"`. */
  architecture?: string;
  /** `"64"` or `"32"`. */
  bitness?: string;
  /** Device model on Android, empty elsewhere. */
  model?: string;
  /** Form factors, e.g. `["Desktop"]`. */
  formFactors?: string[];
}

/** The raw value of the browser version signal. */
export interface VersionValue {
  /** `navigator.userAgent` (reduced in Chromium). */
  userAgent: string;
  /** `navigator.platform`, e.g. `"MacIntel"`. */
  platform: string | null;
  /** `navigator.vendor`, e.g. `"Google Inc."`. */
  vendor: string | null;
  /** `navigator.vendorSub`; empty (`null`) in current browsers, so a value points to spoofing. */
  vendorSub: string | null;
  /** `navigator.appVersion`, the user agent without its `Mozilla/` prefix. */
  appVersion: string | null;
  /** `navigator.productSub`: `"20030107"` (Chromium, Safari) or `"20100101"` (Firefox). */
  productSub: string | null;
  /** `navigator.buildID`; Firefox only. */
  buildID: string | null;
  /** `navigator.pdfViewerEnabled`; `null` where the browser does not report it. */
  pdfViewerEnabled: boolean | null;
  /** Low-entropy brand list (Chromium only). */
  brands: UaBrand[] | null;
  /** Whether the browser says it is mobile (Chromium only). */
  mobile: boolean | null;
  /** OS name from client hints, e.g. `"macOS"` (Chromium only). */
  uaPlatform: string | null;
  /** High-entropy hints, or `null` when unavailable or refused. */
  highEntropy: HighEntropyHints | null;
  /**
   * `navigator.webdriver`: `true` when the browser says it is remote-controlled (automation, bots),
   * `null` when the browser does not report it.
   */
  webdriver: boolean | null;
}

/** A browser described for people, e.g. Chrome 143.0.7499.40 on macOS 15.2. */
export interface BrowserDescription {
  /** Browser name, e.g. `"Chrome"`; `null` when unrecognised. */
  browser: string | null;
  /** Version, as precise as the browser reveals; `null` when unknown. */
  version: string | null;
  /** Operating system with version where known, e.g. `"macOS 15.2"`; `null` when unknown. */
  os: string | null;
}
