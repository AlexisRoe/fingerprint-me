import { useMemo } from "react";
import { humanLikelihood } from "@/behaviour/services/human-likelihood.service";
import { compareRhythms, keystrokeRhythm } from "@/behaviour/services/keystroke-rhythm.service";
import { pointerDynamics } from "@/behaviour/services/pointer-dynamics.service";
import { useBehaviourStore } from "@/behaviour/store/behaviour-store.context";
import type { BehaviourReport } from "@/behaviour/types/behaviour.types";

/**
 * The behaviour demo's result for the copied report, or `null` unless the visitor ticked "include in
 * my copied report" (off by default). Only derived numbers: no keystroke or pointer events, and
 * never which keys.
 *
 * @example
 * const behaviour = useBehaviourReport(); // null unless opted in
 */
export function useBehaviourReport(): BehaviourReport | null {
  const includeInReport = useBehaviourStore((state) => state.includeInReport);
  const strokes = useBehaviourStore((state) => state.strokes);
  const samples = useBehaviourStore((state) => state.samples);
  const previous = useBehaviourStore((state) => state.previous);

  return useMemo(() => {
    if (!includeInReport) return null;
    const typing = keystrokeRhythm(strokes);
    const pointer = pointerDynamics(samples);
    return {
      typing,
      previousTyping: previous,
      attemptsAlike: typing && previous ? compareRhythms(typing, previous) : null,
      pointer,
      likelihood: humanLikelihood(typing, pointer),
    };
  }, [includeInReport, strokes, samples, previous]);
}
