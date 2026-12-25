import type { BitsLandmark } from "@/fingerprint/types/bits-scale.types";

/**
 * How many bits single out one person in groups people can picture, smallest first. Every bit halves
 * the group, so `n` bits tell 2^n people apart: 10 bits about 1,000, 20 about a million and 33 about
 * 8.6 billion, which is everyone.
 */
export const BITS_LANDMARKS: readonly BitsLandmark[] = [
  { id: "village", bits: 10 },
  { id: "city", bits: 20 },
  { id: "world", bits: 33 },
];
