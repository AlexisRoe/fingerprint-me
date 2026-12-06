/**
 * The smallest valid WebAssembly module (magic number and version only). An engine that refuses it has
 * WebAssembly switched off.
 */
export const WASM_BASE_MODULE: readonly number[] = [0, 97, 115, 109, 1, 0, 0, 0];

/**
 * One tiny module per WebAssembly feature that uses that feature and nothing newer, so validating it
 * tells whether the engine supports it. The bytes are hard-coded, only validated (never compiled or
 * run) and match those of Google's `wasm-feature-detect`.
 *
 * @see https://github.com/GoogleChromeLabs/wasm-feature-detect
 */
export const WASM_FEATURE_MODULES = {
  signExtensions: [
    0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 2, 1, 0, 10, 8, 1, 6, 0, 65, 0, 192, 26, 11,
  ],
  saturatedFloatToInt: [
    0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 2, 1, 0, 10, 12, 1, 10, 0, 67, 0, 0, 0, 0,
    252, 0, 26, 11,
  ],
  multiValue: [
    0, 97, 115, 109, 1, 0, 0, 0, 1, 6, 1, 96, 0, 2, 127, 127, 3, 2, 1, 0, 10, 8, 1, 6, 0, 65, 0, 65,
    0, 11,
  ],
  referenceTypes: [
    0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 2, 1, 0, 10, 7, 1, 5, 0, 208, 112, 26, 11,
  ],
  bulkMemory: [
    0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 2, 1, 0, 5, 3, 1, 0, 1, 10, 14, 1, 12, 0, 65,
    0, 65, 0, 65, 0, 252, 10, 0, 0, 11,
  ],
  simd: [
    0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253,
    15, 253, 98, 11,
  ],
  relaxedSimd: [
    0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 15, 1, 13, 0, 65, 1, 253,
    15, 65, 2, 253, 15, 253, 128, 2, 11,
  ],
  threads: [
    0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 2, 1, 0, 5, 4, 1, 3, 1, 1, 10, 11, 1, 9, 0,
    65, 0, 254, 16, 2, 0, 26, 11,
  ],
  exceptions: [
    0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 2, 1, 0, 10, 8, 1, 6, 0, 6, 64, 25, 11, 11,
  ],
  tailCall: [0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 2, 1, 0, 10, 6, 1, 4, 0, 18, 0, 11],
  gc: [0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 95, 1, 120, 0],
  memory64: [0, 97, 115, 109, 1, 0, 0, 0, 5, 3, 1, 4, 1],
} as const satisfies Readonly<Record<string, readonly number[]>>;
