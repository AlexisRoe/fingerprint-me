import type { StateStorage } from "zustand/middleware";

/**
 * Wraps a Web Storage area (e.g. `localStorage`) for zustand's `persist` so that a blocked or full
 * storage never breaks the app: reads that fail return `null` (the store keeps its defaults), writes
 * and removals that fail are dropped silently. Use it for every persisted store.
 *
 * @param getStorage Called on every access, so a storage that is unavailable at start-up (e.g.
 *   disabled cookies) does not throw at import time.
 * @example
 * persist(initializer, { name: "fpm-settings", storage: createJSONStorage(() => createSafeStorage(() => localStorage)) })
 */
export function createSafeStorage(getStorage: () => Storage): StateStorage {
  return {
    getItem: (name) => {
      try {
        return getStorage().getItem(name);
      } catch {
        return null;
      }
    },
    setItem: (name, value) => {
      try {
        getStorage().setItem(name, value);
      } catch {
        // Quota exceeded or storage blocked: the setting still applies for this visit.
      }
    },
    removeItem: (name) => {
      try {
        getStorage().removeItem(name);
      } catch {
        // Nothing to clean up when the storage cannot be reached.
      }
    },
  };
}
