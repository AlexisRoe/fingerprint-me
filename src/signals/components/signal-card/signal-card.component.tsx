import { useTranslation } from "react-i18next";
import { cx } from "@/shared/utils/cx.utils";
import { StrengthDots } from "@/signals/components/strength-dots/strength-dots.component";
import type { RawValueView } from "@/signals/types/raw-value.types";
import type { SignalCardModel } from "@/signals/types/signal-explorer.types";
import "@/signals/components/signal-card/signal-card.component.css";

/** Props of {@link SignalCard}. */
export interface SignalCardProps {
  /** What the card shows. */
  card: SignalCardModel;
  /** Called when the visitor opens or closes the card. */
  onToggle: () => void;
  /** Called when the visitor opens or closes the "All data received" panel. */
  onToggleAllData: () => void;
}

/** Props of {@link RawData}. */
interface RawDataProps {
  /** The prepared raw value. */
  value: RawValueView;
}

/**
 * The complete raw value as a numbered list, key/value rows or one text, each with its size. Every
 * text is rendered as plain React text, so hostile values (font or voice names) cannot inject markup.
 */
function RawData({ value }: RawDataProps) {
  const { t } = useTranslation();

  if (value.kind === "list") {
    return (
      <>
        <p className="fpm-signal-card__raw-count">
          {t("signals.itemCount", { count: value.items.length })}
        </p>
        <ol className="fpm-signal-card__raw-list">
          {value.items.map((item, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static list, position is the identity
            <li key={index}>{item}</li>
          ))}
        </ol>
      </>
    );
  }
  if (value.kind === "entries") {
    return (
      <>
        <p className="fpm-signal-card__raw-count">
          {t("signals.fieldCount", { count: value.entries.length })}
        </p>
        <dl className="fpm-signal-card__raw-entries">
          {value.entries.map((entry) => (
            <div key={entry.key} className="fpm-signal-card__raw-entry">
              <dt className="fpm-signal-card__raw-key">{entry.key}</dt>
              <dd className="fpm-signal-card__raw-text">{entry.text}</dd>
            </div>
          ))}
        </dl>
      </>
    );
  }
  return <p className="fpm-signal-card__raw-text">{value.text}</p>;
}

/**
 * One signal: name, source badge, the reading and its two ratings on a button that opens the details
 * (where it comes from, how reliable it is, how to block it) and the technical details (how it is read,
 * what the value contains, links to the specifications). A second button reveals all data received:
 * the complete raw value, its SHA-256 and whether it counts towards the ID. An open card spans the
 * full row. Specification links open in a new tab without referrer or opener.
 */
export function SignalCard({ card, onToggle, onToggleAllData }: SignalCardProps) {
  const { t } = useTranslation();
  const detailsId = `fpm-signal-${card.id}-details`;
  const technicalTitleId = `fpm-signal-${card.id}-technical`;
  const allDataId = `fpm-signal-${card.id}-all-data`;

  return (
    <article className={cx("fpm-signal-card", ["fpm-signal-card--open", card.open])}>
      <h3 className="fpm-signal-card__heading">
        <button
          type="button"
          className="fpm-signal-card__toggle"
          aria-expanded={card.open}
          aria-controls={detailsId}
          onClick={onToggle}
        >
          <span className="fpm-signal-card__top">
            <span className="fpm-signal-card__name">{card.name}</span>
            <span className="fpm-signal-card__meta">
              <span className={`fpm-signal-card__badge fpm-signal-card__badge--${card.source}`}>
                {card.sourceLabel}
              </span>
              <span className="fpm-signal-card__chevron" aria-hidden="true">
                {card.open ? "−" : "+"}
              </span>
            </span>
          </span>
          <span
            className={cx("fpm-signal-card__value", [
              "fpm-signal-card__value--missing",
              card.status !== "ok",
            ])}
          >
            {card.valueText}
          </span>
          <span className="fpm-signal-card__ratings">
            <span className="fpm-signal-card__rating">
              <span aria-hidden="true">{t("signals.identifies")}</span>
              <StrengthDots
                value={card.identifies}
                tone="accent"
                label={t("signals.strength", {
                  label: t("signals.identifies"),
                  value: card.identifies,
                })}
              />
            </span>
            <span className="fpm-signal-card__rating">
              <span aria-hidden="true">{t("signals.stable")}</span>
              <StrengthDots
                value={card.stability}
                tone="ink"
                label={t("signals.strength", { label: t("signals.stable"), value: card.stability })}
              />
            </span>
          </span>
        </button>
      </h3>
      <div id={detailsId} className="fpm-signal-card__details" hidden={!card.open}>
        <section className="fpm-signal-card__detail">
          <h4 className="fpm-signal-card__detail-title">{t("signals.where")}</h4>
          <p className="fpm-signal-card__detail-text">{card.where}</p>
        </section>
        <section className="fpm-signal-card__detail">
          <h4 className="fpm-signal-card__detail-title">{t("signals.reliability")}</h4>
          <p className="fpm-signal-card__detail-text">{card.reliability}</p>
        </section>
        <section className="fpm-signal-card__detail">
          <h4 className="fpm-signal-card__detail-title">{t("signals.block")}</h4>
          <ul className="fpm-signal-card__list">
            {card.block.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </section>
        <section className="fpm-signal-card__technical" aria-labelledby={technicalTitleId}>
          <h4 id={technicalTitleId} className="fpm-signal-card__detail-title">
            {t("signals.technical")}
          </h4>
          <dl className="fpm-signal-card__facts">
            <div className="fpm-signal-card__fact">
              <dt className="fpm-signal-card__fact-label">{t("signals.technicalHow")}</dt>
              <dd className="fpm-signal-card__fact-text">{card.technicalHow}</dd>
            </div>
            <div className="fpm-signal-card__fact">
              <dt className="fpm-signal-card__fact-label">{t("signals.technicalValue")}</dt>
              <dd className="fpm-signal-card__fact-text">{card.technicalValue}</dd>
            </div>
            <div className="fpm-signal-card__fact">
              <dt className="fpm-signal-card__fact-label">{t("signals.specs")}</dt>
              <dd className="fpm-signal-card__fact-text">
                <ul className="fpm-signal-card__specs">
                  {card.references.map((reference) => (
                    <li key={reference.url}>
                      <a
                        className="fpm-signal-card__spec-link"
                        href={reference.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {reference.title}
                      </a>{" "}
                      <span className="fpm-signal-card__spec-publisher">
                        ({reference.publisher})
                      </span>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
          <button
            type="button"
            className="fpm-signal-card__all-data-toggle"
            aria-expanded={card.showAllData}
            aria-controls={allDataId}
            onClick={onToggleAllData}
          >
            {t("signals.allData")}
            <span className="fpm-signal-card__all-data-icon" aria-hidden="true">
              {card.showAllData ? "−" : "+"}
            </span>
          </button>
          <div id={allDataId} className="fpm-signal-card__all-data" hidden={!card.showAllData}>
            {card.showAllData &&
              (card.rawValue === null ? (
                <p className="fpm-signal-card__raw-empty">{t("signals.noData")}</p>
              ) : (
                <>
                  <dl className="fpm-signal-card__raw-meta">
                    <div className="fpm-signal-card__raw-entry">
                      <dt className="fpm-signal-card__raw-key">{t("signals.hash")}</dt>
                      <dd className="fpm-signal-card__raw-text">{card.hash ?? "—"}</dd>
                    </div>
                  </dl>
                  <p className="fpm-signal-card__raw-id">
                    {card.partOfId ? t("signals.partOfId") : t("signals.notPartOfId")}
                  </p>
                  {card.randomised && (
                    <p className="fpm-signal-card__raw-id">{t("signals.randomised")}</p>
                  )}
                  <RawData value={card.rawValue} />
                </>
              ))}
          </div>
        </section>
      </div>
    </article>
  );
}
