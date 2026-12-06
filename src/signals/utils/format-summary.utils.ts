import type { TFunction } from "i18next";
import type { SignalSummary } from "@/signals/types/signal.types";

/**
 * Turns a reading's summary into the text the card shows, in the visitor's language. A `count`
 * parameter picks the text's plural form. Parameters that are themselves value texts
 * (`{ token: "on" }`, or `{ token: "cameraCount", count: 2 }` with their own plural form) are
 * translated first. React renders the result as
 * text, so values read from the browser can never become markup.
 *
 * @example
 * formatSummary({ key: "voices", params: { count: 176 } }, t); // "176 voices installed"
 */
export function formatSummary(summary: SignalSummary, translate: TFunction): string {
  const params = Object.fromEntries(
    Object.entries(summary.params ?? {}).map(([name, value]) => [
      name,
      typeof value === "object"
        ? translate(
            `values.${value.token}`,
            value.count === undefined ? {} : { count: value.count },
          )
        : value,
    ]),
  );
  return translate(`values.${summary.key}`, params);
}
