import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { DEFAULT_OPEN_SIGNAL, SIGNAL_SORTS } from "@/signals/constants/signal-explorer.constants";
import { SIGNAL_REFERENCES } from "@/signals/constants/signal-references.constants";
import { describeRawValue } from "@/signals/services/raw-value.service";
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
  /** Opens a card (closing the open one), or closes it if it is open; closes "All data received". */
  toggle: (id: SignalId) => void;
  /** Opens or closes the "All data received" panel of a card. */
  toggleAllData: (id: SignalId) => void;
}

/**
 * State and translated content of the signal explorer: search, source and category filters, order,
 * and which card is open (one at a time, as in the prototype). Each card shows its reading in the
 * visitor's language, or that it is still being read, unsupported, blocked or failed, plus its
 * technical details (how it is read, specifications) and, on request, the complete raw value with
 * its hash and whether it counts towards the ID. The "All data received" panel closes when the
 * visitor opens or closes a card.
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
  const [allDataId, setAllDataId] = useState<SignalId | null>(null);
  const locale = i18n.resolvedLanguage ?? i18n.language;

  const content = useMemo(() => {
    const byId = new Map(results.map((result) => [result.id, result]));
    const details = new Map(
      definitions.map((definition) => {
        const result = byId.get(definition.id);
        const reading = result?.reading;
        const status: CardStatus = reading?.status ?? "reading";
        const valueText =
          reading?.status === "ok"
            ? formatSummary(reading.summary, t)
            : t(`signals.status.${reading?.status ?? "reading"}`);
        const ok = reading?.status === "ok" ? reading : null;
        const randomised = ok?.randomised === true;
        return [
          definition.id,
          {
            status,
            valueText,
            rawValue: ok ? describeRawValue(ok.value) : null,
            hash: ok ? (result?.hash ?? null) : null,
            randomised,
            partOfId: definition.partOfId && !randomised,
          },
        ] as const;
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
      category: signal.category,
      categoryLabel: signal.categoryLabel,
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
      technicalHow: t(`signals.items.${signal.id}.technical.how`),
      technicalValue: t(`signals.items.${signal.id}.technical.value`),
      references: SIGNAL_REFERENCES[signal.id],
      rawValue: detail?.rawValue ?? null,
      hash: detail?.hash ?? null,
      partOfId: detail?.partOfId ?? false,
      randomised: detail?.randomised ?? false,
      showAllData: openId === signal.id && allDataId === signal.id,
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
    toggle: (id) => {
      setAllDataId(null);
      setOpenId((current) => (current === id ? null : id));
    },
    toggleAllData: (id) => setAllDataId((current) => (current === id ? null : id)),
  };
}
