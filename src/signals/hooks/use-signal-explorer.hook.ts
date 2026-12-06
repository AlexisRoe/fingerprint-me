import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { DEFAULT_OPEN_SIGNAL, SIGNAL_SORTS } from "@/signals/constants/signal-explorer.constants";
import { filterSignals, isFiltered } from "@/signals/services/signal-filter.service";
import type { SignalDefinition, SignalId, SignalResult } from "@/signals/types/signal.types";
import type {
  CardStatus,
  CategoryFilter,
  ExplorerFilters,
  SignalCardModel,
  SignalSort,
  SourceFilter,
} from "@/signals/types/signal-explorer.types";
import { formatSummary } from "@/signals/utils/format-summary.utils";

/** The explorer's filters before the visitor changes anything. */
const INITIAL_FILTERS: ExplorerFilters = {
  query: "",
  category: "all",
  source: "all",
  sort: SIGNAL_SORTS[0] ?? "identifying",
};

/** What {@link useSignalExplorer} returns. */
export interface UseSignalExplorerReturn {
  /** Current search and filters. */
  filters: ExplorerFilters;
  /** Sets the search text. */
  setQuery: (query: string) => void;
  /** Picks a category. */
  setCategory: (category: CategoryFilter) => void;
  /** Picks a source. */
  setSource: (source: SourceFilter) => void;
  /** Picks the order. */
  setSort: (sort: SignalSort) => void;
  /** Clears search, category and source (keeps the order). */
  reset: () => void;
  /** Whether search, category or source narrow the list. */
  filtered: boolean;
  /** The visible cards in order. */
  cards: SignalCardModel[];
  /** Matches per category chip. */
  categoryCounts: Readonly<Record<CategoryFilter, number>>;
  /** Number of signals in total. */
  total: number;
  /** Opens a card (closing the open one), or closes it if it is open. */
  toggle: (id: SignalId) => void;
}

/**
 * State and translated content of the signal explorer: search, source and category filters, order,
 * and which card is open (one at a time, as in the prototype). Each card shows its reading in the
 * visitor's language, or that it is still being read, unsupported, blocked or failed.
 *
 * @param definitions The signals the page reads.
 * @param results The readings so far; signals without one show as being read.
 * @example
 * const { cards, setQuery, toggle } = useSignalExplorer(definitions, results);
 */
export function useSignalExplorer(
  definitions: readonly SignalDefinition[],
  results: readonly SignalResult[],
): UseSignalExplorerReturn {
  const { t, i18n } = useTranslation();
  const [filters, setFilters] = useState<ExplorerFilters>(INITIAL_FILTERS);
  const [openId, setOpenId] = useState<SignalId | null>(DEFAULT_OPEN_SIGNAL);
  const locale = i18n.resolvedLanguage ?? i18n.language;

  const content = useMemo(() => {
    const byId = new Map(results.map((result) => [result.id, result]));
    const details = new Map(
      definitions.map((definition) => {
        const reading = byId.get(definition.id)?.reading;
        const status: CardStatus = reading?.status ?? "reading";
        const valueText =
          reading?.status === "ok"
            ? formatSummary(reading.summary, t)
            : t(`signals.status.${reading?.status ?? "reading"}`);
        return [definition.id, { definition, status, valueText }] as const;
      }),
    );
    const explorerSignals = definitions.map((definition) => ({
      id: definition.id,
      category: definition.category,
      source: definition.source,
      identifies: definition.identifies,
      stability: definition.stability,
      name: t(`signals.items.${definition.id}.name`),
      where: t(`signals.items.${definition.id}.where`),
      valueText: details.get(definition.id)?.valueText ?? "",
      categoryLabel: t(`signals.categories.${definition.category}`),
      keywords: definition.keywords ?? "",
    }));
    return { details, explorerSignals };
  }, [definitions, results, t]);

  const { visible, categoryCounts } = filterSignals(content.explorerSignals, filters, locale);
  const cards = visible.map((signal): SignalCardModel => {
    const detail = content.details.get(signal.id);
    return {
      id: signal.id,
      name: signal.name,
      source: signal.source,
      sourceLabel: t(`signals.sources.${signal.source}`),
      identifies: signal.identifies,
      stability: signal.stability,
      status: detail?.status ?? "reading",
      valueText: signal.valueText,
      where: signal.where,
      reliability: t(`signals.items.${signal.id}.reliability`),
      block: t(`signals.items.${signal.id}.block`, { returnObjects: true }),
      open: openId === signal.id,
    };
  });

  return {
    filters,
    setQuery: (query) => setFilters((current) => ({ ...current, query })),
    setCategory: (category) => setFilters((current) => ({ ...current, category })),
    setSource: (source) => setFilters((current) => ({ ...current, source })),
    setSort: (sort) => setFilters((current) => ({ ...current, sort })),
    reset: () => setFilters((current) => ({ ...INITIAL_FILTERS, sort: current.sort })),
    filtered: isFiltered(filters),
    cards,
    categoryCounts,
    total: definitions.length,
    toggle: (id) => setOpenId((current) => (current === id ? null : id)),
  };
}
