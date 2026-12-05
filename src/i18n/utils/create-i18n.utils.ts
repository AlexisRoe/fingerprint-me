import { createInstance, type i18n } from "i18next";
import { initReactI18next } from "react-i18next";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "@/i18n/constants/languages.constants";
import { LOCALE_RESOURCES } from "@/i18n/constants/locale-resources.constants";
import type { Language } from "@/i18n/types/language.types";

/**
 * Creates the app's i18next instance, ready to use synchronously: the bundled texts are loaded and
 * `language` is active when the function returns, so the first render is already translated. Missing
 * keys fall back to English. React escapes every rendered text, so i18next's own HTML escaping is off
 * (it would double-escape).
 *
 * Each call returns an independent instance; `main.tsx` creates one per page load, tests their own.
 *
 * @see https://www.i18next.com/overview/configuration-options
 * @example
 * const i18n = createI18n("de");
 * i18n.t("nav.signals"); // "Signale"
 */
export function createI18n(language: Language): i18n {
  const instance = createInstance();

  void instance.use(initReactI18next).init({
    resources: LOCALE_RESOURCES,
    lng: language,
    fallbackLng: DEFAULT_LANGUAGE,
    supportedLngs: [...SUPPORTED_LANGUAGES],
    initAsync: false,
    interpolation: { escapeValue: false },
    returnNull: false,
  });
  return instance;
}
