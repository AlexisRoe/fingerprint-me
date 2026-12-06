/** A GPU buffer, as far as the timing test uses it. */
export interface GpuBufferLike {
  /** Frees the buffer. */
  destroy?: () => void;
}

/** What `createBuffer` needs. */
export interface GpuBufferDescriptor {
  /** Size in bytes. */
  size: number;
  /** `GPUBufferUsage` flags. */
  usage: number;
}

/** What `createShaderModule` needs. */
export interface GpuShaderModuleDescriptor {
  /** WGSL source. */
  code: string;
}

/** The compute stage of a pipeline. */
export interface GpuComputeStage {
  /** The compiled shader module. */
  module: unknown;
  /** Name of the entry function. */
  entryPoint: string;
}

/** What `createComputePipeline` needs. */
export interface GpuComputePipelineDescriptor {
  /** Always `"auto"`: the layout follows the shader. */
  layout: "auto";
  /** The compute stage. */
  compute: GpuComputeStage;
}

/** A buffer bound to a shader binding. */
export interface GpuBufferBinding {
  /** The buffer. */
  buffer: GpuBufferLike;
}

/** One entry of a bind group. */
export interface GpuBindGroupEntry {
  /** Binding number in the shader. */
  binding: number;
  /** What is bound. */
  resource: GpuBufferBinding;
}

/** What `createBindGroup` needs. */
export interface GpuBindGroupDescriptor {
  /** The pipeline's layout for group 0. */
  layout: unknown;
  /** The bindings. */
  entries: GpuBindGroupEntry[];
}

/** A compute pipeline. */
export interface GpuComputePipelineLike {
  /** The layout of a bind group the shader declares. */
  getBindGroupLayout: (index: number) => unknown;
}

/** A compute pass being recorded. */
export interface GpuComputePassLike {
  /** Selects the pipeline. */
  setPipeline: (pipeline: GpuComputePipelineLike) => void;
  /** Binds the buffers. */
  setBindGroup: (index: number, group: unknown) => void;
  /** Runs the shader on this many workgroups. */
  dispatchWorkgroups: (count: number) => void;
  /** Finishes the pass. */
  end: () => void;
}

/** Records GPU commands. */
export interface GpuCommandEncoderLike {
  /** Starts a compute pass. */
  beginComputePass: () => GpuComputePassLike;
  /** Finishes recording. */
  finish: () => unknown;
}

/** The device's command queue. */
export interface GpuQueueLike {
  /** Uploads data to a buffer before the next submitted commands. */
  writeBuffer: (buffer: GpuBufferLike, offset: number, data: Uint32Array) => void;
  /** Sends recorded commands to the GPU. */
  submit: (commands: unknown[]) => void;
  /** Resolves when everything submitted so far has finished. */
  onSubmittedWorkDone: () => Promise<unknown>;
}

/** A WebGPU device, as far as the timing test uses it. */
export interface GpuDeviceLike {
  /** The command queue. */
  queue: GpuQueueLike;
  /** Resolves when the device is lost (driver reset, too much work, page hidden). */
  lost: Promise<unknown>;
  /** Creates a buffer. */
  createBuffer: (descriptor: GpuBufferDescriptor) => GpuBufferLike;
  /** Compiles WGSL. */
  createShaderModule: (descriptor: GpuShaderModuleDescriptor) => unknown;
  /** Creates a compute pipeline. */
  createComputePipeline: (descriptor: GpuComputePipelineDescriptor) => GpuComputePipelineLike;
  /** Binds buffers for a pipeline. */
  createBindGroup: (descriptor: GpuBindGroupDescriptor) => unknown;
  /** Starts recording commands. */
  createCommandEncoder: () => GpuCommandEncoderLike;
  /** Frees the device. */
  destroy: () => void;
}

/** What a WebGPU adapter says about itself. */
export interface GpuTimingAdapterInfo {
  /** Vendor, e.g. `"apple"`; empty when hidden. */
  vendor?: string;
  /** Family, e.g. `"metal-3"`; empty when hidden. */
  architecture?: string;
}

/** A WebGPU adapter, as far as the timing test uses it. */
export interface GpuTimingAdapterLike {
  /** Its description. */
  info?: GpuTimingAdapterInfo;
  /** Whether it is a software fallback. */
  isFallbackAdapter?: boolean;
  /** Opens a device. */
  requestDevice: () => Promise<GpuDeviceLike>;
}

/** `navigator.gpu`, as far as the timing test uses it. */
export interface GpuLike {
  /** Asks for an adapter; `null` when none is available. */
  requestAdapter: () => Promise<GpuTimingAdapterLike | null>;
}

/** The adapter the test ran on, as the result and the check name it. */
export interface GpuTimingAdapter {
  /** Vendor, or `null` when hidden. */
  vendor: string | null;
  /** Family, or `null` when hidden. */
  architecture: string | null;
  /** Whether the adapter says it is a software renderer (fallback adapter or a known software name). */
  software: boolean;
}

/** A finished GPU timing test. */
export interface GpuTimingOk {
  /** The test ran. */
  status: "ok";
  /**
   * The timing vectors of each run: per contention level, the median time of one dispatch, in
   * milliseconds.
   */
  runs: number[][];
  /** 12-hex signature of each run's timing shape (ratios, rounded), so runs can be compared. */
  signatures: string[];
  /** How alike the runs are, 0 to 1 (1: identical vectors). */
  similarity: number;
  /** Median time of one dispatch over everything measured, in milliseconds. */
  medianDispatchMs: number;
  /** The adapter it ran on. */
  adapter: GpuTimingAdapter;
}

/**
 * A GPU timing test that did not finish: no WebGPU (`unsupported`), access refused (`blocked`), the
 * device was lost (`failed`), the time budget ran out (`timeout`), or it was stopped (`cancelled`).
 */
export interface GpuTimingNotRun {
  /** Why it did not finish. */
  status: "unsupported" | "blocked" | "failed" | "timeout" | "cancelled";
}

/** The outcome of the opt-in GPU timing test. */
export type GpuTimingResult = GpuTimingOk | GpuTimingNotRun;

/** What the GPU timing card shows of a finished test. */
export interface GpuTimingSummary {
  /** Each run's signature, in run order. */
  signatures: string[];
  /** How alike the runs are, in whole percent (0 to 100). */
  similarityPercent: number;
  /** Median time of one dispatch, in milliseconds. */
  medianDispatchMs: number;
  /** Whether every run gave the same signature. */
  allSame: boolean;
  /** Vendor and architecture, e.g. `"apple metal-3"`; `null` when the browser hides both. */
  adapter: string | null;
  /** Whether the adapter says it draws in software. */
  software: boolean;
}

/** The size of the GPU timing test, as the card explains it. */
export interface GpuTimingSize {
  /** Contention levels measured per run. */
  levels: number;
  /** Runs compared. */
  runs: number;
  /** Time budget, in whole seconds. */
  seconds: number;
}
