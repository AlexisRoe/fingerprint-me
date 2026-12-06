import { describe, expect, it } from "vitest";
import {
  browserOf,
  identifyingBits,
  whereaboutsOf,
} from "@/fingerprint/services/fingerprint-summary.service";
import type {
  JsonValue,
  SignalDefinition,
  SignalReading,
  SignalResult,
  SignalSummary,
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

/** A successful result whose card text is `summary`. */
const withSummary = (id: SignalResult["id"], summary: SignalSummary): SignalResult => ({
  id,
  reading: { status: "ok", value: null, summary },
  hash: "h",
});

const BERLIN: SignalSummary = { key: "location", params: { city: "Berlin", country: "DE" } };
const COUNTRY_ONLY: SignalSummary = { key: "locationCountry", params: { country: "DE" } };
const ZONE: SignalSummary = {
  key: "timezone",
  params: { zone: "Europe/Berlin", offset: "+01:00" },
};

describe("whereaboutsOf", () => {
  it("gives the location when it was read", () => {
    expect(whereaboutsOf([withSummary("timezone", ZONE), withSummary("location", BERLIN)])).toEqual(
      { kind: "location", summary: BERLIN },
    );
  });

  it("gives the location when only the country is known", () => {
    expect(whereaboutsOf([withSummary("location", COUNTRY_ONLY)])).toEqual({
      kind: "location",
      summary: COUNTRY_ONLY,
    });
  });

  it.each([
    ["could not be asked", [notRead("location", "failed")]],
    ["knew no location", [notRead("location", "unsupported")]],
    ["was not read at all", []],
  ])("falls back to the time zone when the location %s", (_, location) => {
    expect(whereaboutsOf([...location, withSummary("timezone", ZONE)])).toEqual({
      kind: "timezone",
      summary: ZONE,
    });
  });

  it.each([
    ["no readings", []],
    ["neither signal read", [notRead("location", "failed"), notRead("timezone", "unsupported")]],
  ])("is null with %s", (_, results) => {
    expect(whereaboutsOf(results)).toBeNull();
  });
});
