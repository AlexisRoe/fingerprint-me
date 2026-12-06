import { describe, expect, it } from "vitest";
import type { SignalResult } from "@/signals/types/signal.types";
import { readingValue } from "@/signals/utils/reading-value.utils";

const RESULTS: SignalResult[] = [
  {
    id: "languages",
    hash: "a",
    reading: { status: "ok", value: ["de-DE"], summary: { key: "languages" } },
  },
  { id: "battery", hash: null, reading: { status: "blocked" } },
];

describe("readingValue", () => {
  it("returns the value of a signal that was read", () => {
    expect(readingValue(RESULTS, "languages")).toEqual(["de-DE"]);
  });

  it.each([
    ["could not be read", "battery"],
    ["is not in the results", "canvas"],
  ] as const)("returns undefined for a signal that %s", (_, id) => {
    expect(readingValue(RESULTS, id)).toBeUndefined();
  });
});
