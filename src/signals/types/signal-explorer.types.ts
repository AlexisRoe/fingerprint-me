import type { RawValueView } from "@/signals/types/raw-value.types";
import type {
  SignalCategory,
  SignalId,
  SignalSource,
  Strength,
} from "@/signals/types/signal.types";
import type { SpecReference } from "@/signals/types/signal-reference.types";

/** Category filter: one category or all. */
export type CategoryFilter = SignalCategory | "all";

/** Source filter: one source or all. */
export type SourceFilter = SignalSource | "all";

/** Explorer order: most identifying, most stable, or by name. */
export type SignalSort = "identifying" | "stable" | "name";

/** The explorer's search and filter choices. */
export interface ExplorerFilters {
  /** Search text as typed; matched case-insensitively. */
  query: string;
  /** Selected category. */
  category: CategoryFilter;
  /** Selected source. */
  source: SourceFilter;
  /** Selected order. */
  sort: SignalSort;
}

/** One signal as the explorer filters and shows it, with its texts already translated. */
export interface ExplorerSignal {
  /** Which signal. */
  id: SignalId;
  /** Topic. */
  category: SignalCategory;
  /** Who can see it. */
  source: SignalSource;
  /** Identifying power rating. */
  identifies: Strength;
  /** Stability rating. */
  stability: Strength;
  /** Translated name. */
  name: string;
  /** Translated "where it comes from" text. */
  where: string;
  /** The reading as shown, e.g. "12 cores"; searched too. */
  valueText: string;
  /** Translated category name; searched too, so "device" finds all device signals. */
  categoryLabel: string;
  /** Extra search words, e.g. "gpu grafik". */
  keywords: string;
}

/** What the explorer shows for the current filters. */
export interface ExplorerResult {
  /** The matching signals in the chosen order. */
  visible: ExplorerSignal[];
  /** Matches per category chip, counting search and source filter but not the category filter. */
  categoryCounts: Readonly<Record<CategoryFilter, number>>;
}

/** Where a card's reading stands: still being read, or the reading's status. */
export type CardStatus = "reading" | "ok" | "unsupported" | "blocked" | "failed";

/** Everything one signal card shows, translated. */
export interface SignalCardModel {
  /** Which signal; also the card's key. */
  id: SignalId;
  /** Signal name. */
  name: string;
  /** Topic; picks the icon. */
  category: SignalCategory;
  /** Translated category name, e.g. "Device"; what the icon says to screen readers. */
  categoryLabel: string;
  /** Who can see it; picks the badge colour. */
  source: SignalSource;
  /** Badge text, e.g. "Script". */
  sourceLabel: string;
  /** Identifying power rating. */
  identifies: Strength;
  /** Stability rating. */
  stability: Strength;
  /** Whether the reading succeeded, failed or is pending. */
  status: CardStatus;
  /** The reading in words, or why there is none ("blocked"). */
  valueText: string;
  /** Where the signal comes from. */
  where: string;
  /** How reliable it is for tracking. */
  reliability: string;
  /** Ways to block or avoid it. */
  block: string[];
  /** Whether the card's details are open. */
  open: boolean;
  /** How the signal is read, in technical terms (APIs, protocols). */
  technicalHow: string;
  /** What the raw value consists of. */
  technicalValue: string;
  /** Official specifications behind the signal; at least one. */
  references: readonly SpecReference[];
  /** The complete raw value of an `ok` reading, ready to show; `null` while reading or when not read. */
  rawValue: RawValueView | null;
  /** SHA-256 (hex) of the raw value, as hashed for the ID; `null` without an `ok` reading. */
  hash: string | null;
  /** Whether the signal counts towards the browser ID (stable and not randomised). */
  partOfId: boolean;
  /** Whether the browser visibly randomises this reading, which keeps it out of the ID. */
  randomised: boolean;
  /** Whether the "All data received" panel is open. */
  showAllData: boolean;
}
