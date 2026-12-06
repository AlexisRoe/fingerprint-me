import { describe, expect, it } from "vitest";
import { checkInput } from "@/checks/fixtures/check-input.fixtures";
import { checkGpuTiming } from "@/checks/services/gpu-checks.service";
import type { GpuTimingResult } from "@/signals/webgpu-timing/types/gpu-timing.types";

/** A finished GPU test on an adapter that is or is not software, at `ms` per dispatch. */
function timing(ms: number, software = false): GpuTimingResult {
  return {
    status: "ok",
    runs: [[ms]],
    signatures: ["000000000000"],
    similarity: 1,
    medianDispatchMs: ms,
    adapter: software
      ? { vendor: "google", architecture: "swiftshader", software: true }
      : { vendor: "apple", architecture: "metal-3", software: false },
  };
}

describe("checkGpuTiming", () => {
  it("asks the visitor to run the opt-in test first", () => {
    expect(checkGpuTiming(checkInput())).toEqual({ outcome: "unknown", message: "gpuNotRun" });
  });

  it.each(["unsupported", "blocked", "failed", "timeout", "cancelled"] as const)(
    "cannot compare when the test ended %s",
    (status) => {
      expect(checkGpuTiming({ ...checkInput(), gpuTiming: { status } })).toEqual({
        outcome: "unknown",
        message: "notEnoughData",
      });
    },
  );

  it("is consistent when a real GPU runs like one", () => {
    expect(checkGpuTiming({ ...checkInput(), gpuTiming: timing(0.4) })).toEqual({
      outcome: "consistent",
      message: "gpuHardwareBoth",
      params: { adapter: "apple metal-3", ms: 0.4 },
    });
  });

  it("is consistent when a software renderer runs like one", () => {
    expect(checkGpuTiming({ ...checkInput(), gpuTiming: timing(12, true) })).toMatchObject({
      outcome: "consistent",
      message: "gpuSoftwareBoth",
    });
  });

  it("finds a mismatch when a claimed real GPU runs like software (VM, bot, spoofed GPU)", () => {
    const input = {
      ...checkInput({
        results: { webgl: { unmaskedRenderer: "ANGLE (NVIDIA GeForce RTX 4090)" } },
      }),
      gpuTiming: timing(12),
    };

    expect(checkGpuTiming(input)).toEqual({
      outcome: "mismatch",
      message: "gpuSlowerThanClaimed",
      params: { adapter: "ANGLE (NVIDIA GeForce RTX 4090)", ms: 12 },
    });
  });

  it("finds a mismatch when WebGL claims a software renderer but the GPU is fast", () => {
    const input = {
      ...checkInput({ results: { webgl: { unmaskedRenderer: "Google SwiftShader" } } }),
      gpuTiming: timing(0.3),
    };

    expect(checkGpuTiming(input)).toMatchObject({
      outcome: "mismatch",
      message: "gpuFasterThanClaimed",
    });
  });

  it.each([
    ["exactly at the threshold counts as hardware", 1.5, "gpuHardwareBoth"],
    ["just above it counts as software", 1.501, "gpuSlowerThanClaimed"],
  ])("%s", (_case, ms, message) => {
    expect(checkGpuTiming({ ...checkInput(), gpuTiming: timing(ms) }).message).toBe(message);
  });

  it("shortens an overlong renderer name and shows it as text only", () => {
    const hostile = `<img src=x onerror=alert(1)>${"x".repeat(200)}`;
    const input = {
      ...checkInput({ results: { webgl: { unmaskedRenderer: hostile } } }),
      gpuTiming: timing(0.4),
    };

    const adapter = String(checkGpuTiming(input).params?.adapter);
    expect(adapter.length).toBeLessThanOrEqual(81);
    expect(adapter.startsWith("<img")).toBe(true);
  });

  it("names an unknown adapter with a question mark", () => {
    const gpuTiming: GpuTimingResult = {
      ...(timing(0.4) as Extract<GpuTimingResult, { status: "ok" }>),
      adapter: { vendor: null, architecture: null, software: false },
    };

    expect(checkGpuTiming({ ...checkInput(), gpuTiming }).params?.adapter).toBe("?");
  });
});
