import { useTranslation } from "react-i18next";
import { MEANING_ITEMS } from "@/home/constants/home-content.constants";
import { SECTION_IDS } from "@/shared/constants/sections.constants";
import "@/home/components/meaning/meaning.component.css";

/**
 * "What fingerprinting means for you": four cards on why a fingerprint differs from a cookie (it
 * survives clearing, links sites, happens silently, but also protects accounts).
 */
export function Meaning() {
  const { t } = useTranslation();
  const titleId = `${SECTION_IDS.meaning}-title`;

  return (
    <section id={SECTION_IDS.meaning} className="fpm-meaning" aria-labelledby={titleId}>
      <div className="fpm-meaning__inner">
        <div className="fpm-meaning__intro">
          <h2 id={titleId} className="fpm-meaning__title">
            {t("meaning.title")}
          </h2>
          <p className="fpm-meaning__lead">{t("meaning.lead")}</p>
        </div>
        <div className="fpm-meaning__grid">
          {MEANING_ITEMS.map((item) => (
            <article key={item} className="fpm-meaning__card">
              <h3 className="fpm-meaning__card-title">{t(`meaning.items.${item}.title`)}</h3>
              <p className="fpm-meaning__card-text">{t(`meaning.items.${item}.text`)}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
