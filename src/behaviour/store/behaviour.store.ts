import { createStore } from "zustand";
import { MAX_BEHAVIOUR_EVENTS } from "@/app/config/behaviour.config";
import { keystrokeRhythm } from "@/behaviour/services/keystroke-rhythm.service";
import type {
  KeystrokeRhythm,
  KeystrokeTiming,
  PointerSample,
} from "@/behaviour/types/behaviour.types";

/** The behaviour demo's input and the visitor's choice; in memory only. */
export interface BehaviourState {
  /** Keystroke timings of the current typing attempt (never which keys). */
  strokes: readonly KeystrokeTiming[];
  /** The previous attempt's rhythm, to compare with; `null` before a second attempt. */
  previous: KeystrokeRhythm | null;
  /** Pointer samples over the demo area. */
  samples: readonly PointerSample[];
  /** Whether the visitor ticked "include in my copied report"; off by default. */
  includeInReport: boolean;
  /** Records a keystroke; keeps the newest `MAX_BEHAVIOUR_EVENTS`. */
  addKeystroke: (stroke: KeystrokeTiming) => void;
  /** Records a pointer sample; keeps the newest `MAX_BEHAVIOUR_EVENTS`. */
  addSample: (sample: PointerSample) => void;
  /**
   * Starts a new typing attempt: the current one becomes the one to compare with (when it was long
   * enough to measure), and its timings are dropped.
   */
  nextAttempt: () => void;
  /** Forgets every keystroke, pointer sample and earlier attempt. */
  clear: () => void;
  /** Ticks or unticks "include in my copied report". */
  setIncludeInReport: (include: boolean) => void;
}

/** A behaviour store. */
export type BehaviourStore = ReturnType<typeof createBehaviourStore>;

/** The newest `MAX_BEHAVIOUR_EVENTS` items with `item` appended. */
function appendBounded<T>(items: readonly T[], item: T): T[] {
  return [...items, item].slice(-MAX_BEHAVIOUR_EVENTS);
}

/**
 * Creates the store of the opt-in behaviour demo. Never persisted and never sent: typing and pointer
 * timings stay in this page's memory until it is closed or the visitor clears them.
 *
 * @example
 * const store = createBehaviourStore();
 */
export function createBehaviourStore() {
  return createStore<BehaviourState>()((set, get) => ({
    strokes: [],
    previous: null,
    samples: [],
    includeInReport: false,
    addKeystroke: (stroke) => set({ strokes: appendBounded(get().strokes, stroke) }),
    addSample: (sample) => set({ samples: appendBounded(get().samples, sample) }),
    nextAttempt: () => {
      const rhythm = keystrokeRhythm(get().strokes);
      set({ strokes: [], previous: rhythm ?? get().previous });
    },
    clear: () => set({ strokes: [], previous: null, samples: [] }),
    setIncludeInReport: (includeInReport) => set({ includeInReport }),
  }));
}
