import { describe, expect, it } from "vitest";
import { collectMath, type MathSource } from "@/signals/math/services/math-signal.service";

describe("collectMath", () => {
  it("evaluates the engine-specific expressions and shows tan(-1e300)", async () => {
    const reading = await collectMath();

    expect(reading.status).toBe("ok");
    if (reading.status !== "ok") return;
    expect(Object.keys(reading.value as object)).toHaveLength(16);
    expect(reading.summary).toEqual({
      key: "math",
      params: { sample: String(Math.tan(-1e300)) },
    });
  });

  it("gives a different value when the engine's maths differs", async () => {
    // Math's methods are non-enumerable, so copy them explicitly before replacing tan.
    const names = Object.getOwnPropertyNames(Math) as Array<keyof Math>;
    const copy = Object.fromEntries(
      names.map((name) => [name, Math[name]]),
    ) as unknown as MathSource;
    const first = await collectMath();
    const second = await collectMath({ ...copy, tan: () => 0.5 });

    expect(first.status === "ok" && first.value).not.toEqual(
      second.status === "ok" && second.value,
    );
  });

  it("is deterministic in one engine", async () => {
    expect(await collectMath()).toEqual(await collectMath());
  });
});
