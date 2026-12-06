import type { SignalReading } from "@/signals/types/signal.types";
import { WEBGPU_LIMITS } from "@/signals/webgpu/constants/webgpu.constants";

/** What a WebGPU adapter tells about itself. */
export interface GpuAdapterInfoLike {
  /** GPU vendor, e.g. `"apple"`; empty when the browser hides it. */
  vendor?: string;
  /** GPU family, e.g. `"metal-3"`. */
  architecture?: string;
  /** Device id, usually empty. */
  device?: string;
  /** Free-text description, usually empty. */
  description?: string;
}

/** The parts of a WebGPU adapter the signal uses. */
export interface GpuAdapterLike {
  /** Adapter description (current browsers). */
  info?: GpuAdapterInfoLike;
  /** Optional features the adapter supports, e.g. `"shader-f16"`. */
  features: Iterable<string>;
  /** Numeric limits by name. */
  limits: Record<string, unknown>;
  /** Whether it is a software fallback adapter. */
  isFallbackAdapter?: boolean;
}

/** The browser globals the WebGPU signal uses. */
export interface WebGpuSource {
  /** The browser's `navigator`. */
  navigator?: {
    /** WebGPU entry point; missing where WebGPU is off. */
    gpu?: {
      /** Asks for a GPU adapter; `null` when none is available. */
      requestAdapter: () => Promise<GpuAdapterLike | null>;
    };
  };
}

/**
 * Describes the WebGPU adapter: vendor, architecture, optional features and limits. Very stable; Brave
 * empties the description, Tor and Mullvad switch WebGPU off. The card shows e.g. "apple · metal-3 ·
 * 23 features". `unsupported` without WebGPU or adapter, `blocked` when the request is refused.
 *
 * @example
 * await collectWebGpu();
 */
export async function collectWebGpu(
  source: WebGpuSource = globalThis as unknown as WebGpuSource,
): Promise<SignalReading> {
  const gpu = source.navigator?.gpu;
  if (!gpu) return { status: "unsupported" };

  let adapter: GpuAdapterLike | null;
  try {
    adapter = await gpu.requestAdapter();
  } catch {
    return { status: "blocked" };
  }
  if (!adapter) return { status: "unsupported" };

  const info = adapter.info ?? {};
  const features = [...adapter.features].sort();
  const limits = Object.fromEntries(
    WEBGPU_LIMITS.map((name) => {
      const limit = adapter.limits[name];
      return [name, typeof limit === "number" ? limit : null];
    }),
  );

  return {
    status: "ok",
    value: {
      vendor: info.vendor ?? "",
      architecture: info.architecture ?? "",
      device: info.device ?? "",
      description: info.description ?? "",
      fallback: adapter.isFallbackAdapter === true,
      features,
      limits,
    },
    summary: {
      key: "webgpu",
      params: {
        vendor: info.vendor || "?",
        architecture: info.architecture || "?",
        features: features.length,
      },
    },
  };
}
