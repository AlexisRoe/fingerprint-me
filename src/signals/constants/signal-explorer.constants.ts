import type { SignalId } from "@/signals/types/signal.types";
import type {
  CategoryFilter,
  SignalSort,
  SourceFilter,
} from "@/signals/types/signal-explorer.types";

/** Category filter chips, in display order. */
export const CATEGORY_FILTERS: readonly CategoryFilter[] = [
  "all",
  "device",
  "graphics",
  "browser",
  "place",
  "settings",
  "network",
];

/** Source filter buttons, in display order. */
export const SOURCE_FILTERS: readonly SourceFilter[] = ["all", "script", "css", "server"];

/** Sort options, in display order; the first is the default. */
export const SIGNAL_SORTS: readonly SignalSort[] = ["identifying", "stable", "name"];

/** The card open when the page loads, as in the prototype: the graphics card is the most striking. */
export const DEFAULT_OPEN_SIGNAL: SignalId = "webgl";
