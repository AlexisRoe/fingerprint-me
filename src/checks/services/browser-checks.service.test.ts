import { describe, expect, it } from "vitest";
import { CHROME_143_UA, checkInput } from "@/checks/fixtures/check-input.fixtures";
import {
  checkAcceptLanguage,
  checkAutomation,
  checkClientHints,
  checkPrivateMode,
  checkTampering,
  checkUserAgent,
} from "@/checks/services/browser-checks.service";

const UNKNOWN = { outcome: "unknown", message: "notEnoughData" };
const FIREFOX_UA = "Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0";

/** A check input whose request headers are `headers`. */
const withHeaders = (headers: Array<[string, string]>) =>
  checkInput({ serverInfo: (info) => (info.headers = headers) });

describe("checkAcceptLanguage", () => {
  it("is consistent when the header's first language is the reported one", () => {
    expect(checkAcceptLanguage(checkInput())).toEqual({
      outcome: "consistent",
      message: "languageSame",
      params: { header: "de-DE,de;q=0.9,en;q=0.8", language: "de-DE" },
    });
  });

  it("ignores case and quality values", () => {
    const input = withHeaders([["accept-language", "DE-de;q=1"]]);

    expect(checkAcceptLanguage(input).outcome).toBe("consistent");
  });

  it("finds a spoofed header", () => {
    const input = withHeaders([["accept-language", "en-US,en;q=0.9"]]);

    expect(checkAcceptLanguage(input)).toMatchObject({
      outcome: "mismatch",
      message: "languageDifferent",
    });
  });

  it("shows an oversized or hostile header shortened and as plain text", () => {
    const hostile = `<script>alert(1)</script>${"x".repeat(500)}`;
    const finding = checkAcceptLanguage(withHeaders([["accept-language", hostile]]));

    expect(finding.outcome).toBe("mismatch");
    expect(String(finding.params?.header)).toHaveLength(80);
  });

  it.each([
    ["without the header", withHeaders([])],
    ["with an empty header", withHeaders([["accept-language", ""]])],
    ["without languages", checkInput({ results: { languages: [] } })],
  ])("cannot compare %s", (_, input) => {
    expect(checkAcceptLanguage(input)).toEqual(UNKNOWN);
  });
});

describe("checkUserAgent", () => {
  it("is consistent when servers and scripts see the same user agent", () => {
    expect(checkUserAgent(checkInput())).toEqual({ outcome: "consistent", message: "uaSame" });
  });

  it("finds a user agent switcher", () => {
    const input = withHeaders([["user-agent", FIREFOX_UA]]);

    expect(checkUserAgent(input)).toEqual({ outcome: "mismatch", message: "uaDifferent" });
  });

  it.each([
    ["without the header", withHeaders([])],
    ["without a version reading", checkInput({ results: { version: null } })],
  ])("cannot compare %s", (_, input) => {
    expect(checkUserAgent(input)).toEqual(UNKNOWN);
  });
});

describe("checkClientHints", () => {
  it("is consistent when the hints carry the user agent's Chrome version", () => {
    expect(checkClientHints(checkInput())).toEqual({
      outcome: "consistent",
      message: "hintsSame",
      params: { version: "143" },
    });
  });

  it("reads the version of headless Chrome too", () => {
    const headless = CHROME_143_UA.replace("Chrome/", "HeadlessChrome/");
    const input = checkInput({ results: { version: { userAgent: headless } } });

    expect(checkClientHints(input)).toEqual({
      outcome: "consistent",
      message: "hintsSame",
      params: { version: "143" },
    });
  });

  it("finds hints of another version", () => {
    const input = checkInput({
      serverInfo: (info) => (info.clientHints.brands = '"Not A(Brand";v="99", "Chromium";v="141"'),
    });

    expect(checkClientHints(input)).toEqual({
      outcome: "mismatch",
      message: "hintsDifferent",
      params: { hints: "141", ua: "143" },
    });
  });

  it("finds Chrome's hints behind a Firefox user agent", () => {
    const input = checkInput({ results: { version: { userAgent: FIREFOX_UA } } });

    expect(checkClientHints(input)).toEqual({ outcome: "mismatch", message: "hintsUnexpected" });
  });

  it("expects no hints from Firefox", () => {
    const input = checkInput({
      results: { version: { userAgent: FIREFOX_UA } },
      serverInfo: (info) => (info.clientHints.brands = null),
    });

    expect(checkClientHints(input)).toEqual({ outcome: "consistent", message: "hintsNone" });
  });

  it("notes a Chrome user agent without hints", () => {
    const input = checkInput({ serverInfo: (info) => (info.clientHints.brands = null) });

    expect(checkClientHints(input)).toEqual({ outcome: "info", message: "hintsMissing" });
  });

  it.each([
    [
      "hints without a readable brand",
      checkInput({ serverInfo: (info) => (info.clientHints.brands = "garbage") }),
    ],
    ["no version reading", checkInput({ results: { version: null } })],
    ["no server answer", { ...checkInput(), serverInfo: null }],
  ])("cannot compare with %s", (_, input) => {
    expect(checkClientHints(input)).toEqual(UNKNOWN);
  });
});

describe("checkAutomation", () => {
  it("is consistent for a browser that is not remote-controlled", () => {
    expect(checkAutomation(checkInput())).toEqual({
      outcome: "consistent",
      message: "automationNo",
    });
  });

  it("finds a remote-controlled browser", () => {
    const input = checkInput({
      results: { version: { userAgent: CHROME_143_UA, webdriver: true } },
    });

    expect(checkAutomation(input)).toEqual({ outcome: "mismatch", message: "automationYes" });
  });

  it.each([
    ["the browser does not report it", { userAgent: CHROME_143_UA, webdriver: null }],
    ["the value is not a boolean", { userAgent: CHROME_143_UA, webdriver: "true" }],
  ])("cannot tell when %s", (_, version) => {
    expect(checkAutomation(checkInput({ results: { version } }))).toEqual(UNKNOWN);
  });
});

describe("checkPrivateMode", () => {
  it.each([
    [10.7, "consistent", "privateUnlikely"],
    [1, "consistent", "privateUnlikely"],
    [0.9, "info", "privateLikely"],
    [0, "info", "privateLikely"],
  ])("reads %f GB as %s", (quotaGb, outcome, message) => {
    expect(checkPrivateMode(checkInput({ results: { storage: { quotaGb } } }))).toEqual({
      outcome,
      message,
      params: { quota: quotaGb },
    });
  });

  it.each([
    ["no quota", { quotaGb: null }],
    ["no storage reading", null],
  ])("cannot tell with %s", (_, storage) => {
    expect(checkPrivateMode(checkInput({ results: { storage } }))).toEqual(UNKNOWN);
  });
});

describe("checkTampering", () => {
  it("is consistent when no checked API looks patched", () => {
    expect(checkTampering(checkInput())).toEqual({
      outcome: "consistent",
      message: "tamperingNo",
      params: { checked: 20 },
    });
  });

  it("finds patched APIs and names the first few", () => {
    const input = checkInput({
      results: {
        tampering: {
          patched: ["Navigator.userAgent", "Navigator.platform", "Screen.width", "Screen.height"],
          checked: 20,
        },
      },
    });

    expect(checkTampering(input)).toEqual({
      outcome: "mismatch",
      message: "tamperingYes",
      params: { count: 4, apis: "Navigator.userAgent, Navigator.platform, Screen.width …" },
    });
  });

  it.each([
    ["the signal was not read", { patched: undefined, checked: 20 }],
    ["the list is not a list", { patched: "Navigator.userAgent", checked: 20 }],
    ["an entry is not text", { patched: [7], checked: 20 }],
    ["nothing could be checked", { patched: [], checked: 0 }],
  ])("cannot tell when %s", (_, tampering) => {
    expect(checkTampering(checkInput({ results: { tampering } as never }))).toEqual(UNKNOWN);
  });
});
