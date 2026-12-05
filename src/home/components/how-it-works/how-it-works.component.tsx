import { useTranslation } from "react-i18next";
import { HOW_IT_WORKS_ITEMS } from "@/home/constants/home-content.constants";
import { SECTION_IDS } from "@/shared/constants/sections.constants";
import "@/home/components/how-it-works/how-it-works.component.css";

/**
 * "How this page works": three short explanations of the page's honesty promises (built like a real
 * tracker, nothing stored, what the small server part does).
 */
export function HowItWorks() {
  const { t } = useTranslation();
  const titleId = `${SECTION_IDS.how}-title`;

  return (
    <section id={SECTION_IDS.how} className="fpm-how-it-works" aria-labelledby={titleId}>
      <div className="fpm-how-it-works__inner">
        <h2 id={titleId} className="fpm-how-it-works__title">
          {t("how.title")}
        </h2>
        <div className="fpm-how-it-works__grid">
          {HOW_IT_WORKS_ITEMS.map((item) => (
            <article key={item} className="fpm-how-it-works__item">
              <h3 className="fpm-how-it-works__item-title">{t(`how.items.${item}.title`)}</h3>
              <p className="fpm-how-it-works__item-text">{t(`how.items.${item}.text`)}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
