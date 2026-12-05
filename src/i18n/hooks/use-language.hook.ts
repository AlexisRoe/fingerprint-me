import { useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_DETAILS,
  SUPPORTED_LANGUAGES,
} from "@/i18n/constants/languages.constants";
import { isLanguage } from "@/i18n/services/language-detection.service";
import type { Language, LanguageDetails } from "@/i18n/types/language.types";
import { useSettings } from "@/settings/hooks/use-settings.hook";

/** One entry of the language switcher. */
export interface LanguageOption extends LanguageDetails {
  /** The language code the option switches to. */
  code: Language;
}

/** What {@link useLanguage} returns. */
export interface UseLanguageReturn {
  /** The language the interface is shown in right now. */
  language: Language;
  /** Every supported language, in switcher order. */
  options: readonly LanguageOption[];
  /** Shows the interface in another language at once and remembers the choice on this device. */
  setLanguage: (language: Language) => void;
}

/** The switcher entries; static, so every caller gets the same array. */
const OPTIONS: readonly LanguageOption[] = SUPPORTED_LANGUAGES.map((code) => ({
  code,
  ...LANGUAGE_DETAILS[code],
}));

/**
 * The interface language and the way to change it, for any component under the app's i18n and
 * settings providers. While mounted it keeps `<html lang>` in sync with the shown language, so screen
 * readers pronounce the texts correctly.
 *
 * @example
 * const { language, options, setLanguage } = useLanguage();
 * setLanguage("de");
 */
export function useLanguage(): UseLanguageReturn {
  const { i18n } = useTranslation();
  const { setSetting } = useSettings();
  const language = isLanguage(i18n.language) ? i18n.language : DEFAULT_LANGUAGE;

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback(
    (next: Language) => {
      setSetting("language", next);
      void i18n.changeLanguage(next);
    },
    [i18n, setSetting],
  );

  return { language, options: OPTIONS, setLanguage };
}
