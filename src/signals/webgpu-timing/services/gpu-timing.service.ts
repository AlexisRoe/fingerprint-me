import {
  GPU_TIMING_BUDGET_MS,
  GPU_TIMING_REPEATS,
  GPU_TIMING_RUNS,
} from "@/app/config/fingerprint.config";
import {
  GPU_BUFFER_USAGE,
  GPU_COUNTER_BYTES,
  GPU_PARAMS_BYTES,
  GPU_SIGNATURE_LENGTH,
  GPU_SIGNATURE_PRECISION,
  GPU_TIMING_ENTRY_POINT,
  GPU_TIMING_ITERATIONS,
  GPU_TIMING_SHADER,
  GPU_TIMING_SLOTS,
  GPU_TIMING_WORKGROUPS,
  SOFTWARE_RENDERER_PATTERN,
} from "@/signals/webgpu-timing/constants/gpu-timing.constants";
import type {
  GpuDeviceLike,
  GpuLike,
  GpuTimingAdapterInfo,
  GpuTimingNotRun,
  GpuTimingOk,
  GpuTimingResult,
  GpuTimingSize,
  GpuTimingSummary,
} from "@/signals/webgpu-timing/types/gpu-timing.types";

/** Options of {@link runGpuTiming}; every field has a default from `fingerprint.config.ts`. */
export interface GpuTimingOptions {
  /** Stops the test; it then resolves `cancelled`. */
  signal?: AbortSignal;
  /** Clock in milliseconds; `performance.now` by default. */
  now?: () => number;
  /** Longest the whole test may take, in milliseconds. */
  budgetMs?: number;
  /** Measured dispatches per contention level and run. */
  repeats?: number;
  /** How many times the whole test runs. */
  runs?: number;
}

/** Why a running test stopped early. */
type Interruption = Exclude<GpuTimingNotRun["status"], "unsupported" | "blocked">;

/** Thrown inside the test to stop it; carries the status to resolve with. */
class GpuTimingInterrupted extends Error {
  /** The status the test resolves with. */
  readonly status: Interruption;

  constructor(status: Interruption) {
    super(status);
    this.status = status;
  }
}

/**
 * The median of the values; 0 for none.
 *
 * @example
 * median([3, 1, 2]); // 2
 */
export function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2
    : (sorted[middle] ?? 0);
}

/** The vector scaled so its largest value is 1 (all zeros stay zeros): its shape, not its speed. */
function shape(vector: readonly number[]): number[] {
  const largest = Math.max(0, ...vector);
  return vector.map((value) => (largest > 0 ? value / largest : 0));
}

/**
 * A short, deterministic name for a timing vector's shape (12 hex characters). Only the ratios
 * between contention levels count, coarsely rounded, so the same GPU at another speed (e.g. warm or
 * busy) can still give the same signature, while a GPU that schedules differently does not.
 *
 * @example
 * timingSignature([4, 2, 1]) === timingSignature([8, 4, 2]); // true
 */
export function timingSignature(vector: readonly number[]): string {
  const text = shape(vector)
    .map((ratio) => ratio.toFixed(GPU_SIGNATURE_PRECISION))
    .join(",");
  // cyrb53: a fast 53-bit string hash; not for security, only to name a shape.
  let first = 0xdeadbeef;
  let second = 0x41c6ce57;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    first = Math.imul(first ^ code, 2654435761);
    second = Math.imul(second ^ code, 1597334677);
  }
  first =
    Math.imul(first ^ (first >>> 16), 2246822507) ^ Math.imul(second ^ (second >>> 13), 3266489909);
  second =
    Math.imul(second ^ (second >>> 16), 2246822507) ^ Math.imul(first ^ (first >>> 13), 3266489909);
  const hash = 4294967296 * (2097151 & second) + (first >>> 0);
  return hash.toString(16).padStart(GPU_SIGNATURE_LENGTH, "0").slice(-GPU_SIGNATURE_LENGTH);
}

/**
 * How alike the timing shapes of several runs are, from 0 (opposite) to 1 (identical), rounded to two
 * decimals: the least alike run compared with the first. One run or none count as 1.
 *
 * @example
 * runSimilarity([[4, 2, 1], [8, 4, 2]]); // 1
 */
export function runSimilarity(runs: readonly (readonly number[])[]): number {
  const [first, ...others] = runs.map(shape);
  if (!first) return 1;
  let least = 1;
  for (const other of others) {
    const distance =
      first.reduce((sum, value, index) => sum + Math.abs(value - (other[index] ?? 0)), 0) /
      Math.max(1, first.length);
    least = Math.min(least, 1 - distance);
  }
  return Math.round(Math.max(0, least) * 100) / 100;
}

/**
 * Whether the adapter says it renders in software: a fallback adapter, or a vendor or architecture
 * naming a software renderer (SwiftShader, llvmpipe, WARP). Virtual machines and headless browsers
 * usually have one.
 *
 * @example
 * isSoftwareAdapter({ vendor: "google", architecture: "swiftshader" }, false); // true
 */
export function isSoftwareAdapter(
  info: GpuTimingAdapterInfo | undefined,
  fallback: boolean | undefined,
): boolean {
  if (fallback === true) return true;
  return SOFTWARE_RENDERER_PATTERN.test(`${info?.vendor ?? ""} ${info?.architecture ?? ""}`);
}

/** Sets up the shader once and returns a function that times one dispatch at a contention level. */
function createBench(
  device: GpuDeviceLike,
  now: () => number,
  guard: <T>(work: Promise<T>) => Promise<T>,
) {
  const counters = device.createBuffer({
    size: Math.max(...GPU_TIMING_SLOTS) * GPU_COUNTER_BYTES,
    usage: GPU_BUFFER_USAGE.STORAGE,
  });
  const params = device.createBuffer({
    size: GPU_PARAMS_BYTES,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST,
  });
  const pipeline = device.createComputePipeline({
    layout: "auto",
    compute: {
      module: device.createShaderModule({ code: GPU_TIMING_SHADER }),
      entryPoint: GPU_TIMING_ENTRY_POINT,
    },
  });
  const bindGroup = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: { buffer: counters } },
      { binding: 1, resource: { buffer: params } },
    ],
  });

  return async (slots: number): Promise<number> => {
    device.queue.writeBuffer(params, 0, new Uint32Array([GPU_TIMING_ITERATIONS, slots, 0, 0]));
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginComputePass();
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.dispatchWorkgroups(GPU_TIMING_WORKGROUPS);
    pass.end();
    const start = now();
    device.queue.submit([encoder.finish()]);
    await guard(device.queue.onSubmittedWorkDone());
    return now() - start;
  };
}

/**
 * The opt-in WebGPU compute-timing test (cf. DrawnApart, LockedApart, AtomicIncrement): runs a small
 * atomic-counter shader at several contention levels, times each dispatch, and names the resulting
 * timing shape. Runs it several times to show how stable (or not) such signatures are. Only start
 * it on an explicit request: it keeps the GPU busy for up to `budgetMs`.
 *
 * Resolves (never rejects) to `ok` with the timing vectors, `unsupported` without WebGPU or an
 * adapter, `blocked` when the adapter or device is refused, `failed` when the device is lost or the
 * GPU errs, `timeout` when the budget runs out, and `cancelled` when `signal` aborts. The device is
 * always destroyed afterwards. Nothing leaves the browser.
 *
 * @example
 * const controller = new AbortController();
 * const result = await runGpuTiming(navigator.gpu, { signal: controller.signal });
 */
export async function runGpuTiming(
  gpu: GpuLike | undefined,
  options: GpuTimingOptions = {},
): Promise<GpuTimingResult> {
  const now = options.now ?? (() => performance.now());
  const repeats = options.repeats ?? GPU_TIMING_REPEATS;
  const runCount = options.runs ?? GPU_TIMING_RUNS;
  const { signal } = options;
  if (signal?.aborted) return { status: "cancelled" };
  if (!gpu) return { status: "unsupported" };

  let stop: (status: Interruption) => void = () => {};
  const interrupted = new Promise<Interruption>((resolve) => {
    stop = resolve;
  });
  const timer = setTimeout(() => stop("timeout"), options.budgetMs ?? GPU_TIMING_BUDGET_MS);
  const onAbort = () => stop("cancelled");
  signal?.addEventListener("abort", onAbort);
  let stopped: Interruption | null = null;
  void interrupted.then((status) => {
    stopped = status;
  });
  const guard = async <T>(work: Promise<T>): Promise<T> => {
    const outcome = await Promise.race([
      work.then((value) => ({ value })),
      interrupted.then((status) => ({ status })),
    ]);
    if ("status" in outcome) throw new GpuTimingInterrupted(outcome.status);
    return outcome.value;
  };

  let device: GpuDeviceLike | null = null;
  try {
    let adapter: Awaited<ReturnType<GpuLike["requestAdapter"]>>;
    try {
      adapter = await guard(gpu.requestAdapter());
      if (!adapter) return { status: "unsupported" };
      device = await guard(adapter.requestDevice());
    } catch (error) {
      if (error instanceof GpuTimingInterrupted) throw error;
      return { status: "blocked" };
    }
    void device.lost.then(() => stop("failed"));

    const bench = createBench(device, now, guard);
    const runs: number[][] = [];
    for (let run = 0; run < runCount; run += 1) {
      const vector: number[] = [];
      for (const slots of GPU_TIMING_SLOTS) {
        const times: number[] = [];
        // The first dispatch per level warms caches and clocks up and is not measured.
        for (let repeat = 0; repeat <= repeats; repeat += 1) {
          if (stopped) throw new GpuTimingInterrupted(stopped);
          const time = await bench(slots);
          if (repeat > 0) times.push(time);
        }
        vector.push(median(times));
      }
      runs.push(vector);
    }

    return {
      status: "ok",
      runs,
      signatures: runs.map(timingSignature),
      similarity: runSimilarity(runs),
      medianDispatchMs: Math.round(median(runs.flat()) * 1000) / 1000,
      adapter: {
        vendor: adapter.info?.vendor || null,
        architecture: adapter.info?.architecture || null,
        software: isSoftwareAdapter(adapter.info, adapter.isFallbackAdapter),
      },
    };
  } catch (error) {
    return { status: error instanceof GpuTimingInterrupted ? error.status : "failed" };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
    device?.destroy();
  }
}

/**
 * What the card shows of a finished test: signatures, how alike the runs are in percent, the median
 * dispatch time, and the adapter's name.
 *
 * @example
 * summariseGpuTiming(result).similarityPercent; // 87
 */
export function summariseGpuTiming(result: GpuTimingOk): GpuTimingSummary {
  const adapter = [result.adapter.vendor, result.adapter.architecture].filter(Boolean).join(" ");
  return {
    signatures: result.signatures,
    similarityPercent: Math.round(result.similarity * 100),
    medianDispatchMs: result.medianDispatchMs,
    allSame: result.signatures.every((signature) => signature === result.signatures[0]),
    adapter: adapter === "" ? null : adapter,
    software: result.adapter.software,
  };
}

/** The test's size as configured, for the card's explanation. */
export const GPU_TIMING_SIZE: GpuTimingSize = {
  levels: GPU_TIMING_SLOTS.length,
  runs: GPU_TIMING_RUNS,
  seconds: Math.ceil(GPU_TIMING_BUDGET_MS / 1000),
};
