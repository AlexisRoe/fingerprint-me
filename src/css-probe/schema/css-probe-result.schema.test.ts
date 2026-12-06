import { describe, expect, it } from "vitest";
import { parseCssProbeResult } from "@/css-probe/schema/css-probe-result.schema";

describe("parseCssProbeResult", () => {
  it("accepts catalogue hits", () => {
    expect(parseCssProbeResult({ hits: { grid: ["yes"], "color-gamut": ["srgb", "p3"] } })).toEqual(
      {
        grid: ["yes"],
        "color-gamut": ["srgb", "p3"],
      },
    );
  });

  it("accepts an empty result", () => {
    expect(parseCssProbeResult({ hits: {} })).toEqual({});
  });

  it("removes duplicate values", () => {
    expect(parseCssProbeResult({ hits: { grid: ["yes", "yes"] } })).toEqual({ grid: ["yes"] });
  });

  it.each([
    ["null", null],
    ["a string", "hits"],
    ["an array", []],
    ["no hits", {}],
    ["hits as an array", { hits: [] }],
    ["values not in a list", { hits: { grid: "yes" } }],
    ["a non-string value", { hits: { grid: [1] } }],
    ["an unknown test", { hits: { evil: ["yes"] } }],
    ["an unknown value", { hits: { grid: ["<script>"] } }],
    ["a prototype key", JSON.parse('{"hits":{"__proto__":["yes"]}}')],
  ])("rejects %s", (_, input) => {
    expect(parseCssProbeResult(input)).toBeNull();
  });
});
