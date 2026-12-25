import {
  DRAWING_ACCENT_RIDGES,
  DRAWING_POINTS_PER_RIDGE,
  DRAWING_RADIUS,
  DRAWING_RIDGES,
  DRAWING_TIP,
} from "@/fingerprint/constants/fingerprint-drawing.constants";
import type { DrawingStroke } from "@/fingerprint/types/fingerprint.types";
import { createSeededRandom } from "@/fingerprint/utils/seeded-random.utils";

/** Indexes of the accent ridges: distinct, picked from the middle and outer ridges. */
function pickAccents(random: () => number): Set<number> {
  const accents = new Set<number>();
  const first = Math.floor(DRAWING_RIDGES / 4);
  while (accents.size < DRAWING_ACCENT_RIDGES) {
    accents.add(first + Math.floor(random() * (DRAWING_RIDGES - first)));
  }
  return accents;
}

/** A point of a ridge in drawing units. */
interface RidgePoint {
  /** Distance from the left edge. */
  x: number;
  /** Distance from the top edge. */
  y: number;
}

/** A coordinate with one decimal at most, which is finer than anyone can see. */
const rounded = (value: number): number => Math.round(value * 10) / 10;

/** A point as SVG path coordinates. */
const coordinates = ({ x, y }: RidgePoint): string => `${rounded(x)} ${rounded(y)}`;

/**
 * An SVG path that runs from the first to the last point as one smooth curve, without corners at the
 * points between them; needs at least three points.
 */
function smoothPath(points: readonly RidgePoint[]): string {
  const [first, ...rest] = points;
  const last = rest.pop();
  if (!first || !last) return "";
  const curves = rest.map((point, index) => {
    const next = rest[index + 1];
    const end = next ? { x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 } : last;
    return `Q ${coordinates(point)} ${coordinates(end)}`;
  });
  return `M ${coordinates(first)} ${curves.join(" ")}`;
}

/**
 * Draws a fingerprint that belongs to one ID: ridge lines as open, smooth, slightly wobbly arcs
 * around the fingertip's centre, a few in the accent colour. The same ID always gives the same
 * drawing, and different IDs give visibly different ones, so visitors can recognise "their" print.
 * Coordinates have one decimal at most and lie in the 260 × 300 drawing space; lines may run past the
 * fingertip outline, which the component clips.
 *
 * @example
 * drawFingerprint("a3f91c07e2b4"); // [{ path: "M 123 162 Q …", accent: false }, …]
 */
export function drawFingerprint(id: string): DrawingStroke[] {
  const random = createSeededRandom(id);
  const accents = pickAccents(random);
  const aspect = DRAWING_TIP.rx / DRAWING_TIP.ry;

  return Array.from({ length: DRAWING_RIDGES }, (_, ridge) => {
    const radius = DRAWING_RADIUS.inner + ridge * DRAWING_RADIUS.step;
    const centreX = DRAWING_TIP.cx + (random() - 0.5) * 8;
    const centreY = DRAWING_TIP.cy + (random() - 0.5) * 8;
    const start = random() * Math.PI * 2;
    const span = Math.PI * (0.8 + random());
    const wobble = 1 + ridge / 6;

    const points = Array.from({ length: DRAWING_POINTS_PER_RIDGE }, (_, index) => {
      const angle = start + (span * index) / (DRAWING_POINTS_PER_RIDGE - 1);
      const r = radius + (random() - 0.5) * wobble;
      return { x: centreX + Math.cos(angle) * r * aspect, y: centreY + Math.sin(angle) * r };
    });

    return { path: smoothPath(points), accent: accents.has(ridge) };
  });
}
