import { describe, expect, it, vi } from "vitest";
import { clearResourceTimings } from "@/shared/utils/resource-timing.utils";

describe("clearResourceTimings", () => {
  it("empties the browser's resource timing list", () => {
    const performanceLike = { clearResourceTimings: vi.fn() };

    clearResourceTimings(performanceLike);

    expect(performanceLike.clearResourceTimings).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["no performance object", undefined],
    ["no clearResourceTimings method", {}],
    ["a clearResourceTimings that is not a function", { clearResourceTimings: "nope" }],
  ])("does nothing and does not throw with %s", (_case, performanceLike) => {
    expect(() => clearResourceTimings(performanceLike as never)).not.toThrow();
  });

  it("does not throw when the browser refuses to clear", () => {
    const performanceLike = {
      clearResourceTimings: () => {
        throw new Error("denied");
      },
    };

    expect(() => clearResourceTimings(performanceLike)).not.toThrow();
  });
});
