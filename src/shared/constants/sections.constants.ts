/**
 * `id` of each page section, the targets of the header navigation and in-page links. Shared so the
 * links and the sections cannot drift apart.
 */
export const SECTION_IDS = {
  fingerprint: "fingerprint",
  how: "how",
  signals: "signals",
  gpuTiming: "gpu-timing",
  behaviour: "behaviour",
  checks: "checks",
  meaning: "meaning",
  protect: "protect",
  technical: "technical",
  furtherReading: "further-reading",
} as const;

/** `id` of the main content, the target of the "skip to content" link. */
export const MAIN_CONTENT_ID = "content";
