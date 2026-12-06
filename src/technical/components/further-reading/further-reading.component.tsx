import { useTranslation } from "react-i18next";
import { SECTION_IDS } from "@/shared/constants/sections.constants";
import { useFurtherReading } from "@/technical/hooks/use-further-reading.hook";
import "@/technical/components/further-reading/further-reading.component.css";

/**
 * "Further reading", the page's last section: studies, standards and guides on fingerprinting, each
 * with its publisher, a one-sentence description and the day the link was added. Links open in a new
 * tab without opener or referrer.
 */
export function FurtherReading() {
  const { t } = useTranslation();
  const { items } = useFurtherReading();
  const titleId = `${SECTION_IDS.furtherReading}-title`;

  return (
    <section
      id={SECTION_IDS.furtherReading}
      className="fpm-further-reading"
      aria-labelledby={titleId}
    >
      <div className="fpm-further-reading__intro">
        <h2 id={titleId} className="fpm-further-reading__title">
          {t("technical.furtherReading.title")}
        </h2>
        <p className="fpm-further-reading__lead">{t("technical.furtherReading.lead")}</p>
      </div>
      <ul className="fpm-further-reading__list">
        {items.map((item) => (
          <li key={item.id} className="fpm-further-reading__item">
            <a
              className="fpm-further-reading__link"
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {item.title}
            </a>
            <p className="fpm-further-reading__publisher">{item.publisher}</p>
            <p className="fpm-further-reading__description">{item.description}</p>
            <p className="fpm-further-reading__added">
              <time dateTime={item.addedOnIso}>
                {t("technical.furtherReading.addedOn", { date: item.addedOn })}
              </time>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
