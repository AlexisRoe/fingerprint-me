import { describe, expect, it } from "vitest";
import { SUPPORTED_LANGUAGES } from "@/i18n/constants/languages.constants";
import { LOCALE_RESOURCES } from "@/i18n/constants/locale-resources.constants";

/** Every leaf of a nested text object as `[dotted.key, text]`. */
function leaves(node: unknown, prefix = ""): Array<[string, unknown]> {
  if (typeof node !== "object" || node === null) return [[prefix, node]];
  return Object.entries(node).flatMap(([key, value]) =>
    leaves(value, prefix ? `${prefix}.${key}` : key),
  );
}

/** The `{{placeholder}}` names a text uses, sorted. */
function placeholders(text: unknown): string[] {
  return [...String(text).matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((match) => match[1] ?? "").sort();
}

const english = new Map(leaves(LOCALE_RESOURCES.en.translation));
const translations = SUPPORTED_LANGUAGES.filter((language) => language !== "en");

describe("locale resources", () => {
  it("provides texts for every supported language", () => {
    expect(Object.keys(LOCALE_RESOURCES).sort()).toEqual([...SUPPORTED_LANGUAGES].sort());
  });

  it.each(SUPPORTED_LANGUAGES)("has only non-empty strings in %s", (language) => {
    for (const [key, text] of leaves(LOCALE_RESOURCES[language].translation)) {
      expect(typeof text, key).toBe("string");
      expect(String(text).trim(), key).not.toBe("");
    }
  });

  it.each(translations)("has exactly the English keys in %s", (language) => {
    const keys = leaves(LOCALE_RESOURCES[language].translation).map(([key]) => key);

    expect(keys.sort()).toEqual([...english.keys()].sort());
  });

  it.each(translations)("uses the same placeholders as English in %s", (language) => {
    for (const [key, text] of leaves(LOCALE_RESOURCES[language].translation)) {
      expect(placeholders(text), key).toEqual(placeholders(english.get(key)));
    }
  });

  it.each(SUPPORTED_LANGUAGES)("contains no markup in %s", (language) => {
    for (const [key, text] of leaves(LOCALE_RESOURCES[language].translation)) {
      expect(String(text), key).not.toMatch(/<[a-z/!]/i);
    }
  });
});
