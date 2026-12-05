import { describe, expect, it } from "vitest";
import {
  isLanguage,
  languageFromTag,
  resolveLanguage,
} from "@/i18n/services/language-detection.service";

describe("isLanguage", () => {
  it.each(["en", "de", "es"])("accepts the supported language %s", (value) => {
    expect(isLanguage(value)).toBe(true);
  });

  it.each([
    ["an unsupported language", "fr"],
    ["an uppercase code", "DE"],
    ["a region tag", "de-DE"],
    ["an empty string", ""],
    ["a number", 1],
    ["null", null],
    ["an object", { language: "de" }],
    ["a script payload", "<script>alert(1)</script>"],
  ])("rejects %s", (_, value) => {
    expect(isLanguage(value)).toBe(false);
  });
});

describe("languageFromTag", () => {
  it.each([
    ["de-AT", "de"],
    ["de", "de"],
    ["es-419", "es"],
    ["EN-us", "en"],
    ["en_GB", "en"],
    [" de-CH", "de"],
  ])("maps %s to %s", (tag, expected) => {
    expect(languageFromTag(tag)).toBe(expected);
  });

  it.each([
    ["an unsupported language", "fr-FR"],
    ["an empty tag", ""],
    ["garbage", "%%%"],
    ["an oversized tag", `de-${"x".repeat(100)}`],
    ["a tag that only starts like a supported code", "den"],
  ])("returns null for %s", (_, tag) => {
    expect(languageFromTag(tag)).toBeNull();
  });
});

describe("resolveLanguage", () => {
  it("prefers the language the visitor picked", () => {
    expect(resolveLanguage("es", ["de-DE", "en"])).toBe("es");
  });

  it("uses the first supported browser language when nothing was picked", () => {
    expect(resolveLanguage(null, ["fr-FR", "de-AT", "es"])).toBe("de");
  });

  it.each([
    ["no browser languages", []],
    ["only unsupported languages", ["fr", "it-IT"]],
    ["malformed entries", ["", "%%%", 42 as unknown as string]],
  ])("falls back to English for %s", (_, languages) => {
    expect(resolveLanguage(null, languages)).toBe("en");
  });
});
