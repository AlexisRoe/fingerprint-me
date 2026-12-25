/** A group of people that a number of bits is enough to single out one person in. */
export interface BitsLandmark {
  /** Which group; also the key of its text under `card.landmarks`. */
  id: "village" | "city" | "world";
  /** Bits needed to tell everyone in the group apart. */
  bits: number;
}

/** A landmark as the scale shows it. */
export interface PlacedLandmark extends BitsLandmark {
  /** Distance from the start of the scale, in percent of its length (0-100). */
  position: number;
  /** Whether the visitor's bits are enough for this group. */
  reached: boolean;
}

/** The visitor's identifying bits on a scale with landmarks. */
export interface BitsScaleModel {
  /** The visitor's bits, as estimated; may lie beyond the end of the scale. */
  bits: number;
  /** Bits at the end of the scale. */
  max: number;
  /** Where the visitor stands, in percent of the scale's length (0-100). */
  position: number;
  /** The landmarks, smallest group first. */
  landmarks: readonly PlacedLandmark[];
}
