import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Language } from "@/i18n/types/language.types";
import { useSignalExplorer } from "@/signals/hooks/use-signal-explorer.hook";
import type { SignalDefinition, SignalResult } from "@/signals/types/signal.types";
import type { SignalCardModel } from "@/signals/types/signal-explorer.types";
import { createTestProviders } from "@/test/render.utils";

/** A definition with the given ratings. */
const definition = (
  id: SignalDefinition["id"],
  fields: Partial<SignalDefinition> = {},
): SignalDefinition => ({
  id,
  category: "device",
  source: "script",
  identifies: 1,
  stability: 1,
  entropyBits: 1,
  partOfId: true,
  collect: async () => ({ status: "unsupported" }),
  ...fields,
});

const DEFINITIONS = [
  definition("screen", { identifies: 3, stability: 4 }),
  definition("voices", { category: "browser", identifies: 4, stability: 4 }),
  definition("timezone", {
    category: "place",
    identifies: 3,
    stability: 5,
    keywords: "time zeit hora",
  }),
  definition("keyboard", { category: "place", identifies: 2 }),
];

const RESULTS: SignalResult[] = [
  {
    id: "voices",
    reading: { status: "ok", value: [], summary: { key: "voices", params: { count: 176 } } },
    hash: "h",
  },
  { id: "keyboard", reading: { status: "unsupported" }, hash: null },
];

/** Renders the explorer hook in `language`. */
function renderExplorer(language: Language = "en", results = RESULTS) {
  const { wrapper } = createTestProviders({ language });
  return renderHook(() => useSignalExplorer(DEFINITIONS, results), { wrapper });
}

const ids = (cards: { id: string }[]) => cards.map((card) => card.id);

describe("useSignalExplorer", () => {
  it("shows every signal, most identifying first, with its reading in words", () => {
    const { result } = renderExplorer();

    expect(ids(result.current.cards)).toEqual(["voices", "timezone", "screen", "keyboard"]);
    expect(result.current.cards[0]).toMatchObject({
      name: "Speech voices",
      sourceLabel: "Script",
      categoryLabel: "Browser",
      status: "ok",
      valueText: "176 voices installed",
    });
    expect(result.current.total).toBe(4);
  });

  it("says which signals are still being read or unavailable", () => {
    const { result } = renderExplorer();
    const byId = Object.fromEntries(result.current.cards.map((card) => [card.id, card]));

    expect(byId.screen).toMatchObject({ status: "reading", valueText: "reading…" });
    expect(byId.keyboard).toMatchObject({
      status: "unsupported",
      valueText: "not available in this browser",
    });
  });

  it("gives each card its explanation and ways to block it", () => {
    const card = renderExplorer().result.current.cards[0];

    expect(card?.where).toMatch(/text-to-speech voices/);
    expect(card?.reliability).toMatch(/Surprisingly identifying/);
    expect(card?.block).toEqual(expect.arrayContaining(["Tor Browser offers no voices."]));
  });

  it("is translated", () => {
    const card = renderExplorer("de").result.current.cards[0];

    expect(card).toMatchObject({
      name: "Sprachausgabe-Stimmen",
      valueText: "176 Stimmen installiert",
    });
  });

  it("searches names, values and keywords in any language", () => {
    const { result } = renderExplorer();

    act(() => result.current.setQuery("zeit"));
    expect(ids(result.current.cards)).toEqual(["timezone"]);

    act(() => result.current.setQuery("176"));
    expect(ids(result.current.cards)).toEqual(["voices"]);
    expect(result.current.filtered).toBe(true);
  });

  it("filters by category and counts matches per category", () => {
    const { result } = renderExplorer();

    act(() => result.current.setCategory("place"));

    expect(ids(result.current.cards)).toEqual(["timezone", "keyboard"]);
    expect(result.current.categoryCounts).toMatchObject({
      all: 4,
      device: 1,
      browser: 1,
      place: 2,
    });
  });

  it("filters by source", () => {
    const { result } = renderExplorer();

    act(() => result.current.setSource("server"));

    expect(result.current.cards).toEqual([]);
  });

  it("sorts by stability or name", () => {
    const { result } = renderExplorer();

    act(() => result.current.setSort("stable"));
    expect(ids(result.current.cards)).toEqual(["timezone", "voices", "screen", "keyboard"]);

    act(() => result.current.setSort("name"));
    expect(ids(result.current.cards)).toEqual(["keyboard", "screen", "voices", "timezone"]);
  });

  it("resets search and filters but keeps the order", () => {
    const { result } = renderExplorer();
    act(() => {
      result.current.setQuery("x");
      result.current.setCategory("place");
      result.current.setSource("css");
      result.current.setSort("name");
    });

    act(() => result.current.reset());

    expect(result.current.filters).toEqual({
      query: "",
      category: "all",
      source: "all",
      sort: "name",
    });
    expect(result.current.filtered).toBe(false);
  });

  it("opens one card at a time and closes it again", () => {
    const { result } = renderExplorer();

    act(() => result.current.toggle("screen"));
    expect(result.current.cards.filter((card) => card.open).map((card) => card.id)).toEqual([
      "screen",
    ]);

    act(() => result.current.toggle("voices"));
    expect(result.current.cards.filter((card) => card.open).map((card) => card.id)).toEqual([
      "voices",
    ]);

    act(() => result.current.toggle("voices"));
    expect(result.current.cards.some((card) => card.open)).toBe(false);
  });

  describe("technical view", () => {
    const fontsDefinitions = [
      definition("fonts", { partOfId: true }),
      definition("canvas", { partOfId: true }),
      definition("version", { partOfId: false }),
      definition("battery", { partOfId: false }),
    ];
    const fontsResults: SignalResult[] = [
      {
        id: "fonts",
        reading: {
          status: "ok",
          value: ["Arial", "Calibri", "<img src=x onerror=alert(1)>"],
          summary: { key: "fonts", params: { found: 3, tested: 120 } },
        },
        hash: "ab12",
      },
      {
        id: "canvas",
        reading: {
          status: "ok",
          value: { text: "t", geometry: "g" },
          summary: { key: "canvasRandomised" },
          randomised: true,
        },
        hash: "cd34",
      },
      {
        id: "version",
        reading: {
          status: "ok",
          value: "Mozilla/5.0",
          summary: { key: "voices", params: { count: 1 } },
        },
        hash: "ef56",
      },
      { id: "battery", reading: { status: "blocked" }, hash: null },
    ];

    function renderTechnical(language: Language = "en") {
      const { wrapper } = createTestProviders({ language });
      return renderHook(() => useSignalExplorer(fontsDefinitions, fontsResults), { wrapper });
    }

    const cardOf = (cards: readonly SignalCardModel[], id: string): SignalCardModel => {
      const card = cards.find((item) => item.id === id);
      if (!card) throw new Error(`no card ${id}`);
      return card;
    };

    it("gives every card how it is read, what the value contains and at least one specification", () => {
      const { result } = renderTechnical();

      for (const card of result.current.cards) {
        expect(card.technicalHow).not.toBe("");
        expect(card.technicalValue).not.toBe("");
        expect(card.references.length).toBeGreaterThanOrEqual(1);
      }
      expect(cardOf(result.current.cards, "fonts").technicalHow).toMatch(/measureText/);
    });

    it("translates the technical texts", () => {
      const { result } = renderTechnical("de");

      expect(cardOf(result.current.cards, "fonts").technicalValue).toBe(
        "Die sortierte Liste der gefundenen Schriften.",
      );
    });

    it("prepares the complete raw value, its hash and that it counts towards the ID", () => {
      const { result } = renderTechnical();

      expect(cardOf(result.current.cards, "fonts")).toMatchObject({
        rawValue: {
          kind: "list",
          items: ["Arial", "Calibri", "<img src=x onerror=alert(1)>"],
        },
        hash: "ab12",
        partOfId: true,
        randomised: false,
      });
    });

    it("keeps a randomised reading out of the ID", () => {
      const { result } = renderTechnical();

      expect(cardOf(result.current.cards, "canvas")).toMatchObject({
        rawValue: { kind: "entries" },
        partOfId: false,
        randomised: true,
      });
    });

    it("says a signal that is never part of the ID is not, even when read", () => {
      const { result } = renderTechnical();

      expect(cardOf(result.current.cards, "version")).toMatchObject({
        rawValue: { kind: "text", text: "Mozilla/5.0" },
        partOfId: false,
      });
    });

    it("has no raw value or hash for a reading that is not ok", () => {
      const { result } = renderTechnical();

      expect(cardOf(result.current.cards, "battery")).toMatchObject({
        status: "blocked",
        rawValue: null,
        hash: null,
      });
    });

    it("opens and closes the 'All data received' panel of the open card only", () => {
      const { result } = renderTechnical();

      act(() => result.current.toggle("fonts"));
      expect(cardOf(result.current.cards, "fonts").showAllData).toBe(false);

      act(() => result.current.toggleAllData("fonts"));
      expect(cardOf(result.current.cards, "fonts").showAllData).toBe(true);
      expect(result.current.cards.filter((card) => card.showAllData)).toHaveLength(1);

      act(() => result.current.toggleAllData("fonts"));
      expect(cardOf(result.current.cards, "fonts").showAllData).toBe(false);
    });

    it("closes the 'All data received' panel when the card is closed or another opens", () => {
      const { result } = renderTechnical();

      act(() => result.current.toggle("fonts"));
      act(() => result.current.toggleAllData("fonts"));
      act(() => result.current.toggle("fonts"));
      act(() => result.current.toggle("fonts"));
      expect(cardOf(result.current.cards, "fonts").showAllData).toBe(false);

      act(() => result.current.toggleAllData("fonts"));
      act(() => result.current.toggle("canvas"));
      expect(result.current.cards.some((card) => card.showAllData)).toBe(false);
    });
  });
});
