/**
 * Guards for values read from browser APIs. Every browser global is untrusted input (extensions and
 * privacy tools patch them), so collectors keep a value only when it has the expected type and store
 * `null` otherwise, which keeps readings JSON-safe and comparable.
 */

/**
 * The number when it is finite, else `null` (NaN, infinities, strings and objects are rejected).
 *
 * @example
 * finiteOrNull(38); // 38
 * finiteOrNull(Number.NaN); // null
 */
export function finiteOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/**
 * The boolean, or `null` for anything else (including `"true"` and `1`).
 *
 * @example
 * booleanOrNull(true); // true
 */
export function booleanOrNull(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

/**
 * A non-empty string, or `null` for an empty string or anything that is not a string.
 *
 * @example
 * textOrNull("20100101"); // "20100101"
 * textOrNull(""); // null
 */
export function textOrNull(value: unknown): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}
