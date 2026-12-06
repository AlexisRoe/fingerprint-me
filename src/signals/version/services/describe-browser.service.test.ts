import { describe, expect, it } from "vitest";
import { describeBrowser } from "@/signals/version/services/describe-browser.service";
import type { VersionValue } from "@/signals/version/types/version.types";

/** A version value with only a user agent string, as Firefox and Safari give. */
const ua = (userAgent: string): VersionValue => ({
  userAgent,
  platform: null,
  vendor: null,
  vendorSub: null,
  appVersion: null,
  productSub: null,
  buildID: null,
  pdfViewerEnabled: null,
  brands: null,
  mobile: null,
  uaPlatform: null,
  highEntropy: null,
  webdriver: null,
});

describe("describeBrowser", () => {
  it.each([
    [
      "Firefox on Windows",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0",
      { browser: "Firefox", version: "146.0", os: "Windows" },
    ],
    [
      "Safari on macOS",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15",
      { browser: "Safari", version: "26.1", os: "macOS" },
    ],
    [
      "Safari on iPhone",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1",
      { browser: "Safari", version: "26.1", os: "iOS 26.1" },
    ],
    [
      "Chrome on iPhone",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.7499.40 Mobile/15E148 Safari/604.1",
      { browser: "Chrome", version: "143.0.7499.40", os: "iOS 26.1" },
    ],
    [
      "Edge on Windows (user agent only)",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0",
      { browser: "Edge", version: "143.0.0.0", os: "Windows" },
    ],
    [
      "Samsung Internet on Android",
      "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36",
      { browser: "Samsung Internet", version: "28.0", os: "Android 14" },
    ],
    [
      "Chrome on ChromeOS",
      "Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36",
      { browser: "Chrome", version: "143.0.0.0", os: "ChromeOS" },
    ],
    [
      "Firefox on Linux",
      "Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0",
      { browser: "Firefox", version: "146.0", os: "Linux" },
    ],
    ["an unknown agent", "curl/8.0", { browser: null, version: null, os: null }],
    ["an empty agent", "", { browser: null, version: null, os: null }],
  ])("recognises %s from the user agent", (_, userAgent, expected) => {
    expect(describeBrowser(ua(userAgent))).toEqual(expected);
  });

  it("prefers the client hints: exact build and the real macOS version", () => {
    const value: VersionValue = {
      ...ua("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/143.0.0.0 Safari/537.36"),
      brands: [
        { brand: "Not.A/Brand", version: "99" },
        { brand: "Chromium", version: "143" },
        { brand: "Google Chrome", version: "143" },
      ],
      uaPlatform: "macOS",
      highEntropy: {
        platformVersion: "15.2.0",
        fullVersionList: [
          { brand: "Not.A/Brand", version: "99.0.0.0" },
          { brand: "Chromium", version: "143.0.7499.40" },
          { brand: "Google Chrome", version: "143.0.7499.40" },
        ],
      },
    };

    expect(describeBrowser(value)).toEqual({
      browser: "Chrome",
      version: "143.0.7499.40",
      os: "macOS 15.2",
    });
  });

  it.each([
    ["15.0.0", "Windows 11"],
    ["10.0.0", "Windows 10"],
    ["1.0.0", "Windows 10"],
    ["0.3.0", "Windows"],
    ["0.0.0", "Windows"],
  ])(
    "maps Windows platform version %s to %s (Microsoft's UA-CH table: 0.x = 7/8, 1-10 = 10, 13+ = 11)",
    (platformVersion, os) => {
      const value: VersionValue = {
        ...ua("Mozilla/5.0 (Windows NT 10.0) Chrome/143.0.0.0"),
        uaPlatform: "Windows",
        highEntropy: { platformVersion },
      };

      expect(describeBrowser(value).os).toBe(os);
    },
  );

  it("names Brave, which hides behind a Chrome user agent, from its client hints brand", () => {
    const value: VersionValue = {
      ...ua("Mozilla/5.0 (Macintosh) Chrome/143.0.0.0 Safari/537.36"),
      brands: [
        { brand: "Brave", version: "143" },
        { brand: "Chromium", version: "143" },
      ],
      uaPlatform: "macOS",
    };

    expect(describeBrowser(value)).toEqual({ browser: "Brave", version: "143", os: "macOS" });
  });

  it("falls back to Chromium when only the generic brand is listed", () => {
    const value: VersionValue = {
      ...ua(""),
      brands: [
        { brand: "Not_A Brand", version: "8" },
        { brand: "Chromium", version: "143" },
      ],
    };

    expect(describeBrowser(value).browser).toBe("Chromium");
  });
});
