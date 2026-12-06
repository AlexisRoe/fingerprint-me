import type { KeyboardEvent, PointerEvent } from "react";
import { useCallback, useMemo, useRef, useState } from "react";
import { MIN_KEYSTROKES, MIN_POINTER_SAMPLES } from "@/app/config/behaviour.config";
import { humanLikelihood } from "@/behaviour/services/human-likelihood.service";
import { compareRhythms, keystrokeRhythm } from "@/behaviour/services/keystroke-rhythm.service";
import { pointerDynamics, pointerFigures } from "@/behaviour/services/pointer-dynamics.service";
import { useBehaviourStore, useBehaviourStoreApi } from "@/behaviour/store/behaviour-store.context";
import type {
  HumanLikelihood,
  KeystrokeRhythm,
  PointerDynamics,
  PointerFigures,
} from "@/behaviour/types/behaviour.types";

/** Event handlers for the typing field. */
export interface BehaviourFieldHandlers {
  /** Notes when a key went down. */
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  /** Records the keystroke's timing when the key comes up. */
  onKeyUp: (event: KeyboardEvent<HTMLElement>) => void;
  /** Forgets keys still held when the field loses focus. */
  onBlur: () => void;
}

/** Event handlers for the pointer area. */
export interface BehaviourAreaHandlers {
  /** Records where and when the pointer moved inside the area. */
  onPointerMove: (event: PointerEvent<HTMLElement>) => void;
}

/** What {@link useBehaviourDemo} returns. */
export interface UseBehaviourDemoReturn {
  /** Handlers to spread on the typing field; the only place keys are listened to. */
  fieldHandlers: BehaviourFieldHandlers;
  /** Handlers to spread on the pointer area; the only place the pointer is followed. */
  areaHandlers: BehaviourAreaHandlers;
  /** Counts typing attempts; use as the field's `key`, so a new attempt starts with an empty field. */
  attempt: number;
  /** Keystrokes measured in this attempt. */
  keys: number;
  /** Keystrokes needed before the rhythm shows. */
  keysNeeded: number;
  /** Pointer samples measured. */
  samples: number;
  /** Pointer samples needed before the movement is described. */
  samplesNeeded: number;
  /** This attempt's rhythm; `null` until enough keys. */
  rhythm: KeystrokeRhythm | null;
  /** The previous attempt's rhythm; `null` before a second attempt. */
  previous: KeystrokeRhythm | null;
  /** How alike this and the previous attempt are, in whole percent; `null` without both. */
  alikePercent: number | null;
  /** How the pointer moved; `null` until enough samples. */
  pointer: PointerDynamics | null;
  /** The same in the units the page shows; `null` until enough samples. */
  pointerFigures: PointerFigures | null;
  /** Person or script, with reasons. */
  likelihood: HumanLikelihood;
  /** Whether the demo's result goes into the copied report. */
  includeInReport: boolean;
  /** Ticks or unticks "include in my copied report". */
  setIncludeInReport: (include: boolean) => void;
  /** Starts another typing attempt to compare with this one. */
  nextAttempt: () => void;
  /** Forgets every measurement. */
  clear: () => void;
}

/**
 * The opt-in behaviour demo: listens only on the typing field and the pointer area it hands out
 * handlers for (no global listeners; nothing happens until the visitor types or moves there), keeps
 * key timings but never which keys, and describes the typing rhythm, the pointer movement and whether
 * they look human. Times come from `performance.now()` as each event arrives (the same clock in every
 * browser). Repeated attempts are compared: similar, never identical. In memory only; nothing
 * is sent, and the copied report includes it only when the visitor ticks the box.
 *
 * @example
 * const demo = useBehaviourDemo();
 * <input key={demo.attempt} {...demo.fieldHandlers} />
 */
export function useBehaviourDemo(): UseBehaviourDemoReturn {
  const store = useBehaviourStoreApi();
  const strokes = useBehaviourStore((state) => state.strokes);
  const samples = useBehaviourStore((state) => state.samples);
  const previous = useBehaviourStore((state) => state.previous);
  const includeInReport = useBehaviourStore((state) => state.includeInReport);
  const setIncludeInReport = useBehaviourStore((state) => state.setIncludeInReport);
  const [attempt, setAttempt] = useState(0);
  // Keys held right now: their code only pairs press and release, and is dropped at once.
  const held = useRef(new Map<string, number>());

  const fieldHandlers = useMemo<BehaviourFieldHandlers>(
    () => ({
      onKeyDown: (event) => {
        // Auto-repeat and input-method composition are not typing rhythm.
        if (event.repeat || event.nativeEvent.isComposing) return;
        held.current.set(event.code, performance.now());
      },
      onKeyUp: (event) => {
        const down = held.current.get(event.code);
        held.current.delete(event.code);
        if (down === undefined || event.nativeEvent.isComposing) return;
        store.getState().addKeystroke({ down, up: performance.now() });
      },
      onBlur: () => held.current.clear(),
    }),
    [store],
  );

  const areaHandlers = useMemo<BehaviourAreaHandlers>(
    () => ({
      onPointerMove: (event) => {
        const box = event.currentTarget.getBoundingClientRect();
        store.getState().addSample({
          x: event.clientX - box.left,
          y: event.clientY - box.top,
          t: performance.now(),
        });
      },
    }),
    [store],
  );

  const rhythm = useMemo(() => keystrokeRhythm(strokes), [strokes]);
  const pointer = useMemo(() => pointerDynamics(samples), [samples]);
  const likelihood = useMemo(() => humanLikelihood(rhythm, pointer), [rhythm, pointer]);

  const nextAttempt = useCallback(() => {
    held.current.clear();
    store.getState().nextAttempt();
    setAttempt((count) => count + 1);
  }, [store]);

  const clear = useCallback(() => {
    held.current.clear();
    store.getState().clear();
    setAttempt((count) => count + 1);
  }, [store]);

  return {
    fieldHandlers,
    areaHandlers,
    attempt,
    keys: strokes.length,
    keysNeeded: MIN_KEYSTROKES,
    samples: samples.length,
    samplesNeeded: MIN_POINTER_SAMPLES,
    rhythm,
    previous,
    alikePercent: rhythm && previous ? Math.round(compareRhythms(rhythm, previous) * 100) : null,
    pointer,
    pointerFigures: pointer ? pointerFigures(pointer) : null,
    likelihood,
    includeInReport,
    setIncludeInReport,
    nextAttempt,
    clear,
  };
}
