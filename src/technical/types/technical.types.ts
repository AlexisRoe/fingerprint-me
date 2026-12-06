import type { TranslationResource } from "@/i18n/types/translation.types";

/** A topic of "Under the hood"; its texts live under `technical.underTheHood.items.<id>`. */
export type UnderTheHoodTopicId = keyof TranslationResource["technical"]["underTheHood"]["items"];

/** An entry of "Further reading"; its description lives under `technical.furtherReading.items.<id>`. */
export type FurtherReadingId = keyof TranslationResource["technical"]["furtherReading"]["items"];

/** One topic of "Under the hood" and the files that implement it. */
export interface UnderTheHoodTopic {
  /** Which topic; also the key of its texts. */
  id: UnderTheHoodTopicId;
  /**
   * Files that implement the topic, as paths from the repository root (`src/app/trusted-types.ts`).
   * Each must exist; `under-the-hood.constants.test.ts` checks it, so links cannot rot silently.
   */
  sourcePaths: readonly string[];
}

/** A study, standard or guide outside this app, for "Further reading". */
export interface ExternalResource {
  /** Which entry; also the key of its description. */
  id: FurtherReadingId;
  /** The resource's own title, untranslated. */
  title: string;
  /** Who published it, e.g. `EFF`, `IEEE S&P 2016 (Inria)`. */
  publisher: string;
  /** Where it is published; always `https:`. */
  url: string;
  /** The day the link was added to this page, as an ISO 8601 date (`YYYY-MM-DD`). */
  addedOn: string;
}

/** A link to one file of this app's source code. */
export interface SourceLink {
  /** The file's path from the repository root, shown as the link text. */
  path: string;
  /** The file on GitHub, pinned to the running build's commit. */
  url: string;
}

/** One topic of "Under the hood", translated and ready to show. */
export interface UnderTheHoodItem {
  /** Which topic; also the React key. */
  id: UnderTheHoodTopicId;
  /** Translated title. */
  title: string;
  /** Translated explanation. */
  text: string;
  /** The source files that implement it. */
  sources: readonly SourceLink[];
}

/** One entry of "Further reading", translated and ready to show. */
export interface FurtherReadingItem {
  /** Which entry; also the React key. */
  id: FurtherReadingId;
  /** The resource's title. */
  title: string;
  /** Translated one-sentence description. */
  description: string;
  /** Who published it. */
  publisher: string;
  /** Where it is published. */
  url: string;
  /** The day the link was added, as an ISO 8601 date, for `<time dateTime>`. */
  addedOnIso: string;
  /** The same day in the visitor's language, e.g. "December 6, 2026". */
  addedOn: string;
}
