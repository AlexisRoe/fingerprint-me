import type { SUPPORTED_LANGUAGES } from "@/i18n/constants/languages.constants";

/** A language the interface is translated into, as a lowercase ISO 639-1 code, e.g. `"de"`. */
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

/** The country flag shown next to a language in the language menu. */
export type FlagCode = "gb" | "de" | "es";

/** How a language is presented in the language switcher. */
export interface LanguageDetails {
  /** The language's name in that language, e.g. `"Deutsch"`; never translated. */
  nativeName: string;
  /** Flag shown next to the language in the menu. */
  flag: FlagCode;
}
