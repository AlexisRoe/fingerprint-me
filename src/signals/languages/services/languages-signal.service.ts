import type { SignalReading } from "@/signals/types/signal.types";

/** Most languages shown on the card; the value keeps them all. */
const SHOWN_LANGUAGES = 5;

/** The browser globals the languages signal reads. */
export interface LanguagesSource {
  /** The browser's `navigator`. */
  navigator?: {
    /** Preferred languages in order, e.g. `["de-DE", "en"]`. */
    languages?: readonly string[];
    /** The first preferred language. */
    language?: string;
  };
}

/**
 * Reads the visitor's preferred languages in order. Rare combinations (e.g. German, Spanish and
 * Japanese) narrow a visitor down a lot. `unsupported` when the browser reports none.
 *
 * @example
 * await collectLanguages(); // summary "de-DE, en-US, en"
 */
export async function collectLanguages(
  source: LanguagesSource = globalThis as unknown as LanguagesSource,
): Promise<SignalReading> {
  const navigator = source.navigator;
  const languages = navigator?.languages?.length
    ? [...navigator.languages]
    : navigator?.language
      ? [navigator.language]
      : [];
  if (languages.length === 0) return { status: "unsupported" };

  return {
    status: "ok",
    value: languages,
    summary: { key: "languages", params: { list: languages.slice(0, SHOWN_LANGUAGES).join(", ") } },
  };
}
