import type { i18n } from "i18next";
import { createI18n as createLibraryI18n } from "minerva-ui-lib/i18n";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "@/i18n/constants/languages.constants";
import { LOCALE_RESOURCES } from "@/i18n/constants/locale-resources.constants";
import type { Language } from "@/i18n/types/language.types";

/**
 * Creates the app's i18next instance, ready to use synchronously: the bundled texts are loaded and
 * `language` is active when the function returns, so the first render is already translated. It holds
 * the app's texts (namespace `app`, the default) and the design library's own words (namespace `ui`),
 * so both always speak the same language. Missing keys fall back to English. Texts are not
 * HTML-escaped, because React escapes everything it renders.
 *
 * Each call returns an independent instance; `main.tsx` creates one per page load, tests their own.
 *
 * @see https://github.com/AlexisRoe/minerva-ui-lib/blob/v0.9.0/packages/ui/docs/guides/i18n.md
 * @example
 * const i18n = createI18n("de");
 * i18n.t("nav.signals"); // "Signale"
 */
export function createI18n(language: Language): i18n {
  return createLibraryI18n({
    languages: SUPPORTED_LANGUAGES,
    fallback: DEFAULT_LANGUAGE,
    language,
    resources: LOCALE_RESOURCES,
  });
}
