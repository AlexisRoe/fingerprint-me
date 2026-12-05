import { isLanguage } from "@/i18n/services/language-detection.service";
import { DEFAULT_SETTINGS } from "@/settings/constants/settings.constants";
import type { Settings } from "@/settings/types/settings.types";

/**
 * Validates settings read from storage, which anyone with access to the device (or a browser
 * extension) can change. Returns complete, valid settings, or `null` when the data is not an object
 * of known settings with the right types. Unknown keys are dropped; missing keys get their default.
 *
 * @example
 * parseSettings({ language: "de" }); // { language: "de" }
 * parseSettings({ language: "fr" }); // null
 */
export function parseSettings(input: unknown): Settings | null {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return null;

  const { language = DEFAULT_SETTINGS.language } = input as Record<string, unknown>;
  if (language !== null && !isLanguage(language)) return null;

  return { language };
}
