import { describe, expect, it } from "vitest";
import { createI18n } from "@/i18n/utils/create-i18n.utils";

describe("createI18n", () => {
  it.each([
    ["en", "Signals"],
    ["de", "Signale"],
    ["es", "Señales"],
  ] as const)("translates synchronously into %s", (language, expected) => {
    const i18n = createI18n(language);

    expect(i18n.language).toBe(language);
    expect(i18n.t("nav.signals")).toBe(expected);
  });

  it("interpolates values without HTML escaping, leaving escaping to React", () => {
    const i18n = createI18n("en");

    expect(i18n.t("language.current", { language: "<b>Español</b>" })).toBe(
      "Language: <b>Español</b>",
    );
  });

  it.each([
    ["en", "Clear search"],
    ["de", "Suche leeren"],
    ["es", "Borrar la búsqueda"],
  ] as const)("speaks the design library's own words in %s too", (language, expected) => {
    expect(createI18n(language).getResource(language, "ui", "searchField.clear")).toBe(expected);
  });

  it("returns independent instances", () => {
    const first = createI18n("en");
    const second = createI18n("en");

    void second.changeLanguage("de");

    expect(first.t("nav.signals")).toBe("Signals");
    expect(second.t("nav.signals")).toBe("Signale");
  });
});
