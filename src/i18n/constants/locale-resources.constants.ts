import de from "@/i18n/locales/de.json";
import en from "@/i18n/locales/en.json";
import es from "@/i18n/locales/es.json";
import type { Language } from "@/i18n/types/language.types";
import type { TranslationResource } from "@/i18n/types/translation.types";

/**
 * All interface texts, bundled into the app (no translation files are fetched at runtime, so the
 * strict `connect-src 'self'` CSP needs no exception). English is the reference: the other languages
 * must have exactly its keys and placeholders, which `locale-resources.constants.test.ts` enforces.
 */
export const LOCALE_RESOURCES: Readonly<Record<Language, { translation: TranslationResource }>> = {
  en: { translation: en },
  de: { translation: de },
  es: { translation: es },
};
