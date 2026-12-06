/**
 * The test shader: every invocation adds 1 to a counter `iterations` times, spread over `slots`
 * counters. Few slots means many invocations fight over the same memory (atomic contention), which
 * each GPU schedules in its own way; that is what the timing shape captures (cf. AtomicIncrement).
 */
export const GPU_TIMING_SHADER = /* wgsl */ `
struct Params { iterations: u32, slots: u32 }
@group(0) @binding(0) var<storage, read_write> counters: array<atomic<u32>>;
@group(0) @binding(1) var<uniform> params: Params;

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3<u32>) {
  for (var i = 0u; i < params.iterations; i++) {
    atomicAdd(&counters[(id.x + i) % params.slots], 1u);
  }
}
`;

/** Entry function of {@link GPU_TIMING_SHADER}. */
export const GPU_TIMING_ENTRY_POINT = "main";

/** Contention levels: how many counters the invocations share, from all on one to widely spread. */
export const GPU_TIMING_SLOTS = [1, 2, 4, 8, 16, 32, 64, 256] as const;

/** Atomic additions per invocation. */
export const GPU_TIMING_ITERATIONS = 64;

/** Workgroups per dispatch (of 64 invocations each). */
export const GPU_TIMING_WORKGROUPS = 64;

/** Bytes per counter (`u32`). */
export const GPU_COUNTER_BYTES = 4;

/** Bytes of the uniform `Params` (two `u32`, padded to 16 as uniforms require). */
export const GPU_PARAMS_BYTES = 16;

/** `GPUBufferUsage` flags the test needs (the global is missing where WebGPU is). */
export const GPU_BUFFER_USAGE = { STORAGE: 0x80, UNIFORM: 0x40, COPY_DST: 0x08 } as const;

/** Adapter names of software renderers (SwiftShader, llvmpipe, WARP, Microsoft Basic Render). */
export const SOFTWARE_RENDERER_PATTERN =
  /swiftshader|llvmpipe|lavapipe|warp|basic render|software/i;

/** Decimal places of the timing ratios a signature is built from (coarse, so noise matters less). */
export const GPU_SIGNATURE_PRECISION = 1;

/** Hex characters of a timing signature. */
export const GPU_SIGNATURE_LENGTH = 12;
