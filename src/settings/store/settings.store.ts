import { createStore } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  DEFAULT_SETTINGS,
  SETTINGS_SCHEMA_VERSION,
  SETTINGS_STORAGE_NAME,
} from "@/settings/constants/settings.constants";
import { parseSettings } from "@/settings/schema/settings.schema";
import type { SettingKey, Settings } from "@/settings/types/settings.types";
import { createSafeStorage } from "@/shared/utils/safe-storage.utils";

/** Settings state and the actions that change it. Every change is saved to localStorage. */
export interface SettingsState {
  /** The current settings, valid and complete. */
  settings: Settings;
  /** Changes one setting, e.g. saves the picked language. */
  setSetting: <K extends SettingKey>(key: K, value: Settings[K]) => void;
}

/** The part of the settings state that is saved. */
type PersistedSettings = Pick<SettingsState, "settings">;

/** A settings store with its persistence API (`store.persist`). */
export type SettingsStore = ReturnType<typeof createSettingsStore>;

/**
 * Creates the settings store, loaded from and saved to localStorage under `SETTINGS_STORAGE_NAME`.
 * Saved data is untrusted: it is validated on load, and anything invalid, unreadable or from an
 * unknown schema version falls back to `DEFAULT_SETTINGS`. Loading happens synchronously while the
 * store is created, so the first render already shows the saved settings.
 *
 * @example
 * const store = createSettingsStore();
 * store.getState().setSetting("language", "de");
 */
export function createSettingsStore() {
  return createStore<SettingsState>()(
    persist(
      (set) => ({
        settings: { ...DEFAULT_SETTINGS },
        setSetting: (key, value) =>
          set((state) => ({ settings: { ...state.settings, [key]: value } })),
      }),
      {
        name: SETTINGS_STORAGE_NAME,
        storage: createJSONStorage<PersistedSettings>(() =>
          createSafeStorage(() => globalThis.localStorage),
        ),
        version: SETTINGS_SCHEMA_VERSION,
        partialize: (state): PersistedSettings => ({ settings: state.settings }),
        // Version 1 only held the retired `showRawValues` flag, so nothing of it carries over; data of
        // any other (unknown or future) version is discarded too.
        migrate: (): PersistedSettings => ({ settings: { ...DEFAULT_SETTINGS } }),
        merge: (persisted, current) => {
          const settings = parseSettings((persisted as { settings?: unknown } | null)?.settings);
          return settings ? { ...current, settings } : current;
        },
      },
    ),
  );
}
