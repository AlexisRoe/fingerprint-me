import { DEFAULT_SETTINGS } from "@/settings/constants/settings.constants";
import type { Settings } from "@/settings/types/settings.types";

/**
 * Validates settings read from storage, which anyone with access to the device (or a browser
 * extension) can change. Returns complete, valid settings, or `null` when the data is not an object
 * of known settings with the right types. Unknown keys are dropped; missing keys get their default.
 *
 * @example
 * parseSettings({ showRawValues: true }); // { showRawValues: true }
 * parseSettings({ showRawValues: "yes" }); // null
 */
export function parseSettings(input: unknown): Settings | null {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return null;

  const { showRawValues = DEFAULT_SETTINGS.showRawValues } = input as Record<string, unknown>;
  if (typeof showRawValues !== "boolean") return null;

  return { showRawValues };
}
