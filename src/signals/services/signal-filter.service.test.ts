import { describe, expect, it } from "vitest";
import { filterSignals, isFiltered } from "@/signals/services/signal-filter.service";
import type { ExplorerFilters, ExplorerSignal } from "@/signals/types/signal-explorer.types";

/** An explorer signal with the given fields and neutral defaults. */
function signal(
  fields: Partial<ExplorerSignal> & Pick<ExplorerSignal, "id" | "name">,
): ExplorerSignal {
  return {
    category: "device",
    source: "script",
    identifies: 1,
    stability: 1,
    where: "",
    valueText: "",
    categoryLabel: "Device",
    keywords: "",
    ...fields,
  };
}

const SIGNALS: ExplorerSignal[] = [
  signal({ id: "screen", name: "Screen", identifies: 3, stability: 4, valueText: "3024 × 1964" }),
  signal({ id: "cpu", name: "Processor and memory", identifies: 2, stability: 5 }),
  signal({
    id: "timezone",
    name: "Time zone",
    category: "place",
    categoryLabel: "Language and place",
    identifies: 3,
    stability: 4,
    keywords: "time zeit hora",
  }),
  signal({
    id: "ip",
    name: "Internet address",
    category: "network",
    categoryLabel: "Network",
    source: "server",
    identifies: 4,
    stability: 2,
    where: "Every request carries your internet address.",
  }),
  signal({
    id: "cssFeatures",
    name: "CSS feature support",
    category: "browser",
    source: "css",
    identifies: 3,
    stability: 1,
  }),
];

const ALL: ExplorerFilters = { query: "", category: "all", source: "all", sort: "identifying" };
const ids = (result: { visible: ExplorerSignal[] }) => result.visible.map((entry) => entry.id);

describe("filterSignals", () => {
  it("sorts by identifying power, then stability, then name", () => {
    expect(ids(filterSignals(SIGNALS, ALL, "en"))).toEqual([
      "ip",
      "screen",
      "timezone",
      "cssFeatures",
      "cpu",
    ]);
  });

  it("sorts by stability, then identifying power", () => {
    expect(ids(filterSignals(SIGNALS, { ...ALL, sort: "stable" }, "en"))).toEqual([
      "cpu",
      "screen",
      "timezone",
      "ip",
      "cssFeatures",
    ]);
  });

  it("sorts by name in the visitor's language", () => {
    expect(ids(filterSignals(SIGNALS, { ...ALL, sort: "name" }, "en"))).toEqual([
      "cssFeatures",
      "ip",
      "cpu",
      "screen",
      "timezone",
    ]);
  });

  it.each([
    ["the name", "screen", ["screen"]],
    ["the shown value", "3024", ["screen"]],
    ["the explanation", "request carries", ["ip"]],
    ["the category name", "network", ["ip"]],
    ["a keyword in another language", "Zeit", ["timezone"]],
    ["text with surrounding spaces and capitals", "  SCREEN ", ["screen"]],
  ])("finds a signal by %s", (_, query, expected) => {
    expect(ids(filterSignals(SIGNALS, { ...ALL, query }, "en"))).toEqual(expected);
  });

  it.each([
    ["no match", "nothing like this"],
    ["markup", "<script>alert(1)</script>"],
    ["a regular expression", ".*"],
  ])("returns nothing for %s", (_, query) => {
    expect(filterSignals(SIGNALS, { ...ALL, query }, "en").visible).toEqual([]);
  });

  it("filters by source", () => {
    expect(ids(filterSignals(SIGNALS, { ...ALL, source: "server" }, "en"))).toEqual(["ip"]);
  });

  it("filters by category", () => {
    expect(ids(filterSignals(SIGNALS, { ...ALL, category: "device" }, "en"))).toEqual([
      "screen",
      "cpu",
    ]);
  });

  it("counts matches per category without the category filter", () => {
    const result = filterSignals(SIGNALS, { ...ALL, category: "network", source: "script" }, "en");

    expect(result.visible).toEqual([]);
    expect(result.categoryCounts).toEqual({
      all: 3,
      device: 2,
      graphics: 0,
      browser: 0,
      place: 1,
      settings: 0,
      network: 0,
    });
  });

  it("does not reorder the input", () => {
    const input = [...SIGNALS];
    filterSignals(input, { ...ALL, sort: "name" }, "en");

    expect(input).toEqual(SIGNALS);
  });

  it("handles no signals", () => {
    expect(filterSignals([], ALL, "en").categoryCounts.all).toBe(0);
  });
});

describe("isFiltered", () => {
  it.each([
    [ALL, false],
    [{ ...ALL, sort: "name" as const }, false],
    [{ ...ALL, query: "x" }, true],
    [{ ...ALL, category: "device" as const }, true],
    [{ ...ALL, source: "css" as const }, true],
  ])("is %s → %s", (filters, expected) => {
    expect(isFiltered(filters)).toBe(expected);
  });
});
