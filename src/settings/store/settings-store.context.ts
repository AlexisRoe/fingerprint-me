import { createContext, useContext } from "react";
import { useStore } from "zustand";
import type { SettingsState, SettingsStore } from "@/settings/store/settings.store";

/** Provides the app's settings store; `main.tsx` creates it once, tests pass their own. */
export const SettingsStoreContext = createContext<SettingsStore | null>(null);

/**
 * Reads from the settings store in context and re-renders when the selected value changes.
 * @throws {Error} when used outside a `SettingsStoreContext` provider (a wiring bug).
 */
export function useSettingsStore<T>(selector: (state: SettingsState) => T): T {
  const store = useContext(SettingsStoreContext);
  if (!store) throw new Error("SettingsStoreContext is missing.");

  return useStore(store, selector);
}
