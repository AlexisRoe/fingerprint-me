import { SECTION_IDS } from '@/shared/constants/sections.constants'

/** One link to a section of the page. */
export interface NavigationItem {
  /** `id` of the page section the link jumps to. */
  sectionId: string
  /** Translation key of the link text. */
  labelKey: `nav.${keyof typeof SECTION_IDS}`
}

/** Header navigation links, in the order the sections have on the page. */
export const NAVIGATION_ITEMS: readonly NavigationItem[] = [
  { sectionId: SECTION_IDS.fingerprint, labelKey: 'nav.fingerprint' },
  { sectionId: SECTION_IDS.how, labelKey: 'nav.how' },
  { sectionId: SECTION_IDS.meaning, labelKey: 'nav.meaning' },
  { sectionId: SECTION_IDS.protect, labelKey: 'nav.protect' },
  { sectionId: SECTION_IDS.technical, labelKey: 'nav.technical' },
  { sectionId: SECTION_IDS.furtherReading, labelKey: 'nav.furtherReading' },
]

/** One column of the footer: links that belong together, under a title. */
export interface FooterColumn {
  /** Which column; also the key of its title under `footer.columns`. */
  id: 'browser' | 'meaning' | 'background'
  /** Its links, in the order the sections have on the page. */
  items: readonly NavigationItem[]
}

/** The footer's links, which lead to every section of the page. A test fails for a section without one. */
export const FOOTER_COLUMNS: readonly FooterColumn[] = [
  {
    id: 'browser',
    items: [
      { sectionId: SECTION_IDS.fingerprint, labelKey: 'nav.fingerprint' },
      { sectionId: SECTION_IDS.signals, labelKey: 'nav.signals' },
      { sectionId: SECTION_IDS.gpuTiming, labelKey: 'nav.gpuTiming' },
      { sectionId: SECTION_IDS.behaviour, labelKey: 'nav.behaviour' },
      { sectionId: SECTION_IDS.checks, labelKey: 'nav.checks' },
    ],
  },
  {
    id: 'meaning',
    items: [
      { sectionId: SECTION_IDS.how, labelKey: 'nav.how' },
      { sectionId: SECTION_IDS.meaning, labelKey: 'nav.meaning' },
      { sectionId: SECTION_IDS.protect, labelKey: 'nav.protect' },
    ],
  },
  {
    id: 'background',
    items: [
      { sectionId: SECTION_IDS.technical, labelKey: 'nav.technical' },
      { sectionId: SECTION_IDS.furtherReading, labelKey: 'nav.furtherReading' },
    ],
  },
]
