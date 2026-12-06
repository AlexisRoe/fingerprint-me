import {
  MIN_POINTER_SAMPLES,
  MIN_STROKE_PX,
  POINTER_PAUSE_MS,
} from "@/app/config/behaviour.config";
import { MAX_EVENT_TIME_MS } from "@/behaviour/constants/behaviour.constants";
import { median, spreadOf } from "@/behaviour/services/behaviour-stats.service";
import type {
  PointerDynamics,
  PointerFigures,
  PointerSample,
} from "@/behaviour/types/behaviour.types";

/** Whether a sample has finite coordinates and a plausible time. */
function isValid({ x, y, t }: PointerSample): boolean {
  return (
    Number.isFinite(x) &&
    Number.isFinite(y) &&
    Number.isFinite(t) &&
    t >= 0 &&
    t <= MAX_EVENT_TIME_MS
  );
}

/**
 * How a pointer (mouse, pen or finger) moved over the demo area: median speed and how much it
 * varies, how straight the longer strokes are, and how many steps took no time (synthetic moves
 * jump without time passing). Strokes split at pauses longer than `POINTER_PAUSE_MS`. Drops broken
 * samples (non-finite, negative or huge, or going back in time). `null` with fewer than
 * `MIN_POINTER_SAMPLES` usable samples.
 *
 * @example
 * pointerDynamics(samples); // { samples: 84, speed: 0.62, speedVariation: 0.41, straightness: 0.93, … }
 */
export function pointerDynamics(samples: readonly PointerSample[]): PointerDynamics | null {
  const valid: PointerSample[] = [];
  for (const sample of samples) {
    const last = valid.at(-1);
    if (isValid(sample) && (!last || sample.t >= last.t)) valid.push(sample);
  }
  if (valid.length < MIN_POINTER_SAMPLES) return null;

  const speeds: number[] = [];
  const straightness: number[] = [];
  let moving = 0;
  let instant = 0;
  let strokeStart = valid[0] as PointerSample;
  let strokePath = 0;
  const endStroke = (end: PointerSample) => {
    if (strokePath >= MIN_STROKE_PX) {
      straightness.push(Math.hypot(end.x - strokeStart.x, end.y - strokeStart.y) / strokePath);
    }
  };

  for (let index = 1; index < valid.length; index += 1) {
    const previous = valid[index - 1] as PointerSample;
    const current = valid[index] as PointerSample;
    const elapsed = current.t - previous.t;
    const distance = Math.hypot(current.x - previous.x, current.y - previous.y);
    if (elapsed > POINTER_PAUSE_MS) {
      endStroke(previous);
      strokeStart = current;
      strokePath = 0;
      continue;
    }
    strokePath += distance;
    if (distance === 0) continue;
    moving += 1;
    if (elapsed === 0) instant += 1;
    else speeds.push(distance / elapsed);
  }
  endStroke(valid.at(-1) as PointerSample);

  const speed = spreadOf(speeds);
  const hasSpeed = speeds.length > 0 && speed.median > 0;
  return {
    samples: valid.length,
    speed: hasSpeed ? Math.round(median(speeds) * 1000) / 1000 : null,
    speedVariation: hasSpeed
      ? Math.round((spreadOf(speeds).spread / median(speeds)) * 100) / 100
      : null,
    straightness:
      straightness.length > 0 ? Math.round(Math.min(1, median(straightness)) * 1000) / 1000 : null,
    instantShare: moving > 0 ? Math.round((instant / moving) * 100) / 100 : 0,
  };
}

/** A share (0–1) in whole percent, or `null`. */
function percent(share: number | null): number | null {
  return share === null ? null : Math.round(share * 100);
}

/**
 * The pointer movement in the units the page shows: pixels per second and whole percent.
 *
 * @example
 * pointerFigures(dynamics); // { speedPerSecond: 620, variationPercent: 41, straightPercent: 93, instantPercent: 0 }
 */
export function pointerFigures(dynamics: PointerDynamics): PointerFigures {
  return {
    speedPerSecond: dynamics.speed === null ? null : Math.round(dynamics.speed * 1000),
    variationPercent: percent(dynamics.speedVariation),
    straightPercent: percent(dynamics.straightness),
    instantPercent: percent(dynamics.instantShare) ?? 0,
  };
}
