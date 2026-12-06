import { useCallback, useEffect, useMemo } from "react";
import {
  useFingerprintStore,
  useFingerprintStoreApi,
} from "@/fingerprint/store/fingerprint-store.context";
import {
  GPU_TIMING_SIZE,
  runGpuTiming,
  summariseGpuTiming,
} from "@/signals/webgpu-timing/services/gpu-timing.service";
import type {
  GpuLike,
  GpuTimingResult,
  GpuTimingSize,
  GpuTimingSummary,
} from "@/signals/webgpu-timing/types/gpu-timing.types";

/** What {@link useGpuTiming} returns. */
export interface UseGpuTimingReturn {
  /** Whether the browser offers WebGPU at all; without it the test cannot start. */
  available: boolean;
  /** Whether the browser has been read; the test waits for that, so it never disturbs it. */
  readingDone: boolean;
  /** Whether the test runs now. */
  running: boolean;
  /** Whether the test may start now: WebGPU exists, the browser has been read, nothing runs. */
  canRun: boolean;
  /** The last finished test's result; `null` until the visitor has run it. */
  result: GpuTimingResult | null;
  /** What to show of a finished `ok` result; `null` otherwise. */
  summary: GpuTimingSummary | null;
  /** How big the test is, for its explanation. */
  size: GpuTimingSize;
  /** Starts the test; does nothing while it cannot run. Resolves when it has finished. */
  run: () => Promise<void>;
}

/** The browser's `navigator.gpu`, or `undefined` without WebGPU. */
function browserGpu(): GpuLike | undefined {
  return (globalThis.navigator as unknown as { gpu?: GpuLike } | undefined)?.gpu;
}

/**
 * The opt-in WebGPU timing test: nothing runs until `run` is called (a click), and only once the
 * browser has been read, so it never disturbs the graphics signals. A run stops when the component
 * using it unmounts, when the page is hidden or left, and when the browser is read again. The result
 * stays in memory, apart from the ID and the bits; nothing is sent.
 *
 * @param gpu `navigator.gpu` by default; tests pass a fake.
 * @example
 * const { canRun, running, result, run } = useGpuTiming();
 */
export function useGpuTiming(gpu: GpuLike | undefined = browserGpu()): UseGpuTimingReturn {
  const store = useFingerprintStoreApi();
  const readingDone = useFingerprintStore((state) => state.status === "done");
  const gpuTiming = useFingerprintStore((state) => state.gpuTiming);
  const running = gpuTiming.phase === "running";
  const available = gpu !== undefined;

  const run = useCallback(async () => {
    const state = store.getState();
    if (!gpu || state.status !== "done") return;
    const controller = new AbortController();
    if (!state.startGpuTiming(controller)) return;
    const result = await runGpuTiming(gpu, { signal: controller.signal });
    store.getState().finishGpuTiming(controller, result);
  }, [store, gpu]);

  useEffect(() => {
    if (!running) return;
    const cancel = () => store.getState().cancelGpuTiming();
    const onVisibility = () => {
      if (document.visibilityState === "hidden") cancel();
    };
    globalThis.addEventListener("pagehide", cancel);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      globalThis.removeEventListener("pagehide", cancel);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [running, store]);

  // Leaving the page section (unmount) stops a running test.
  useEffect(() => () => store.getState().cancelGpuTiming(), [store]);

  const result = gpuTiming.phase === "done" ? gpuTiming.result : null;
  const summary = useMemo(
    () => (result?.status === "ok" ? summariseGpuTiming(result) : null),
    [result],
  );

  return {
    available,
    readingDone,
    running,
    canRun: available && readingDone && !running,
    result,
    summary,
    size: GPU_TIMING_SIZE,
    run,
  };
}
