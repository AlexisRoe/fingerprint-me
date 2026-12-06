import type { ExternalResource } from "@/technical/types/technical.types";

/** The day the first links of "Further reading" were added (ISO 8601). */
const FIRST_ADDED = "2026-12-06";

/**
 * "Further reading": studies from universities and security research, standards documents and browser
 * makers' guides, oldest research first, then standards, then guides. Every URL was checked to
 * resolve when added; `addedOn` records that day. New entries get the day they are added.
 */
export const FURTHER_READING: readonly ExternalResource[] = [
  {
    id: "eckersley2010",
    title: "How Unique Is Your Web Browser?",
    publisher: "Electronic Frontier Foundation · PETS 2010",
    url: "https://coveryourtracks.eff.org/static/browser-uniqueness.pdf",
    addedOn: FIRST_ADDED,
  },
  {
    id: "mowery2012",
    title: "Pixel Perfect: Fingerprinting Canvas in HTML5",
    publisher: "UC San Diego · W2SP 2012",
    url: "https://hovav.net/ucsd/dist/canvas.pdf",
    addedOn: FIRST_ADDED,
  },
  {
    id: "laperdrix2016",
    title:
      "Beauty and the Beast: Diverting modern web browsers to build unique browser fingerprints",
    publisher: "Inria · IEEE S&P 2016",
    url: "https://hal.science/hal-01285470",
    addedOn: FIRST_ADDED,
  },
  {
    id: "gomezboix2018",
    title:
      "Hiding in the Crowd: an Analysis of the Effectiveness of Browser Fingerprinting at Large Scale",
    publisher: "Inria · The Web Conference 2018",
    url: "https://hal.science/hal-01718234",
    addedOn: FIRST_ADDED,
  },
  {
    id: "laperdrix2020",
    title: "Browser Fingerprinting: A Survey",
    publisher: "ACM Transactions on the Web 2020",
    url: "https://arxiv.org/abs/1905.01051",
    addedOn: FIRST_ADDED,
  },
  {
    id: "iqbal2021",
    title: "Fingerprinting the Fingerprinters: Learning to Detect Browser Fingerprinting Behaviors",
    publisher: "IEEE S&P 2021",
    url: "https://arxiv.org/abs/2008.04480",
    addedOn: FIRST_ADDED,
  },
  {
    id: "laor2022",
    title: "DRAWNAPART: A Device Identification Technique based on Remote GPU Fingerprinting",
    publisher: "NDSS 2022",
    url: "https://arxiv.org/abs/2201.09956",
    addedOn: FIRST_ADDED,
  },
  {
    id: "w3cGuidance",
    title: "Mitigating Browser Fingerprinting in Web Specifications",
    publisher: "W3C",
    url: "https://www.w3.org/TR/fingerprinting-guidance/",
    addedOn: FIRST_ADDED,
  },
  {
    id: "tagTracking",
    title: "Unsanctioned Web Tracking",
    publisher: "W3C Technical Architecture Group",
    url: "https://www.w3.org/2001/tag/doc/unsanctioned-tracking/",
    addedOn: FIRST_ADDED,
  },
  {
    id: "uaReduction",
    title: "User-Agent Reduction",
    publisher: "Google · The Chromium Projects",
    url: "https://www.chromium.org/updates/ua-reduction/",
    addedOn: FIRST_ADDED,
  },
  {
    id: "mozilla",
    title: "Firefox's protection against fingerprinting",
    publisher: "Mozilla",
    url: "https://support.mozilla.org/en-US/kb/firefox-protection-against-fingerprinting",
    addedOn: FIRST_ADDED,
  },
  {
    id: "webkit",
    title: "Tracking Prevention in WebKit",
    publisher: "WebKit (Apple)",
    url: "https://webkit.org/tracking-prevention/",
    addedOn: FIRST_ADDED,
  },
  {
    id: "tor",
    title: "Fingerprinting protections",
    publisher: "The Tor Project",
    url: "https://tb-manual.torproject.org/anti-fingerprinting/",
    addedOn: FIRST_ADDED,
  },
  {
    id: "coverYourTracks",
    title: "Cover Your Tracks",
    publisher: "Electronic Frontier Foundation",
    url: "https://coveryourtracks.eff.org/",
    addedOn: FIRST_ADDED,
  },
];
