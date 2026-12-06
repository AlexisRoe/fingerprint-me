/**
 * A raw reading prepared for display in a card's "All data received" panel: a list, key/value rows,
 * or one text. Every text is plain text and must be rendered as such (never as HTML), because raw
 * values (font, voice and device names, user agent strings) can be influenced by the visitor's system.
 */
export type RawValueView = RawValueList | RawValueEntries | RawValueText;

/** A JSON array: one text per item, in the collector's order. */
export interface RawValueList {
  /** Discriminator. */
  kind: "list";
  /** Each item as text: strings as they are, other values as compact JSON. */
  items: readonly string[];
}

/** One row of a JSON object. */
export interface RawValueEntry {
  /** The property name. */
  key: string;
  /** The property value as text: strings as they are, other values as compact JSON. */
  text: string;
}

/** A JSON object: one row per property, in the collector's order. */
export interface RawValueEntries {
  /** Discriminator. */
  kind: "entries";
  /** The properties. */
  entries: readonly RawValueEntry[];
}

/** A single JSON value that is not a list or object. */
export interface RawValueText {
  /** Discriminator. */
  kind: "text";
  /** The value as text: a string as it is, `null`, booleans and numbers as JSON. */
  text: string;
}
