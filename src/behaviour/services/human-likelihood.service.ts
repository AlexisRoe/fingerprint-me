import {
  CONSTANT_SPEED_VARIATION,
  INSTANT_DWELL_MS,
  INSTANT_MOVE_SHARE,
  REGULAR_FLIGHT_SPREAD_MS,
  STRAIGHT_STROKE_RATIO,
} from "@/app/config/behaviour.config";
import type {
  BehaviourReason,
  HumanLikelihood,
  KeystrokeRhythm,
  PointerDynamics,
} from "@/behaviour/types/behaviour.types";

/**
 * A simple, explainable guess whether the input came from a person or a script, the way bot
 * detection uses behaviour: keys pressed and released in the same instant, a fixed delay between
 * keys, ruler-straight strokes, timeless pointer jumps and machine-constant speed point to
 * automation. Varied typing and curved strokes point to a person. Any automation reason wins;
 * `unsure` until there is enough input. A heuristic for the demo, not proof.
 *
 * @example
 * humanLikelihood(rhythm, dynamics); // { verdict: "human", reasons: ["variedTyping", "curvedStrokes"] }
 */
export function humanLikelihood(
  typing: KeystrokeRhythm | null,
  pointer: PointerDynamics | null,
): HumanLikelihood {
  const automation: BehaviourReason[] = [];
  const human: BehaviourReason[] = [];

  if (typing) {
    if (typing.dwell.median < INSTANT_DWELL_MS) automation.push("instantKeys");
    if (typing.flight.spread < REGULAR_FLIGHT_SPREAD_MS) automation.push("regularTyping");
    if (automation.length === 0) human.push("variedTyping");
  }
  if (pointer) {
    if (pointer.instantShare > INSTANT_MOVE_SHARE) automation.push("instantMoves");
    if (pointer.straightness !== null && pointer.straightness > STRAIGHT_STROKE_RATIO) {
      automation.push("straightStrokes");
    } else if (pointer.straightness !== null) {
      human.push("curvedStrokes");
    }
    if (pointer.speedVariation !== null && pointer.speedVariation < CONSTANT_SPEED_VARIATION) {
      automation.push("constantSpeed");
    }
  }

  if (automation.length > 0) return { verdict: "automated", reasons: automation };
  if (human.length > 0) return { verdict: "human", reasons: human };
  return { verdict: "unsure", reasons: [] };
}
