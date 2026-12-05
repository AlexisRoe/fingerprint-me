import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/i18n/components/language-switcher/language-switcher.component";
import { NAVIGATION_ITEMS } from "@/layout/constants/navigation.constants";
import { MAIN_CONTENT_ID, SECTION_IDS } from "@/shared/constants/sections.constants";
import "@/layout/components/site-header/site-header.component.css";

/**
 * The page header: a "skip to content" link for keyboard users, the app logo and name (a link to the
 * top), the section navigation and the language switcher. On phones the section links are hidden
 * and the language switcher shrinks to a flag; the header stays one line.
 */
export function SiteHeader() {
  const { t } = useTranslation();

  return (
    <header className="fpm-site-header">
      <a className="fpm-site-header__skip" href={`#${MAIN_CONTENT_ID}`}>
        {t("app.skipToContent")}
      </a>
      <a className="fpm-site-header__brand" href={`#${SECTION_IDS.fingerprint}`}>
        <svg
          className="fpm-site-header__logo"
          viewBox="0 0 26 26"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M5 9c2-4 5-6 8-6s6 2 8 6" />
          <path d="M7 20c-1-3-1-6 1-9s7-3 9 0 2 6 1 10" />
          <path d="M11 22c-1-3-1-6 0-8s4-2 5 0 0 5-1 8" />
        </svg>
        {t("app.name")}
      </a>
      <nav className="fpm-site-header__nav" aria-label={t("nav.label")}>
        {NAVIGATION_ITEMS.map((item) => (
          <a key={item.sectionId} className="fpm-site-header__link" href={`#${item.sectionId}`}>
            {t(item.labelKey)}
          </a>
        ))}
      </nav>
      <LanguageSwitcher />
    </header>
  );
}
