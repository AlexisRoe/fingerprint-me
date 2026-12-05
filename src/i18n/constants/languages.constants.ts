import type { Language, LanguageDetails } from "@/i18n/types/language.types";

/** Every language the interface is translated into, in the order the switcher shows them. */
export const SUPPORTED_LANGUAGES = ["en", "de", "es"] as const;

/** Language used when neither a saved choice nor the browser's languages match a supported one. */
export const DEFAULT_LANGUAGE: Language = "en";

/** Label, native name and flag of each supported language, for the language switcher. */
export const LANGUAGE_DETAILS: Readonly<Record<Language, LanguageDetails>> = {
  en: { shortLabel: "EN", nativeName: "English", flag: "gb" },
  de: { shortLabel: "DE", nativeName: "Deutsch", flag: "de" },
  es: { shortLabel: "ES", nativeName: "Español", flag: "es" },
};
