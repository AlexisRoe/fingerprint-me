import { CATEGORY_FILTERS } from "@/signals/constants/signal-explorer.constants";
import type {
  CategoryFilter,
  ExplorerFilters,
  ExplorerResult,
  ExplorerSignal,
  SignalSort,
} from "@/signals/types/signal-explorer.types";

/** Whether a signal matches the search text in its name, value, explanation, category or keywords. */
function matchesQuery(signal: ExplorerSignal, query: string, locale: string): boolean {
  if (query === "") return true;
  const haystack = [
    signal.keywords,
    signal.name,
    signal.valueText,
    signal.where,
    signal.categoryLabel,
  ].join(" ");
  return haystack.toLocaleLowerCase(locale).includes(query);
}

/** Comparators of each sort order; ties fall back to the other rating, then the name. */
function comparator(sort: SignalSort, locale: string) {
  const byName = (a: ExplorerSignal, b: ExplorerSignal) => a.name.localeCompare(b.name, locale);
  const comparators: Record<SignalSort, (a: ExplorerSignal, b: ExplorerSignal) => number> = {
    identifying: (a, b) => b.identifies - a.identifies || b.stability - a.stability || byName(a, b),
    stable: (a, b) => b.stability - a.stability || b.identifies - a.identifies || byName(a, b),
    name: byName,
  };
  return comparators[sort];
}

/**
 * Applies the explorer's search, source filter, category filter and sort, as the prototype does: the
 * search is case-insensitive and also finds category names and keywords ("GPU", "Ort"), and the
 * category chips count the matches of the search and source filter so visitors see where results are.
 * Never changes `signals`.
 *
 * @param locale Language for case folding and the name sort, e.g. `"de"`.
 * @example
 * filterSignals(signals, { query: "gpu", category: "all", source: "script", sort: "identifying" }, "en");
 */
export function filterSignals(
  signals: readonly ExplorerSignal[],
  filters: ExplorerFilters,
  locale: string,
): ExplorerResult {
  const query = filters.query.trim().toLocaleLowerCase(locale);
  const bySource = signals.filter(
    (signal) =>
      (filters.source === "all" || signal.source === filters.source) &&
      matchesQuery(signal, query, locale),
  );
  const visible = bySource
    .filter((signal) => filters.category === "all" || signal.category === filters.category)
    .sort(comparator(filters.sort, locale));
  const categoryCounts = Object.fromEntries(
    CATEGORY_FILTERS.map((category) => [
      category,
      category === "all"
        ? bySource.length
        : bySource.filter((signal) => signal.category === category).length,
    ]),
  ) as Record<CategoryFilter, number>;

  return { visible, categoryCounts };
}

/** Whether any search or filter is active, i.e. whether "Reset filters" has something to reset. */
export function isFiltered(filters: ExplorerFilters): boolean {
  return filters.query !== "" || filters.category !== "all" || filters.source !== "all";
}
