import { describe, expect, it } from "vitest";
import en from "@/i18n/locales/en.json";
import { UNDER_THE_HOOD_TOPICS } from "@/technical/constants/under-the-hood.constants";

describe("UNDER_THE_HOOD_TOPICS", () => {
  it("starts with the reading pipeline and ends with the security model", () => {
    expect(UNDER_THE_HOOD_TOPICS[0]).toBe("pipeline");
    expect(UNDER_THE_HOOD_TOPICS.at(-1)).toBe("security");
  });

  it("covers every topic that has texts, each once", () => {
    expect(new Set(UNDER_THE_HOOD_TOPICS).size).toBe(UNDER_THE_HOOD_TOPICS.length);
    expect([...UNDER_THE_HOOD_TOPICS].sort()).toEqual(
      Object.keys(en.technical.underTheHood.items).sort(),
    );
  });
});
