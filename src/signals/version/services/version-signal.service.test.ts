import { describe, expect, it } from "vitest";
import { collectVersion } from "@/signals/version/services/version-signal.service";

const CHROME_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";

describe("collectVersion", () => {
  it("reads the user agent and the high-entropy client hints in Chromium", async () => {
    const requested: string[][] = [];
    const reading = await collectVersion({
      navigator: {
        userAgent: CHROME_UA,
        platform: "MacIntel",
        vendor: "Google Inc.",
        webdriver: false,
        userAgentData: {
          brands: [{ brand: "Google Chrome", version: "143" }],
          mobile: false,
          platform: "macOS",
          getHighEntropyValues: async (hints) => {
            requested.push(hints);
            return {
              platformVersion: "15.2.0",
              architecture: "arm",
              bitness: "64",
              model: "",
              formFactors: ["Desktop"],
              fullVersionList: [{ brand: "Google Chrome", version: "143.0.7499.40" }],
            };
          },
        },
      },
    });

    expect(requested[0]).toContain("fullVersionList");
    expect(reading.status).toBe("ok");
    if (reading.status !== "ok") return;
    expect(reading.summary).toEqual({
      key: "version",
      params: { browser: "Chrome", version: "143.0.7499.40", os: "macOS 15.2" },
    });
    expect(reading.value).toMatchObject({
      platform: "MacIntel",
      mobile: false,
      uaPlatform: "macOS",
      highEntropy: { architecture: "arm", bitness: "64" },
      webdriver: false,
    });
  });

  it("reports a remote-controlled browser (navigator.webdriver)", async () => {
    const reading = await collectVersion({ navigator: { userAgent: CHROME_UA, webdriver: true } });

    expect(reading).toMatchObject({ value: { webdriver: true } });
  });

  it("works from the user agent alone in Firefox and Safari", async () => {
    const reading = await collectVersion({
      navigator: {
        userAgent: "Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0",
      },
    });

    expect(reading.status === "ok" && reading.summary.params).toEqual({
      browser: "Firefox",
      version: "146.0",
      os: "Linux",
    });
    expect(reading.status === "ok" && reading.value).toMatchObject({
      brands: null,
      highEntropy: null,
      platform: null,
    });
  });

  it("reads the legacy navigator fields Firefox and Safari still fill in", async () => {
    const reading = await collectVersion({
      navigator: {
        userAgent: "Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0",
        appVersion: "5.0 (X11)",
        productSub: "20100101",
        buildID: "20181001000000",
        vendor: "",
        vendorSub: "",
        pdfViewerEnabled: true,
      },
    });

    expect(reading.status === "ok" && reading.value).toMatchObject({
      appVersion: "5.0 (X11)",
      productSub: "20100101",
      buildID: "20181001000000",
      vendor: null,
      vendorSub: null,
      pdfViewerEnabled: true,
    });
  });

  it("stores missing legacy fields as null (Chromium has no buildID)", async () => {
    const reading = await collectVersion({ navigator: { userAgent: CHROME_UA } });

    expect(reading.status === "ok" && reading.value).toMatchObject({
      appVersion: null,
      productSub: null,
      buildID: null,
      vendorSub: null,
      pdfViewerEnabled: null,
    });
  });

  it.each([
    ["a number as build id", { buildID: 20181001 }],
    ["a string as pdf flag", { pdfViewerEnabled: "true" }],
    ["an object as app version", { appVersion: { toString: () => "5.0" } }],
  ])("ignores %s", async (_, fields) => {
    const reading = await collectVersion({
      navigator: { userAgent: CHROME_UA, ...(fields as object) },
    });

    expect(reading.status === "ok" && reading.value).toMatchObject({
      appVersion: null,
      buildID: null,
      pdfViewerEnabled: null,
    });
  });

  it("keeps the low-entropy hints when detailed hints are refused", async () => {
    const reading = await collectVersion({
      navigator: {
        userAgent: CHROME_UA,
        userAgentData: {
          brands: [{ brand: "Google Chrome", version: "143" }],
          platform: "macOS",
          getHighEntropyValues: async () => {
            throw new DOMException("refused", "NotAllowedError");
          },
        },
      },
    });

    expect(reading.status === "ok" && reading.value).toMatchObject({ highEntropy: null });
    expect(reading.status === "ok" && reading.summary.params).toEqual({
      browser: "Chrome",
      version: "143",
      os: "macOS",
    });
  });

  it("shows question marks for an unrecognised browser", async () => {
    const reading = await collectVersion({ navigator: { userAgent: "curl/8.0" } });

    expect(reading.status === "ok" && reading.summary.params).toEqual({
      browser: "?",
      version: "",
      os: "?",
    });
  });

  it("is unsupported without a user agent", async () => {
    await expect(collectVersion({ navigator: {} })).resolves.toEqual({ status: "unsupported" });
  });
});
