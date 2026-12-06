import { describe, expect, it } from "vitest";
import { booleanOrNull, finiteOrNull, textOrNull } from "@/signals/utils/value-guards.utils";

describe("finiteOrNull", () => {
  it.each([
    [0, 0],
    [-38, -38],
    [1.5, 1.5],
    [Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
  ])("keeps the finite number %d", (input, expected) => {
    expect(finiteOrNull(input)).toBe(expected);
  });

  it.each([
    ["NaN", Number.NaN],
    ["Infinity", Number.POSITIVE_INFINITY],
    ["-Infinity", Number.NEGATIVE_INFINITY],
    ["a numeric string", "38"],
    ["undefined", undefined],
    ["null", null],
    ["an object", { valueOf: (): number => 1 }],
  ])("turns %s into null", (_, input) => {
    expect(finiteOrNull(input)).toBeNull();
  });
});

describe("booleanOrNull", () => {
  it.each([true, false])("keeps %s", (input) => {
    expect(booleanOrNull(input)).toBe(input);
  });

  it.each([
    ["the string true", "true"],
    ["1", 1],
    ["undefined", undefined],
  ])("turns %s into null", (_, input) => {
    expect(booleanOrNull(input)).toBeNull();
  });
});

describe("textOrNull", () => {
  it("keeps a non-empty string", () => {
    expect(textOrNull("20030107")).toBe("20030107");
  });

  it.each([
    ["an empty string", ""],
    ["a number", 20030107],
    ["undefined", undefined],
  ])("turns %s into null", (_, input) => {
    expect(textOrNull(input)).toBeNull();
  });
});
