import { describe, expect, it } from "vitest";
import { cx } from "@/shared/utils/cx.utils";

describe("cx", () => {
  it("keeps the base and the classes whose condition is true", () => {
    expect(cx("fpm-a", ["fpm-a--b", true], ["fpm-a--c", false])).toBe("fpm-a fpm-a--b");
  });

  it("works without a base", () => {
    expect(cx(undefined, ["fpm-x", true])).toBe("fpm-x");
    expect(cx(undefined)).toBe("");
  });
});
