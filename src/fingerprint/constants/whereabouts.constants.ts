import type { Whereabouts } from "@/fingerprint/types/fingerprint.types";

/** The signals the ID card names the visitor's whereabouts from, in order of preference. */
export const WHEREABOUTS_ORDER = [
  "location",
  "timezone",
] as const satisfies readonly Whereabouts["kind"][];
