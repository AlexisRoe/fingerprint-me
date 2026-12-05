import { useTranslation } from "react-i18next";
import { SECTION_IDS } from "@/shared/constants/sections.constants";
import "@/home/components/hero/hero.component.css";

/**
 * The opening section: what the page shows (the page's only `h1`) and a link to the ways to avoid
 * fingerprinting. Its `id` is the target of "Your fingerprint" in the navigation.
 */
export function Hero() {
  const { t } = useTranslation();

  return (
    <section
      id={SECTION_IDS.fingerprint}
      className="fpm-hero"
      aria-labelledby={`${SECTION_IDS.fingerprint}-title`}
    >
      <div className="fpm-hero__intro">
        <h1 id={`${SECTION_IDS.fingerprint}-title`} className="fpm-hero__title">
          {t("hero.title")}
        </h1>
        <p className="fpm-hero__lead">{t("hero.lead")}</p>
        <div className="fpm-hero__actions">
          <a className="fpm-hero__action" href={`#${SECTION_IDS.protect}`}>
            {t("hero.ctaAvoid")}
          </a>
        </div>
      </div>
    </section>
  );
}
