import { describe, expect, it } from "vitest";
import { median, spreadOf } from "@/behaviour/services/behaviour-stats.service";

describe("median", () => {
  it.each([
    [[], 0],
    [[5], 5],
    [[3, 1, 2], 2],
    [[4, 1, 3, 2], 2.5],
  ])("of %j is %d", (values, expected) => {
    expect(median(values)).toBe(expected);
  });
});

describe("spreadOf", () => {
  it("ignores a single outlier such as one long pause", () => {
    expect(spreadOf([100, 110, 90, 400])).toEqual({ median: 105, spread: 10 });
  });

  it("is zero for perfectly regular values and for none", () => {
    expect(spreadOf([50, 50, 50])).toEqual({ median: 50, spread: 0 });
    expect(spreadOf([])).toEqual({ median: 0, spread: 0 });
  });
});
