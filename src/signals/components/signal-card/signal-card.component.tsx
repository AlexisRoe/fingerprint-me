import { useTranslation } from "react-i18next";
import { cx } from "@/shared/utils/cx.utils";
import { StrengthDots } from "@/signals/components/strength-dots/strength-dots.component";
import type { SignalCardModel } from "@/signals/types/signal-explorer.types";
import "@/signals/components/signal-card/signal-card.component.css";

/** Props of {@link SignalCard}. */
export interface SignalCardProps {
  /** What the card shows. */
  card: SignalCardModel;
  /** Called when the visitor opens or closes the card. */
  onToggle: () => void;
}

/**
 * One signal: name, source badge, the reading and its two ratings on a button that opens the details
 * (where it comes from, how reliable it is, how to block it). An open card spans the full row.
 */
export function SignalCard({ card, onToggle }: SignalCardProps) {
  const { t } = useTranslation();
  const detailsId = `fpm-signal-${card.id}-details`;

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
                tone="teal"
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
      </div>
    </article>
  );
}
