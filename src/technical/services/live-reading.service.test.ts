import { describe, expect, it } from "vitest";
import { INFO_GERMAN_HOME_LINE } from "@/server-info/fixtures/info.fixtures";
import type { SignalDefinition, SignalId, SignalResult } from "@/signals/types/signal.types";
import { LIVE_DEFINITIONS } from "@/technical/fixtures/live-reading.fixtures";
import { idSignals, serverViewOf } from "@/technical/services/live-reading.service";

/** A successful result of the signal, optionally randomised by the browser. */
const ok = (id: SignalId, randomised = false): SignalResult => ({
  id,
  hash: `hash-of-${id}`,
  reading: { status: "ok", value: id, summary: { key: "cpuCores" }, randomised },
});

describe("idSignals", () => {
  it("lists the signals of the ID with hash and bits, the strongest first", () => {
    const results = LIVE_DEFINITIONS.map(({ id }) => ok(id));

    expect(idSignals(LIVE_DEFINITIONS, results)).toEqual([
      { id: "fonts", hash: "hash-of-fonts", bits: 8 },
      { id: "canvas", hash: "hash-of-canvas", bits: 7 },
      { id: "cpu", hash: "hash-of-cpu", bits: 3 },
      { id: "screen", hash: "hash-of-screen", bits: 2 },
      { id: "timezone", hash: "hash-of-timezone", bits: 1 },
    ]);
  });

  it("leaves out signals that were not read or that the browser randomises", () => {
    const results: SignalResult[] = [
      ok("canvas", true),
      { id: "fonts", hash: null, reading: { status: "blocked" } },
      ok("cpu"),
    ];

    expect(idSignals(LIVE_DEFINITIONS, results).map(({ id }) => id)).toEqual(["cpu"]);
  });

  it("keeps the given order for signals worth the same", () => {
    const equal = LIVE_DEFINITIONS.map(
      (definition): SignalDefinition => ({ ...definition, entropyBits: 5 }),
    );
    const results = equal.map(({ id }) => ok(id));

    expect(idSignals(equal, results)[0]?.id).toBe("timezone");
  });

  it("is empty before anything was read", () => {
    expect(idSignals(LIVE_DEFINITIONS, [])).toEqual([]);
  });
});

describe("serverViewOf", () => {
  it("shows place, provider, connection and data centre", () => {
    expect(serverViewOf(INFO_GERMAN_HOME_LINE)).toEqual({
      place: "Berlin, DE",
      provider: "Deutsche Telekom AG",
      connection: "HTTP/3 · TLSv1.3",
      dataCentre: "FRA",
    });
  });

  it.each([
    ["only the country", null, "DE", "DE"],
    ["only the city", "Berlin", null, "Berlin"],
    ["neither", null, null, null],
  ])("handles a place with %s known", (_label, city, country, place) => {
    const info = {
      ...INFO_GERMAN_HOME_LINE,
      location: { ...INFO_GERMAN_HOME_LINE.location, city, country },
    };

    expect(serverViewOf(info).place).toBe(place);
  });
});
