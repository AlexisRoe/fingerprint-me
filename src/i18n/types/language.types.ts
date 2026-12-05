import type { SUPPORTED_LANGUAGES } from "@/i18n/constants/languages.constants";

/** A language the interface is translated into, as a lowercase ISO 639-1 code, e.g. `"de"`. */
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

/** The country flag shown for a language in the compact (phone) language menu. */
export type FlagCode = "gb" | "de" | "es";

/** How a language is presented in the language switcher. */
export interface LanguageDetails {
  /** Short label on the desktop switcher, e.g. `"DE"`. */
  shortLabel: string;
  /** The language's name in that language, e.g. `"Deutsch"`; never translated. */
  nativeName: string;
  /** Flag shown for the language on phones. */
  flag: FlagCode;
}
