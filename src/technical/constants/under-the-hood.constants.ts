import type { UnderTheHoodTopicId } from "@/technical/types/technical.types";

/**
 * The topics of "Under the hood" in reading order, from reading a signal to the security model. Their
 * texts live under `technical.underTheHood.items.<id>`.
 */
export const UNDER_THE_HOOD_TOPICS: readonly UnderTheHoodTopicId[] = [
  "pipeline",
  "hashing",
  "entropy",
  "edge",
  "reverseDns",
  "cssProbe",
  "checks",
  "security",
];
