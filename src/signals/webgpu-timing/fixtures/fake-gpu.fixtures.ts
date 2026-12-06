import type {
  GpuDeviceLike,
  GpuLike,
  GpuTimingAdapterInfo,
} from "@/signals/webgpu-timing/types/gpu-timing.types";

/** How a {@link fakeGpu} behaves. */
export interface FakeGpuOptions {
  /** What `requestAdapter` does: answer an adapter (default), answer `null`, or throw. */
  adapter?: "ok" | "none" | "throws";
  /** Whether `requestDevice` throws (access refused). */
  deviceThrows?: boolean;
  /** The adapter's description. */
  info?: GpuTimingAdapterInfo;
  /** Whether the adapter is a software fallback. */
  fallback?: boolean;
  /** Dispatch number (1-based) on which the device is lost instead of finishing. */
  loseOnDispatch?: number;
  /** Whether submitted work never finishes (a hung GPU). */
  hang?: boolean;
  /** Called on every dispatch with the counter slots of that dispatch. */
  onDispatch?: (slots: number) => void;
}

/** A fake GPU and what the test can inspect afterwards. */
export interface FakeGpu {
  /** The fake `navigator.gpu`. */
  gpu: GpuLike;
  /** How many dispatches were submitted. */
  dispatches: () => number;
  /** Whether the device was destroyed. */
  destroyed: () => boolean;
}

/**
 * A fake `navigator.gpu` for the GPU timing tests: records dispatches, finishes submitted work at
 * once (or never, or loses the device), and reads the contention level from the uniform buffer.
 *
 * @example
 * const { gpu, dispatches } = fakeGpu({ loseOnDispatch: 3 });
 */
export function fakeGpu(options: FakeGpuOptions = {}): FakeGpu {
  let dispatchCount = 0;
  let destroyed = false;
  let slots = 0;
  let loseDevice: (info: unknown) => void = () => {};
  const lost = new Promise<unknown>((resolve) => {
    loseDevice = resolve;
  });
  const device: GpuDeviceLike = {
    lost,
    queue: {
      writeBuffer: (_buffer, _offset, data) => {
        slots = data[1] ?? 0;
      },
      submit: () => {
        dispatchCount += 1;
        options.onDispatch?.(slots);
      },
      onSubmittedWorkDone: () => {
        if (options.hang) return new Promise(() => {});
        if (dispatchCount === options.loseOnDispatch) {
          loseDevice({ reason: "unknown" });
          return new Promise(() => {});
        }
        return Promise.resolve();
      },
    },
    createBuffer: () => ({ destroy: () => {} }),
    createShaderModule: () => ({}),
    createComputePipeline: () => ({ getBindGroupLayout: () => ({}) }),
    createBindGroup: () => ({}),
    createCommandEncoder: () => ({
      beginComputePass: () => ({
        setPipeline: () => {},
        setBindGroup: () => {},
        dispatchWorkgroups: () => {},
        end: () => {},
      }),
      finish: () => ({}),
    }),
    destroy: () => {
      destroyed = true;
    },
  };
  const gpu: GpuLike = {
    requestAdapter: async () => {
      if (options.adapter === "throws") throw new Error("SecurityError");
      if (options.adapter === "none") return null;
      return {
        info: options.info ?? { vendor: "apple", architecture: "metal-3" },
        isFallbackAdapter: options.fallback ?? false,
        requestDevice: async () => {
          if (options.deviceThrows) throw new Error("OperationError");
          return device;
        },
      };
    },
  };
  return { gpu, dispatches: () => dispatchCount, destroyed: () => destroyed };
}
