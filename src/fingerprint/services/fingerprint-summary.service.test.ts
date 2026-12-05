import { describe, expect, it } from "vitest";
import {
  browserOf,
  detectProtections,
  identifyingBits,
} from "@/fingerprint/services/fingerprint-summary.service";
import type {
  JsonValue,
  SignalDefinition,
  SignalReading,
  SignalResult,
} from "@/signals/types/signal.types";

/** A definition with the given entropy. */
const definition = (
  id: SignalDefinition["id"],
  entropyBits: number,
  partOfId = true,
): SignalDefinition => ({
  id,
  category: "device",
  source: "script",
  identifies: 1,
  stability: 1,
  entropyBits,
  partOfId,
  collect: async () => ({ status: "unsupported" }),
});

/** A successful result with `value`. */
const ok = (id: SignalResult["id"], value: JsonValue = 1, randomised = false): SignalResult => ({
  id,
  reading: { status: "ok", value, summary: { key: "cpuCores" }, randomised },
  hash: "h",
});

/** An unread result. */
const notRead = (id: SignalResult["id"], status: Exclude<SignalReading["status"], "ok">) => ({
  id,
  reading: { status },
  hash: null,
});

const FIREFOX_UA = "Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0";
/** A version value with just a user agent. */
const version = (userAgent: string, brands: JsonValue = null) =>
  ok("version", {
    userAgent,
    platform: null,
    vendor: null,
    brands,
    mobile: null,
    uaPlatform: null,
    highEntropy: null,
  });

describe("identifyingBits", () => {
  const definitions = [
    definition("screen", 4.5),
    definition("cpu", 2),
    definition("battery", 3, false),
  ];

  it("adds the entropy of the readings that make up the ID, rounded", () => {
    expect(identifyingBits(definitions, [ok("screen"), ok("cpu"), ok("battery")])).toBe(7);
  });

  it("counts nothing for randomised or unread signals", () => {
    expect(identifyingBits(definitions, [ok("screen", 1, true), notRead("cpu", "blocked")])).toBe(
      0,
    );
  });
});

describe("browserOf", () => {
  it("describes the browser from the version reading", () => {
    expect(browserOf([version(FIREFOX_UA)])).toEqual({
      browser: "Firefox",
      version: "146.0",
      os: "Linux",
    });
  });

  it.each([
    ["no version reading", []],
    ["an unread version", [notRead("version", "failed")]],
    ["a malformed value", [ok("version", { userAgent: 5 })]],
    ["a non-object value", [ok("version", "Firefox")]],
  ])("is null for %s", (_, results) => {
    expect(browserOf(results)).toBeNull();
  });
});

describe("detectProtections", () => {
  it("finds none in an unprotected browser", () => {
    expect(
      detectProtections([version(FIREFOX_UA), ok("timezone", { timeZone: "Europe/Berlin" })]),
    ).toEqual([]);
  });

  it("recognises Brave by its brand", () => {
    expect(
      detectProtections([version("Chrome/143", [{ brand: "Brave", version: "143" }])]),
    ).toEqual(["brave"]);
  });

  it("recognises randomised readings", () => {
    expect(detectProtections([ok("screen", 1, true)])).toEqual(["randomised"]);
  });

  it("recognises Firefox resistFingerprinting by its forced UTC time zone", () => {
    expect(detectProtections([version(FIREFOX_UA), ok("timezone", { timeZone: "UTC" })])).toEqual([
      "resistFingerprinting",
    ]);
  });

  it("does not suspect resistFingerprinting in other browsers in UTC", () => {
    expect(
      detectProtections([
        version("Mozilla/5.0 Chrome/143.0.0.0"),
        ok("timezone", { timeZone: "UTC" }),
      ]),
    ).toEqual([]);
  });
});
