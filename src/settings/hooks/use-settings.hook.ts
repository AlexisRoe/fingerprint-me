import { useSettingsStore } from "@/settings/store/settings-store.context";
import type { SettingKey, Settings } from "@/settings/types/settings.types";

/** What {@link useSettings} returns. */
export interface UseSettingsReturn {
  /** The current settings; they survive a reload. */
  settings: Settings;
  /** Changes one setting and saves it on this device. */
  setSetting: <K extends SettingKey>(key: K, value: Settings[K]) => void;
}

/**
 * The visitor's settings and the way to change them, for any component under the app's
 * `SettingsStoreContext`.
 *
 * @example
 * const { settings, setSetting } = useSettings();
 * setSetting("showRawValues", !settings.showRawValues);
 */
export function useSettings(): UseSettingsReturn {
  const settings = useSettingsStore((state) => state.settings);
  const setSetting = useSettingsStore((state) => state.setSetting);

  return { settings, setSetting };
}
