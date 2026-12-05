import { useTranslation } from "react-i18next";
import { IdCard } from "@/fingerprint/components/id-card/id-card.component";
import { useFingerprint } from "@/fingerprint/hooks/use-fingerprint.hook";
import { SECTION_IDS } from "@/shared/constants/sections.constants";
import "@/home/components/hero/hero.component.css";

/**
 * The opening section: what the page shows (the page's only `h1`), links to the signal explorer and
 * to the ways to avoid fingerprinting, and the visitor's ID card. Its `id` is the target of "Your
 * fingerprint" in the navigation.
 */
export function Hero() {
  const { t } = useTranslation();
  const { total } = useFingerprint();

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
          <a
            className="fpm-hero__action fpm-hero__action--primary"
            href={`#${SECTION_IDS.signals}`}
          >
            {t("hero.inspect", { count: total })}
          </a>
          <a className="fpm-hero__action" href={`#${SECTION_IDS.protect}`}>
            {t("hero.ctaAvoid")}
          </a>
        </div>
      </div>
      <IdCard />
    </section>
  );
}
