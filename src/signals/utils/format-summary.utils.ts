import type { TFunction } from "i18next";
import type { SignalSummary } from "@/signals/types/signal.types";

/**
 * Turns a reading's summary into the text the card shows, in the visitor's language. Parameters that
 * are themselves value texts (`{ token: "on" }`) are translated first. React renders the result as
 * text, so values read from the browser can never become markup.
 *
 * @example
 * formatSummary({ key: "voices", params: { count: 176 } }, t); // "176 voices installed"
 */
export function formatSummary(summary: SignalSummary, translate: TFunction): string {
  const params = Object.fromEntries(
    Object.entries(summary.params ?? {}).map(([name, value]) => [
      name,
      typeof value === "object" ? translate(`values.${value.token}`) : value,
    ]),
  );
  return translate(`values.${summary.key}`, params);
}
