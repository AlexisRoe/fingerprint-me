/**
 * An official document that defines what a signal reads: a W3C, WHATWG, IETF, Ecma, Khronos or
 * Unicode specification. Shown as a link in the card's "Technical details", so readers can check the
 * explanation against the source. Titles stay in their original English.
 */
export interface SpecReference {
  /** The document's title, e.g. `Web Audio API`, optionally with the section, e.g. `HTML: canvas`. */
  title: string;
  /** Who publishes it, e.g. `W3C`, `WHATWG`, `IETF`. */
  publisher: string;
  /** Where it is published; always `https:` on a standards body's host. */
  url: string;
}
