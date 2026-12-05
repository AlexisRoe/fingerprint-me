import type { Language } from "@/i18n/types/language.types";

/** The visitor's display preferences; kept on their device only. */
export interface Settings {
  /**
   * The interface language the visitor picked, or `null` while they never picked one (the browser's
   * languages decide then, on every visit).
   */
  language: Language | null;
}

/** The name of one setting, e.g. `"language"`. */
export type SettingKey = keyof Settings;
