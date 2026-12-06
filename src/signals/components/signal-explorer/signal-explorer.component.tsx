import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useFingerprint } from "@/fingerprint/hooks/use-fingerprint.hook";
import { SECTION_IDS } from "@/shared/constants/sections.constants";
import { cx } from "@/shared/utils/cx.utils";
import { SignalCard } from "@/signals/components/signal-card/signal-card.component";
import {
  CATEGORY_FILTERS,
  SIGNAL_SORTS,
  SOURCE_FILTERS,
} from "@/signals/constants/signal-explorer.constants";
import { useSignalExplorer } from "@/signals/hooks/use-signal-explorer.hook";
import type { SignalSort } from "@/signals/types/signal-explorer.types";
import "@/signals/components/signal-explorer/signal-explorer.component.css";

/**
 * "N signals, and where each one comes from": every signal as a card with search, source filter,
 * sort and category chips (with match counts), a live "Showing k of n" line, reset, and an empty
 * state. Readings appear as they finish.
 */
export function SignalExplorer() {
  const { t } = useTranslation();
  const { definitions, results } = useFingerprint();
  const explorer = useSignalExplorer(definitions, results);
  const { filters } = explorer;
  const titleId = `${SECTION_IDS.signals}-title`;
  const searchId = useId();
  const sortId = useId();

  return (
    <section id={SECTION_IDS.signals} className="fpm-signal-explorer" aria-labelledby={titleId}>
      <div className="fpm-signal-explorer__intro">
        <h2 id={titleId} className="fpm-signal-explorer__title">
          {t("signals.title", { count: explorer.total })}
        </h2>
        <p className="fpm-signal-explorer__lead">{t("signals.lead")}</p>
      </div>

      <div className="fpm-signal-explorer__tools">
        <div className="fpm-signal-explorer__field">
          <label htmlFor={searchId} className="fpm-signal-explorer__label">
            {t("signals.searchLabel")}
          </label>
          <div className="fpm-signal-explorer__search">
            <svg
              className="fpm-signal-explorer__search-icon"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <circle cx="8.5" cy="8.5" r="6" />
              <path d="M13 13l5 5" />
            </svg>
            <input
              id={searchId}
              type="search"
              className="fpm-signal-explorer__input"
              value={filters.query}
              placeholder={t("signals.searchPlaceholder")}
              onChange={(event) => explorer.setQuery(event.target.value)}
              autoComplete="off"
              spellCheck={false}
            />
            {filters.query !== "" && (
              <button
                type="button"
                className="fpm-signal-explorer__clear"
                aria-label={t("signals.clear")}
                onClick={() => explorer.setQuery("")}
              >
                <span aria-hidden="true">×</span>
              </button>
            )}
          </div>
        </div>

        <fieldset className="fpm-signal-explorer__field fpm-signal-explorer__fieldset">
          <legend className="fpm-signal-explorer__label">{t("signals.sourceLabel")}</legend>
          <div className="fpm-signal-explorer__segments">
            {SOURCE_FILTERS.map((source) => (
              <button
                key={source}
                type="button"
                className={cx("fpm-signal-explorer__segment", [
                  "fpm-signal-explorer__segment--active",
                  filters.source === source,
                ])}
                aria-pressed={filters.source === source}
                onClick={() => explorer.setSource(source)}
              >
                {source !== "all" && (
                  <span
                    className={`fpm-signal-explorer__dot fpm-signal-explorer__dot--${source}`}
                    aria-hidden="true"
                  />
                )}
                {t(`signals.sources.${source}`)}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="fpm-signal-explorer__field">
          <label htmlFor={sortId} className="fpm-signal-explorer__label">
            {t("signals.sortLabel")}
          </label>
          <select
            id={sortId}
            className="fpm-signal-explorer__select"
            value={filters.sort}
            onChange={(event) => explorer.setSort(event.target.value as SignalSort)}
          >
            {SIGNAL_SORTS.map((sort) => (
              <option key={sort} value={sort}>
                {t(`signals.sorts.${sort}`)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset className="fpm-signal-explorer__fieldset">
        <legend className="fpm-signal-explorer__legend-hidden">{t("signals.categoryLabel")}</legend>
        <div className="fpm-signal-explorer__chips">
          {CATEGORY_FILTERS.map((category) => (
            <button
              key={category}
              type="button"
              className={cx("fpm-signal-explorer__chip", [
                "fpm-signal-explorer__chip--active",
                filters.category === category,
              ])}
              aria-pressed={filters.category === category}
              onClick={() => explorer.setCategory(category)}
            >
              {t(`signals.categories.${category}`)}{" "}
              <span className="fpm-signal-explorer__count">
                {explorer.categoryCounts[category]}
              </span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="fpm-signal-explorer__status">
        <p className="fpm-signal-explorer__showing" aria-live="polite">
          {t("signals.showing", { shown: explorer.cards.length, count: explorer.total })}
        </p>
        {explorer.filtered && (
          <button type="button" className="fpm-signal-explorer__reset" onClick={explorer.reset}>
            {t("signals.reset")}
          </button>
        )}
      </div>

      {explorer.cards.length === 0 ? (
        <div className="fpm-signal-explorer__empty">
          <p className="fpm-signal-explorer__empty-title">
            {t("signals.empty", { query: filters.query })}
          </p>
          <p className="fpm-signal-explorer__empty-hint">{t("signals.emptyHint")}</p>
          <button
            type="button"
            className="fpm-signal-explorer__empty-reset"
            onClick={explorer.reset}
          >
            {t("signals.reset")}
          </button>
        </div>
      ) : (
        <div className="fpm-signal-explorer__grid">
          {explorer.cards.map((card) => (
            <SignalCard
              key={card.id}
              card={card}
              onToggle={() => explorer.toggle(card.id)}
              onToggleAllData={() => explorer.toggleAllData(card.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
