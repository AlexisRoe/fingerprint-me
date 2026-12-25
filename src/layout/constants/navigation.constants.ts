import { SECTION_IDS } from "@/shared/constants/sections.constants";

/** One link of the header navigation. */
export interface NavigationItem {
  /** `id` of the page section the link jumps to. */
  sectionId: string;
  /** Translation key of the link text. */
  labelKey:
    | "nav.fingerprint"
    | "nav.meaning"
    | "nav.protect"
    | "nav.how"
    | "nav.technical"
    | "nav.furtherReading";
}

/** Header navigation links, in the order the sections have on the page. */
export const NAVIGATION_ITEMS: readonly NavigationItem[] = [
  { sectionId: SECTION_IDS.fingerprint, labelKey: "nav.fingerprint" },
  { sectionId: SECTION_IDS.how, labelKey: "nav.how" },
  { sectionId: SECTION_IDS.meaning, labelKey: "nav.meaning" },
  { sectionId: SECTION_IDS.protect, labelKey: "nav.protect" },
  { sectionId: SECTION_IDS.technical, labelKey: "nav.technical" },
  { sectionId: SECTION_IDS.furtherReading, labelKey: "nav.furtherReading" },
];
