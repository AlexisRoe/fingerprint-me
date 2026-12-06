import { createContext, useContext } from "react";
import { useStore } from "zustand";
import type { BehaviourState, BehaviourStore } from "@/behaviour/store/behaviour.store";

/** Provides the behaviour demo's store; `main.tsx` creates it once, tests pass their own. */
export const BehaviourStoreContext = createContext<BehaviourStore | null>(null);

/**
 * The behaviour store in context, for actions that need `getState()`.
 * @throws {Error} when used outside a `BehaviourStoreContext` provider (a wiring bug).
 */
export function useBehaviourStoreApi(): BehaviourStore {
  const store = useContext(BehaviourStoreContext);
  if (!store) throw new Error("BehaviourStoreContext is missing.");
  return store;
}

/**
 * Reads from the behaviour store in context and re-renders when the selected value changes.
 * @throws {Error} when used outside a `BehaviourStoreContext` provider (a wiring bug).
 */
export function useBehaviourStore<T>(selector: (state: BehaviourState) => T): T {
  return useStore(useBehaviourStoreApi(), selector);
}
