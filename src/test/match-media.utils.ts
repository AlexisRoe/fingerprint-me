import { vi } from "vitest";

/** A fake `matchMedia` whose result can be switched during a test, like resizing the window. */
export interface FakeMatchMedia {
  /** Sets whether every query matches and notifies the listeners, like a resize would. */
  setMatches: (matches: boolean) => void;
}

/**
 * Installs a fake `window.matchMedia` (jsdom has none). Every query reports `matches` until
 * `setMatches` changes it. Restored automatically by `vi.unstubAllGlobals()`.
 */
export function installMatchMedia(matches: boolean): FakeMatchMedia {
  let current = matches;
  const listeners = new Set<() => void>();

  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() {
      return current;
    },
    media: query,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }));

  return {
    setMatches: (next) => {
      current = next;
      for (const listener of listeners) listener();
    },
  };
}
