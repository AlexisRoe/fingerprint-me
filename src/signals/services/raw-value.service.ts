import type { RawValueEntry, RawValueView } from "@/signals/types/raw-value.types";
import type { JsonValue } from "@/signals/types/signal.types";

/**
 * A JSON value as one line of text: a string as it is (no quotes), anything else as compact JSON.
 *
 * @example
 * valueText("Arial"); // "Arial"
 * valueText({ a: 1 }); // '{"a":1}'
 */
function valueText(value: JsonValue): string {
  return typeof value === "string" ? value : JSON.stringify(value);
}

/**
 * Prepares a signal's complete raw value for the card's "All data received" panel: a list for
 * arrays, key/value rows for objects, one text otherwise. Nothing is dropped, shortened or
 * reordered, so the panel shows exactly what was hashed. The texts are plain text; render them as
 * React text, never as HTML.
 *
 * @param value The `ok` reading's raw value.
 * @example
 * describeRawValue(["Arial", "Calibri"]); // { kind: "list", items: ["Arial", "Calibri"] }
 * describeRawValue({ cores: 12 }); // { kind: "entries", entries: [{ key: "cores", text: "12" }] }
 * describeRawValue("Europe/Berlin"); // { kind: "text", text: "Europe/Berlin" }
 */
export function describeRawValue(value: JsonValue): RawValueView {
  if (Array.isArray(value)) {
    return { kind: "list", items: (value as readonly JsonValue[]).map(valueText) };
  }
  if (value !== null && typeof value === "object") {
    const entries: RawValueEntry[] = Object.entries(value).map(([key, item]) => ({
      key,
      text: valueText(item),
    }));
    return { kind: "entries", entries };
  }
  return { kind: "text", text: valueText(value) };
}
