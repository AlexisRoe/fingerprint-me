import type { BitsLandmark, BitsScaleModel } from "@/fingerprint/types/bits-scale.types";

/** `bits` as a percentage of a scale that ends at `max`; values outside stand at the nearest end. */
function positionOf(bits: number, max: number): number {
  return (Math.min(Math.max(bits, 0), max) / max) * 100;
}

/**
 * Places the visitor's identifying bits and the landmarks on a scale from 0 to `max`, and tells which
 * landmarks the bits reach. Exactly the landmark's bits are enough. `max` must be above 0.
 *
 * @example
 * placeOnScale(25, 100, [{ id: "city", bits: 20 }]);
 * // { bits: 25, max: 100, position: 25, landmarks: [{ id: "city", bits: 20, position: 20, reached: true }] }
 */
export function placeOnScale(
  bits: number,
  max: number,
  landmarks: readonly BitsLandmark[],
): BitsScaleModel {
  return {
    bits,
    max,
    position: positionOf(bits, max),
    landmarks: landmarks.map((landmark) => ({
      ...landmark,
      position: positionOf(landmark.bits, max),
      reached: bits >= landmark.bits,
    })),
  };
}
