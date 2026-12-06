import type { CssProbeHits } from "@/css-probe/types/css-probe.types";
import type { TranslationResource } from "@/i18n/types/translation.types";
import type { InfoResponse } from "@/shared/types/api.types";

/** Every signal the app knows; texts live under `signals.items.<id>` in the locales. */
export type SignalId = keyof TranslationResource["signals"]["items"];

/** Topic a signal belongs to; the explorer's category filter. */
export type SignalCategory = "device" | "graphics" | "browser" | "place" | "settings" | "network";

/** Who can see a signal: page scripts, page styling alone (CSS), or the server. */
export type SignalSource = "script" | "css" | "server";

/** A rating on the explorer's five-dot scale, 0 (none) to 5 (very high). */
export type Strength = 0 | 1 | 2 | 3 | 4 | 5;

/** A locale key without its plural suffix (`voices_one` → `voices`): the key the code asks for. */
type WithoutPluralSuffix<Key extends string> =
  Key extends `${infer Base}_${"zero" | "one" | "two" | "few" | "many" | "other"}` ? Base : Key;

/**
 * Key of a translatable value text under `values` in the locales, e.g. `"screen"`. Texts with plural
 * forms (`voices_one`, `voices_other`) are asked for by their base key with a `count`.
 */
export type ValueKey = WithoutPluralSuffix<keyof TranslationResource["values"] & string>;

/** A parameter that is itself a value text, translated before it is filled in (e.g. "on"). */
export interface ValueToken {
  /** Which value text. */
  token: ValueKey;
  /** The number that picks the token's plural form (e.g. `{ token: "cameraCount", count: 1 }`). */
  count?: number;
}

/** A parameter of a value text: a number or text shown as is, or another value text to translate. */
export type SummaryParam = string | number | ValueToken;

/**
 * The human-readable form of a reading, as a translation key plus parameters, so collectors stay free
 * of language: `{ key: "voices", params: { count: 176 } }` shows "176 voices installed". A `count`
 * parameter picks the plural form ("1 voice installed").
 */
export interface SignalSummary {
  /** Which value text to show. */
  key: ValueKey;
  /** Values for the text's `{{placeholders}}`. */
  params?: Readonly<Record<string, SummaryParam>>;
}

/** A value that survives `JSON.stringify` unchanged; raw readings must be of this shape. */
export type JsonValue = string | number | boolean | null | readonly JsonValue[] | JsonObject;

/** A JSON object. */
export interface JsonObject {
  /** Any property holds a JSON value. */
  readonly [key: string]: JsonValue;
}

/** A signal that was read. */
export interface SignalOk {
  /** The signal could be read. */
  status: "ok";
  /** The raw collected value, shown in the report and hashed for the fingerprint. */
  value: JsonValue;
  /** What the card shows. */
  summary: SignalSummary;
  /**
   * `true` when the browser visibly randomises this signal (two reads differ), so it must not count
   * towards the fingerprint.
   */
  randomised?: boolean;
}

/** A signal that could not be read, and why. */
export interface SignalNotRead {
  /**
   * `unsupported`: the browser lacks the API; `blocked`: the API exists but refused (privacy setting,
   * policy); `failed`: it threw or took too long.
   */
  status: "unsupported" | "blocked" | "failed";
}

/** The outcome of reading one signal. */
export type SignalReading = SignalOk | SignalNotRead;

/** Everything the app knows about one signal, apart from its texts. */
export interface SignalDefinition {
  /** Stable identifier; also the key of the signal's texts. */
  id: SignalId;
  /** Topic, for the category filter. */
  category: SignalCategory;
  /** Who can see it. */
  source: SignalSource;
  /** How strongly it singles a browser out (explorer dots), from the research in `concept/`. */
  identifies: Strength;
  /** How long it stays the same (explorer dots). */
  stability: Strength;
  /** Rough identifying information in bits, from published studies; adds up to the hero's total. */
  entropyBits: number;
  /** Whether it is stable enough to be part of the fingerprint ID (concept: ✅ yes, ⚠️/❌ no). */
  partOfId: boolean;
  /** Extra search words in all languages, e.g. `"gpu grafik"`. */
  keywords?: string;
  /** Read it last and alone; for GPU work that disturbs other measurements. */
  runLast?: boolean;
  /** Reads the signal. Must not throw; the runner still guards against it. */
  collect: (context: CollectContext) => Promise<SignalReading>;
}

/** A signal's outcome as the app stores it. */
export interface SignalResult {
  /** Which signal. */
  id: SignalId;
  /** What reading it gave. */
  reading: SignalReading;
  /** SHA-256 (hex) of the raw value with sorted keys; `null` unless the reading is `ok`. */
  hash: string | null;
}

/** What one reading run shares between signals, so e.g. the server is asked only once per run. */
export interface CollectContext {
  /**
   * What the edge worker saw of this page's request (`GET /api/info`), validated; `null` when the
   * server could not be reached or answered something invalid. Fetched at most once per run.
   */
  serverInfo: () => Promise<InfoResponse | null>;
  /**
   * The CSS-only probe's hits for this reading (the browser's styling alone decided them), shared by
   * the CSS signals; `null` when the probe could not run. Runs at most once per reading.
   */
  cssProbe: () => Promise<CssProbeHits | null>;
}
