import { GPU_SOFTWARE_DISPATCH_MS } from "@/app/config/fingerprint.config";
import type { CheckFinding, CheckInput } from "@/checks/types/check.types";
import { shortenText } from "@/checks/utils/check-text.utils";
import { readingValue } from "@/signals/utils/reading-value.utils";
import { SOFTWARE_RENDERER_PATTERN } from "@/signals/webgpu-timing/constants/gpu-timing.constants";

/** The WebGL renderer the graphics signal read, or `null`. */
function webglRenderer(input: CheckInput): string | null {
  const value = readingValue(input.results, "webgl");
  const renderer =
    typeof value === "object" && value !== null
      ? (value as Record<string, unknown>).unmaskedRenderer
      : undefined;
  return typeof renderer === "string" && renderer !== "" ? renderer : null;
}

/**
 * Whether the GPU's timing fits the GPU the browser claims (the concept's use of timing signals: a
 * lie check, not an identity). A software renderer (SwiftShader, llvmpipe: virtual machines, bots,
 * headless browsers) runs the test shader far slower than any real GPU. `mismatch` when the browser
 * claims real hardware but runs like software, or the other way round; `unknown` until the visitor
 * has run the opt-in GPU test, or when it did not finish.
 *
 * @example
 * checkGpuTiming({ results, serverInfo, now: new Date(), gpuTiming });
 */
export function checkGpuTiming(input: CheckInput): CheckFinding {
  const timing = input.gpuTiming;
  if (timing === null) return { outcome: "unknown", message: "gpuNotRun" };
  if (timing.status !== "ok") return { outcome: "unknown", message: "notEnoughData" };

  const renderer = webglRenderer(input);
  const claimsSoftware =
    timing.adapter.software || (renderer !== null && SOFTWARE_RENDERER_PATTERN.test(renderer));
  const runsLikeSoftware = timing.medianDispatchMs > GPU_SOFTWARE_DISPATCH_MS;
  const adapter = shortenText(
    renderer ??
      ([timing.adapter.vendor, timing.adapter.architecture].filter(Boolean).join(" ") || "?"),
  );
  const params = { adapter, ms: timing.medianDispatchMs };

  if (claimsSoftware && runsLikeSoftware) {
    return { outcome: "consistent", message: "gpuSoftwareBoth", params };
  }
  if (!claimsSoftware && !runsLikeSoftware) {
    return { outcome: "consistent", message: "gpuHardwareBoth", params };
  }
  return {
    outcome: "mismatch",
    message: runsLikeSoftware ? "gpuSlowerThanClaimed" : "gpuFasterThanClaimed",
    params,
  };
}
