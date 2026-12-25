import { useMemo } from "react";
import { BITS_LANDMARKS } from "@/fingerprint/constants/bits-landmarks.constants";
import { useFingerprint } from "@/fingerprint/hooks/use-fingerprint.hook";
import { placeOnScale } from "@/fingerprint/services/bits-scale.service";
import type { BitsScaleModel } from "@/fingerprint/types/bits-scale.types";

/** What {@link useBitsScale} returns. */
export interface UseBitsScaleReturn {
  /** Whether the browser is still being read; the scale then stands at 0. */
  reading: boolean;
  /** The visitor and the landmarks on the scale. */
  scale: BitsScaleModel;
}

/**
 * Where the visitor's identifying bits stand between "nobody" and "everyone on Earth", for the scale
 * in the ID card.
 *
 * @example
 * const { reading, scale } = useBitsScale();
 */
export function useBitsScale(): UseBitsScaleReturn {
  const { status, bits, maxBits } = useFingerprint();
  const reading = status !== "done";
  const scale = useMemo(
    () => placeOnScale(reading ? 0 : bits, maxBits, BITS_LANDMARKS),
    [reading, bits, maxBits],
  );

  return { reading, scale };
}
