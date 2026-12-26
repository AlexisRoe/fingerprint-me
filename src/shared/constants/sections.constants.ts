/**
 * `id` of each page section, the targets of the navigation in header and footer and of in-page links. Shared so the
 * links and the sections cannot drift apart.
 */
export const SECTION_IDS = {
  fingerprint: 'fingerprint',
  how: 'how',
  signals: 'signals',
  gpuTiming: 'gpu-timing',
  behaviour: 'behaviour',
  checks: 'checks',
  meaning: 'meaning',
  protect: 'protect',
  technical: 'technical',
  furtherReading: 'further-reading',
} as const

/** `id` of the main content, the target of the "skip to content" link. */
export const MAIN_CONTENT_ID = 'content'

/** `id` of the header's link with the app's name, where "Back to top" puts the focus. */
export const PAGE_TOP_ID = 'page-top'
