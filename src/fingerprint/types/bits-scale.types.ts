/** A group of people that a number of bits is enough to single out one person in. */
export interface BitsLandmark {
  /** Which group; also the key of its texts under `card.landmarks`. */
  id: 'village' | 'city' | 'world'
  /** Bits needed to tell everyone in the group apart. */
  bits: number
}
