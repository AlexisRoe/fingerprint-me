import type { BehaviourReport } from "@/behaviour/types/behaviour.types";
import type { CheckId, CheckMessage, CheckOutcome, CheckResult } from "@/checks/types/check.types";
import type { InfoResponse } from "@/shared/types/api.types";
import type {
  JsonValue,
  SignalDefinition,
  SignalId,
  SignalReading,
  SignalResult,
} from "@/signals/types/signal.types";

/** One signal in the report. */
export interface ReportSignal {
  /** Which signal. */
  id: SignalId;
  /** How reading it went. */
  status: SignalReading["status"];
  /** Whether it counts towards the browser ID. */
  partOfId: boolean;
  /** Whether the browser visibly randomises it. */
  randomised: boolean;
  /** SHA-256 (hex) of the value; `null` unless read. */
  hash: string | null;
  /** The raw value; `null` unless read. */
  value: JsonValue;
}

/** One consistency check in the report. */
export interface ReportCheck {
  /** Which check. */
  id: CheckId;
  /** How it came out. */
  outcome: CheckOutcome;
  /** Key of its explanation. */
  message: CheckMessage;
  /** Values of the explanation. */
  params: Readonly<Record<string, string | number>>;
}

/**
 * "Copy my report": everything the page read, as JSON for the visitor's clipboard. Built in the
 * browser and never sent anywhere.
 */
export interface Report {
  /** Which page made it. */
  generator: "minerva-fingerprint-me";
  /** When it was made, ISO 8601. */
  generatedAt: string;
  /** The browser ID (12 hex characters), or `null`. */
  browserId: string | null;
  /** Rough identifying information in bits. */
  identifyingBits: number;
  /** Every signal, in page order. */
  signals: ReportSignal[];
  /** Every consistency check, in page order. */
  checks: ReportCheck[];
  /** What the server saw (including the visitor's IP address and headers), or `null`. */
  server: InfoResponse | null;
  /** The behaviour demo's result; present only when the visitor ticked "include in my copied report". */
  behaviour?: BehaviourReport;
}

/** Everything {@link buildReport} puts together. */
export interface ReportInput {
  /** The signals the page reads, for `partOfId`. */
  definitions: readonly SignalDefinition[];
  /** Results of the last reading. */
  results: readonly SignalResult[];
  /** The browser ID, or `null`. */
  browserId: string | null;
  /** Identifying bits. */
  identifyingBits: number;
  /** The consistency checks. */
  checks: readonly CheckResult[];
  /** What the server saw, or `null`. */
  server: InfoResponse | null;
  /** The behaviour demo's result, or `null` when the visitor did not opt in (it is then left out). */
  behaviour: BehaviourReport | null;
  /** When the report is made. */
  now: Date;
}
