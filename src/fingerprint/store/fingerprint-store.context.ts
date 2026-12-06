import { createContext, useContext } from "react";
import { useStore } from "zustand";
import type { FingerprintState, FingerprintStore } from "@/fingerprint/store/fingerprint.store";

/** Provides the page's fingerprint store; `main.tsx` creates it once, tests pass their own. */
export const FingerprintStoreContext = createContext<FingerprintStore | null>(null);

/**
 * The fingerprint store in context, for actions that need `getState()`.
 * @throws {Error} when used outside a `FingerprintStoreContext` provider (a wiring bug).
 */
export function useFingerprintStoreApi(): FingerprintStore {
  const store = useContext(FingerprintStoreContext);
  if (!store) throw new Error("FingerprintStoreContext is missing.");
  return store;
}

/**
 * Reads from the fingerprint store in context and re-renders when the selected value changes.
 * @throws {Error} when used outside a `FingerprintStoreContext` provider (a wiring bug).
 */
export function useFingerprintStore<T>(selector: (state: FingerprintState) => T): T {
  return useStore(useFingerprintStoreApi(), selector);
}
