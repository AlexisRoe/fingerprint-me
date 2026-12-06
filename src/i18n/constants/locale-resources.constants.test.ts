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

/** Suffix i18next adds to a key per plural form, e.g. `voices_one`. */
const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;

/** A key without its plural suffix: the key the code asks for. */
function baseKey(key: string): string {
  return key.replace(PLURAL_SUFFIX, "");
}

/** The plural forms of each pluralised key in a language, e.g. `values.voices` → `one,other`. */
function pluralForms(language: (typeof SUPPORTED_LANGUAGES)[number]): Map<string, string> {
  const forms = new Map<string, string[]>();
  for (const [key] of leaves(LOCALE_RESOURCES[language].translation)) {
    const form = PLURAL_SUFFIX.exec(key)?.[1];
    if (form) forms.set(baseKey(key), [...(forms.get(baseKey(key)) ?? []), form]);
  }
  return new Map([...forms].map(([key, list]) => [key, list.sort().join(",")]));
}

/** The English text a translated key corresponds to (`_many` has none; it matches `_other`). */
function englishFor(key: string): unknown {
  return english.get(key) ?? english.get(key.replace(PLURAL_SUFFIX, "_other"));
}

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

  it.each(translations)(
    "has exactly the English keys in %s, apart from plural forms",
    (language) => {
      const keys = new Set(
        leaves(LOCALE_RESOURCES[language].translation).map(([key]) => baseKey(key)),
      );

      expect([...keys].sort()).toEqual([...new Set([...english.keys()].map(baseKey))].sort());
    },
  );

  it.each(SUPPORTED_LANGUAGES)(
    "has exactly the plural forms %s needs for every count text",
    (language) => {
      const needed = new Intl.PluralRules(language).resolvedOptions().pluralCategories;
      const forms = pluralForms(language);

      expect(forms.size).toBeGreaterThan(0);
      for (const [key, list] of forms) {
        expect(list, key).toBe([...needed].sort().join(","));
      }
      expect([...forms.keys()].sort()).toEqual([...pluralForms("en").keys()].sort());
    },
  );

  it.each(translations)("uses the same placeholders as English in %s", (language) => {
    for (const [key, text] of leaves(LOCALE_RESOURCES[language].translation)) {
      expect(placeholders(text), key).toEqual(placeholders(englishFor(key)));
    }
  });

  it.each(SUPPORTED_LANGUAGES)(
    "uses {{count}} in every plural form in %s, except a spelled-out one",
    (language) => {
      for (const [key, text] of leaves(LOCALE_RESOURCES[language].translation)) {
        if (!PLURAL_SUFFIX.test(key) || key.endsWith("_one")) continue;
        expect(String(text), key).toContain("{{count}}");
      }
    },
  );

  it.each(SUPPORTED_LANGUAGES)("contains no markup in %s", (language) => {
    for (const [key, text] of leaves(LOCALE_RESOURCES[language].translation)) {
      expect(String(text), key).not.toMatch(/<[a-z/!]/i);
    }
  });
});
