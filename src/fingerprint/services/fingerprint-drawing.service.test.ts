import { describe, expect, it } from "vitest";
import {
  DRAWING_ACCENT_RIDGES,
  DRAWING_POINTS_PER_RIDGE,
  DRAWING_RIDGES,
} from "@/fingerprint/constants/fingerprint-drawing.constants";
import { drawFingerprint } from "@/fingerprint/services/fingerprint-drawing.service";

describe("drawFingerprint", () => {
  it("always draws the same print for the same ID", () => {
    expect(drawFingerprint("a3f91c07e2b4")).toEqual(drawFingerprint("a3f91c07e2b4"));
  });

  it("draws a different print for a different ID", () => {
    expect(drawFingerprint("a3f91c07e2b4")).not.toEqual(drawFingerprint("a3f91c07e2b5"));
  });

  it("draws the ridge lines with a few accent lines", () => {
    const strokes = drawFingerprint("a3f91c07e2b4");

    expect(strokes).toHaveLength(DRAWING_RIDGES);
    expect(strokes.filter((stroke) => stroke.accent)).toHaveLength(DRAWING_ACCENT_RIDGES);
  });

  it("draws every ridge as one smooth curve of plain numbers, without straight pieces", () => {
    for (const { path } of drawFingerprint("ffffffffffff")) {
      expect(path).toMatch(/^M( -?\d+(\.\d)?){2}( Q( -?\d+(\.\d)?){4})+$/);
      expect(path.split(" Q ")).toHaveLength(DRAWING_POINTS_PER_RIDGE - 1);
    }
  });
});
