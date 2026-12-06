import { useTranslation } from "react-i18next";
import { SECTION_IDS } from "@/shared/constants/sections.constants";
import { useUnderTheHood } from "@/technical/hooks/use-under-the-hood.hook";
import "@/technical/components/under-the-hood/under-the-hood.component.css";

/**
 * "Under the hood": how the page works technically (reading pipeline, hashing and ID, entropy, edge
 * worker, reverse DNS, CSS-only probe, consistency checks, security model), for developers and the
 * curious. Each topic links its source files on GitHub at the running build's commit; links open in a
 * new tab without opener or referrer. The target of the header's "Under the hood" link.
 */
export function UnderTheHood() {
  const { t } = useTranslation();
  const { items } = useUnderTheHood();
  const titleId = `${SECTION_IDS.technical}-title`;

  return (
    <section id={SECTION_IDS.technical} className="fpm-under-the-hood" aria-labelledby={titleId}>
      <div className="fpm-under-the-hood__intro">
        <h2 id={titleId} className="fpm-under-the-hood__title">
          {t("technical.underTheHood.title")}
        </h2>
        <p className="fpm-under-the-hood__lead">{t("technical.underTheHood.lead")}</p>
      </div>
      <div className="fpm-under-the-hood__grid">
        {items.map((item) => (
          <article key={item.id} className="fpm-under-the-hood__item">
            <h3 className="fpm-under-the-hood__item-title">{item.title}</h3>
            <p className="fpm-under-the-hood__item-text">{item.text}</p>
            <p className="fpm-under-the-hood__sources-label">
              {t("technical.underTheHood.sources")}
            </p>
            <ul className="fpm-under-the-hood__sources">
              {item.sources.map((source) => (
                <li key={source.path}>
                  <a
                    className="fpm-under-the-hood__source"
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {source.path}
                  </a>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
