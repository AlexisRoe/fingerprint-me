import type { TranslationResource } from "@/i18n/types/translation.types";
import type { InfoResponse } from "@/shared/types/api.types";
import type { SignalResult } from "@/signals/types/signal.types";
import type { GpuTimingResult } from "@/signals/webgpu-timing/types/gpu-timing.types";

/** Every consistency check; texts live under `checks.items.<id>` in the locales. */
export type CheckId = keyof TranslationResource["checks"]["items"];

/**
 * How a check came out: what the browser and the connection say fits (`consistent`), contradicts
 * itself (`mismatch`), is worth a soft note (`info`), or could not be compared (`unknown`).
 */
export type CheckOutcome = "consistent" | "mismatch" | "info" | "unknown";

/** Key of a check's explanation under `checks.messages` in the locales. */
export type CheckMessage = keyof TranslationResource["checks"]["messages"];

/** Everything a check compares: the reading of the browser and what the server saw of it. */
export interface CheckInput {
  /** Results of the last reading. */
  results: readonly SignalResult[];
  /** What the edge worker saw during that reading; `null` when it could not be asked. */
  serverInfo: InfoResponse | null;
  /** The moment to compare time zones at (offsets change with daylight saving time). */
  now: Date;
  /** The opt-in GPU timing test's result; `null` until the visitor has run it. */
  gpuTiming: GpuTimingResult | null;
}

/** What one check found, as a translatable explanation. */
export interface CheckFinding {
  /** How it came out. */
  outcome: CheckOutcome;
  /** Which explanation to show. */
  message: CheckMessage;
  /** Values for the explanation's `{{placeholders}}`, shown as text. */
  params?: Readonly<Record<string, string | number>>;
}

/** A check's finding together with the check it belongs to. */
export interface CheckResult extends CheckFinding {
  /** Which check. */
  id: CheckId;
}

/** One consistency check. */
export interface CheckDefinition {
  /** Stable identifier; also the key of the check's texts. */
  id: CheckId;
  /** Compares; pure, never throws, `unknown` when data is missing. */
  run: (input: CheckInput) => CheckFinding;
}

/** An IP address in a form that compares equal for equal addresses. */
export interface CanonicalIp {
  /** IPv4 as written, IPv6 as eight 4-digit lowercase groups. */
  address: string;
  /** IP version. */
  version: 4 | 6;
}
