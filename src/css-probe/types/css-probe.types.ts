/** The values each CSS probe test matched, e.g. `{ grid: ["yes"], "color-scheme": ["dark"] }`. */
export type CssProbeHits = Readonly<Record<string, readonly string[]>>;
