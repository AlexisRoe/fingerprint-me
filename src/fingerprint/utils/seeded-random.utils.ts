/**
 * A repeatable random number generator: the same seed always gives the same sequence of numbers in
 * `[0, 1)`. Used to turn a fingerprint ID into a drawing; not suitable for anything secret.
 * Seeds are hashed with FNV-1a, numbers come from mulberry32.
 *
 * @example
 * const random = createSeededRandom("a3f91c07e2b4");
 * random(); // 0.42… (always the same for this seed)
 */
export function createSeededRandom(seed: string): () => number {
  let state = 0x811c9dc5;
  for (let index = 0; index < seed.length; index += 1) {
    state ^= seed.charCodeAt(index);
    state = Math.imul(state, 0x01000193);
  }

  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
