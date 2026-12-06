import { describe, expect, it } from "vitest";
import { GPU_TIMING_SLOTS } from "@/signals/webgpu-timing/constants/gpu-timing.constants";
import { fakeGpu } from "@/signals/webgpu-timing/fixtures/fake-gpu.fixtures";
import {
  isSoftwareAdapter,
  median,
  runGpuTiming,
  runSimilarity,
  summariseGpuTiming,
  timingSignature,
} from "@/signals/webgpu-timing/services/gpu-timing.service";

/** A clock where every dispatch takes `slots`-dependent time: more contention, slower. */
function contentionClock() {
  let time = 0;
  let pending = 0;
  return {
    onDispatch: (slots: number) => {
      pending = 2 / slots;
    },
    now: () => {
      time += pending;
      pending = 0;
      return time;
    },
  };
}

const FAST = { repeats: 2, runs: 2, budgetMs: 1000 };

describe("runGpuTiming", () => {
  it("times every contention level in every run and fingerprints the timing shape", async () => {
    const clock = contentionClock();
    const { gpu, dispatches, destroyed } = fakeGpu({ onDispatch: clock.onDispatch });

    const result = await runGpuTiming(gpu, { ...FAST, now: clock.now });

    expect(result).toMatchObject({
      status: "ok",
      similarity: 1,
      adapter: { vendor: "apple", architecture: "metal-3", software: false },
    });
    if (result.status !== "ok") throw new Error("expected ok");
    expect(result.runs).toHaveLength(2);
    expect(result.runs[0]).toEqual(GPU_TIMING_SLOTS.map((slots) => 2 / slots));
    expect(result.signatures[0]).toMatch(/^[0-9a-f]{12}$/);
    expect(result.signatures[1]).toBe(result.signatures[0]);
    // A warm-up dispatch per level is not measured.
    expect(dispatches()).toBe(2 * GPU_TIMING_SLOTS.length * 3);
    expect(destroyed()).toBe(true);
  });

  it("is unsupported without WebGPU or without an adapter", async () => {
    await expect(runGpuTiming(undefined, FAST)).resolves.toEqual({ status: "unsupported" });
    await expect(runGpuTiming(fakeGpu({ adapter: "none" }).gpu, FAST)).resolves.toEqual({
      status: "unsupported",
    });
  });

  it.each([
    ["the adapter request is refused", { adapter: "throws" as const }],
    ["the device request is refused", { deviceThrows: true }],
  ])("is blocked when %s", async (_case, options) => {
    await expect(runGpuTiming(fakeGpu(options).gpu, FAST)).resolves.toEqual({ status: "blocked" });
  });

  it("fails when the device is lost mid-test, and frees it", async () => {
    const fake = fakeGpu({ loseOnDispatch: 3 });

    await expect(runGpuTiming(fake.gpu, FAST)).resolves.toEqual({ status: "failed" });
    expect(fake.destroyed()).toBe(true);
  });

  it("times out when the GPU never finishes within the budget", async () => {
    const fake = fakeGpu({ hang: true });

    await expect(runGpuTiming(fake.gpu, { ...FAST, budgetMs: 20 })).resolves.toEqual({
      status: "timeout",
    });
    expect(fake.destroyed()).toBe(true);
  });

  it("stops when cancelled, without another dispatch", async () => {
    const controller = new AbortController();
    const fake = fakeGpu({ onDispatch: () => controller.abort() });

    await expect(runGpuTiming(fake.gpu, { ...FAST, signal: controller.signal })).resolves.toEqual({
      status: "cancelled",
    });
    expect(fake.dispatches()).toBe(1);
    expect(fake.destroyed()).toBe(true);
  });

  it("does not start when already cancelled", async () => {
    const controller = new AbortController();
    controller.abort();
    const fake = fakeGpu();

    await expect(runGpuTiming(fake.gpu, { ...FAST, signal: controller.signal })).resolves.toEqual({
      status: "cancelled",
    });
    expect(fake.dispatches()).toBe(0);
  });

  it("marks a software fallback adapter", async () => {
    const result = await runGpuTiming(fakeGpu({ fallback: true, info: {} }).gpu, FAST);

    expect(result).toMatchObject({
      status: "ok",
      adapter: { vendor: null, architecture: null, software: true },
    });
  });
});

describe("timingSignature", () => {
  it("is the same for the same shape at another speed, so a slower run matches", () => {
    expect(timingSignature([4, 2, 1])).toBe(timingSignature([8, 4, 2]));
  });

  it("differs for another shape", () => {
    expect(timingSignature([4, 2, 1])).not.toBe(timingSignature([4, 4, 1]));
  });

  it("is twelve hex characters, also for an empty or all-zero vector", () => {
    expect(timingSignature([])).toMatch(/^[0-9a-f]{12}$/);
    expect(timingSignature([0, 0])).toMatch(/^[0-9a-f]{12}$/);
  });
});

describe("runSimilarity", () => {
  it.each([
    [
      "identical runs",
      [
        [4, 2, 1],
        [4, 2, 1],
      ],
      1,
    ],
    [
      "the same shape at another speed",
      [
        [4, 2, 1],
        [8, 4, 2],
      ],
      1,
    ],
    [
      "opposite shapes",
      [
        [1, 0],
        [0, 1],
      ],
      0,
    ],
    ["a single run", [[4, 2, 1]], 1],
    ["no runs", [], 1],
  ])("rates %s", (_case, runs, expected) => {
    expect(runSimilarity(runs)).toBe(expected);
  });

  it("rates noisy runs between 0 and 1", () => {
    const similarity = runSimilarity([
      [4, 2, 1],
      [3, 2, 1.5],
    ]);
    expect(similarity).toBeGreaterThan(0.5);
    expect(similarity).toBeLessThan(1);
  });
});

describe("median", () => {
  it.each([
    [[], 0],
    [[3], 3],
    [[3, 1, 2], 2],
    [[4, 1, 3, 2], 2.5],
  ])("of %j is %d", (values, expected) => {
    expect(median(values)).toBe(expected);
  });
});

describe("isSoftwareAdapter", () => {
  it.each([
    [{ vendor: "google", architecture: "swiftshader" }, false, true],
    [{ vendor: "mesa", architecture: "llvmpipe" }, false, true],
    [{ vendor: "apple", architecture: "metal-3" }, true, true],
    [{ vendor: "apple", architecture: "metal-3" }, false, false],
    [undefined, false, false],
  ])("%j (fallback %s) is software: %s", (info, fallback, expected) => {
    expect(isSoftwareAdapter(info, fallback)).toBe(expected);
  });
});

describe("summariseGpuTiming", () => {
  const ok = {
    status: "ok" as const,
    runs: [[1], [1]],
    signatures: ["aaaaaaaaaaaa", "bbbbbbbbbbbb"],
    similarity: 0.874,
    medianDispatchMs: 0.42,
    adapter: { vendor: "apple", architecture: "metal-3", software: false },
  };

  it("gives the card's numbers in whole percent and names the adapter", () => {
    expect(summariseGpuTiming(ok)).toEqual({
      signatures: ["aaaaaaaaaaaa", "bbbbbbbbbbbb"],
      similarityPercent: 87,
      medianDispatchMs: 0.42,
      allSame: false,
      adapter: "apple metal-3",
      software: false,
    });
  });

  it("says when every run gave the same signature, and when the adapter is hidden", () => {
    const summary = summariseGpuTiming({
      ...ok,
      signatures: ["aaaaaaaaaaaa", "aaaaaaaaaaaa"],
      adapter: { vendor: null, architecture: null, software: false },
    });

    expect(summary).toMatchObject({ allSame: true, adapter: null });
  });
});
