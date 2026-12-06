import { useTranslation } from "react-i18next";
import { OUTCOME_SYMBOLS, PENDING_SYMBOL } from "@/checks/constants/checks.constants";
import { useChecks } from "@/checks/hooks/use-checks.hook";
import { SECTION_IDS } from "@/shared/constants/sections.constants";
import "@/checks/components/check-list/check-list.component.css";

/**
 * "Does your browser tell a consistent story?": every consistency check with its outcome (written
 * out, with a decorative symbol), what it found and why it matters, plus how many came out
 * consistent. While the browser is read, each check already shows its title as "Waiting", so the page
 * keeps its height; screen readers hear the summary once it is there.
 */
export function CheckList() {
  const { t } = useTranslation();
  const { ready, checks, consistent, pending } = useChecks();
  const titleId = `${SECTION_IDS.checks}-title`;

  return (
    <section
      id={SECTION_IDS.checks}
      className="fpm-check-list"
      aria-labelledby={titleId}
      aria-busy={!ready}
    >
      <div className="fpm-check-list__intro">
        <h2 id={titleId} className="fpm-check-list__title">
          {t("checks.title")}
        </h2>
        <p className="fpm-check-list__lead">{t("checks.lead")}</p>
        <p className="fpm-check-list__summary" aria-live="polite">
          {ready ? t("checks.summary", { consistent, total: checks.length }) : t("checks.reading")}
        </p>
      </div>
      {!ready && (
        <ul className="fpm-check-list__items">
          {pending.map((id) => (
            <li key={id} className="fpm-check-list__item fpm-check-list__item--pending">
              <span className="fpm-check-list__symbol" aria-hidden="true">
                {PENDING_SYMBOL}
              </span>
              <div className="fpm-check-list__body">
                <div className="fpm-check-list__head">
                  <h3 className="fpm-check-list__name">{t(`checks.items.${id}.title`)}</h3>
                  <p className="fpm-check-list__badge">{t("checks.pending")}</p>
                </div>
                <p className="fpm-check-list__why">{t(`checks.items.${id}.why`)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {ready && (
        <ul className="fpm-check-list__items">
          {checks.map((check) => (
            <li
              key={check.id}
              className={`fpm-check-list__item fpm-check-list__item--${check.outcome}`}
            >
              <span className="fpm-check-list__symbol" aria-hidden="true">
                {OUTCOME_SYMBOLS[check.outcome]}
              </span>
              <div className="fpm-check-list__body">
                <div className="fpm-check-list__head">
                  <h3 className="fpm-check-list__name">{t(`checks.items.${check.id}.title`)}</h3>
                  <p className="fpm-check-list__badge">{t(`checks.outcomes.${check.outcome}`)}</p>
                </div>
                <p className="fpm-check-list__message">
                  {t(`checks.messages.${check.message}`, { ...check.params })}
                </p>
                <p className="fpm-check-list__why">{t(`checks.items.${check.id}.why`)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
