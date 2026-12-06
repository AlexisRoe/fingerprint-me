import { describe, expect, it } from "vitest";
import { TIMER_SAMPLE_LIMIT } from "@/signals/timer/constants/timer.constants";
import { collectTimer } from "@/signals/timer/services/timer-signal.service";

/** A clock that returns `ticks` in turn, then repeats the last one. */
function clock(ticks: number[]) {
  let index = 0;
  return () => ticks[Math.min(index++, ticks.length - 1)] ?? 0;
}

/** A clock that advances by `step` milliseconds every `repeat` reads. */
function steppingClock(step: number, repeat = 3) {
  let reads = 0;
  return () => Math.floor(reads++ / repeat) * step;
}

describe("collectTimer", () => {
  it("finds a coarse 100 µs timer outside cross-origin isolation (Chrome)", async () => {
    const reading = await collectTimer({
      performance: { now: steppingClock(0.1) },
      crossOriginIsolated: false,
    });

    expect(reading).toEqual({
      status: "ok",
      value: { resolutionMicros: 100, crossOriginIsolated: false },
      summary: { key: "timer", params: { micros: 100 } },
    });
  });

  it.each([
    ["Safari and Firefox", 1, 1000],
    ["an isolated page", 0.005, 5],
    ["a fine timer", 0.0001, 0.1],
  ])("measures the steps of %s", async (_, step, micros) => {
    const reading = await collectTimer({ performance: { now: steppingClock(step) } });

    expect(reading.status === "ok" && reading.value).toMatchObject({ resolutionMicros: micros });
  });

  it("takes the smallest step when a timer adds jitter", async () => {
    const reading = await collectTimer({
      performance: { now: clock([0, 0.2, 0.2, 0.3, 0.5, 0.5, 0.6]) },
    });

    expect(reading.status === "ok" && reading.value).toMatchObject({ resolutionMicros: 100 });
  });

  it("stops after a bounded number of reads on a frozen clock", async () => {
    let reads = 0;
    const reading = await collectTimer({
      performance: {
        now: () => {
          reads += 1;
          return 42;
        },
      },
    });

    expect(reads).toBeLessThanOrEqual(TIMER_SAMPLE_LIMIT + 1);
    expect(reading).toEqual({ status: "blocked" });
  });

  it.each([
    ["NaN", Number.NaN],
    ["a string", "1"],
  ])("is failed when the clock returns %s", async (_, tick) => {
    await expect(collectTimer({ performance: { now: () => tick as number } })).resolves.toEqual({
      status: "failed",
    });
  });

  it("ignores a clock that runs backwards", async () => {
    const reading = await collectTimer({
      performance: { now: clock([5, 4, 3, 3.001, 3.002, 3.003]) },
    });

    expect(reading.status === "ok" && reading.value).toMatchObject({ resolutionMicros: 1 });
  });

  it("is unsupported without performance.now", async () => {
    await expect(collectTimer({})).resolves.toEqual({ status: "unsupported" });
  });
});
