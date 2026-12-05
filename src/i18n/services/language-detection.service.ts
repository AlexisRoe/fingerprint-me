import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "@/i18n/constants/languages.constants";
import type { Language } from "@/i18n/types/language.types";

/** Longest language tag considered; real BCP 47 tags are far shorter, anything longer is junk. */
const MAX_TAG_LENGTH = 35;

/**
 * Whether a value is one of the supported language codes. Use it to validate a language from an
 * untrusted source (storage, URL, user input) before applying it.
 *
 * @example
 * isLanguage("de"); // true
 * isLanguage("fr"); // false
 */
export function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && (SUPPORTED_LANGUAGES as readonly string[]).includes(value);
}

/**
 * Maps one browser language tag (BCP 47, e.g. `"de-AT"`, `"es-419"`) to a supported language by its
 * primary subtag, case-insensitively. Returns `null` for unsupported, empty or malformed tags.
 *
 * @example
 * languageFromTag("de-AT"); // "de"
 * languageFromTag("fr-FR"); // null
 */
export function languageFromTag(tag: string): Language | null {
  if (tag.length === 0 || tag.length > MAX_TAG_LENGTH) return null;
  const primary = tag.trim().split(/[-_]/)[0]?.toLowerCase();

  return isLanguage(primary) ? primary : null;
}

/**
 * Chooses the interface language for a visit: the visitor's saved choice wins; otherwise the first of
 * the browser's preferred languages that is supported; otherwise {@link DEFAULT_LANGUAGE} (English).
 *
 * @param saved The language the visitor picked earlier, or `null` when they never picked one.
 * @param browserLanguages The browser's preferences in order, usually `navigator.languages`.
 * @example
 * resolveLanguage(null, ["fr-FR", "de-DE"]); // "de"
 * resolveLanguage("es", ["de-DE"]); // "es"
 */
export function resolveLanguage(
  saved: Language | null,
  browserLanguages: readonly string[],
): Language {
  if (saved) return saved;

  for (const tag of browserLanguages) {
    const language = typeof tag === "string" ? languageFromTag(tag) : null;
    if (language) return language;
  }
  return DEFAULT_LANGUAGE;
}
