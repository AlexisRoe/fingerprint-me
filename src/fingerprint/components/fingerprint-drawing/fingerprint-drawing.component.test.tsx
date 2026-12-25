import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FingerprintDrawing } from "@/fingerprint/components/fingerprint-drawing/fingerprint-drawing.component";
import { renderWithProviders } from "@/test/render.utils";

const STROKES = [
  { path: "M 1 2 L 3 4", accent: false },
  { path: "M 5 6 L 7 8", accent: true },
];

describe("FingerprintDrawing", () => {
  it("is an image described as drawn from the ID", () => {
    renderWithProviders(<FingerprintDrawing strokes={STROKES} />);

    expect(screen.getByRole("img", { name: "drawn from your ID" })).toBeInTheDocument();
  });

  it("draws every ridge, accents highlighted, clipped to the fingertip", () => {
    const { container } = renderWithProviders(<FingerprintDrawing strokes={STROKES} />);
    const paths = container.querySelectorAll("path");
    const clipId = container.querySelector("clipPath")?.id;

    expect([...paths].map((path) => path.getAttribute("d"))).toEqual([
      "M 1 2 L 3 4",
      "M 5 6 L 7 8",
    ]);
    expect(paths[1]).toHaveClass("fpm-fingerprint-drawing__ridge--accent");
    expect(container.querySelector("g")).toHaveAttribute("clip-path", `url(#${clipId})`);
  });

  it("is faded while pending", () => {
    renderWithProviders(<FingerprintDrawing strokes={STROKES} pending />);

    expect(screen.getByRole("img")).toHaveClass("fpm-fingerprint-drawing--pending");
  });

  it.each([
    ["is small unless asked otherwise", undefined, false],
    ["fills its column when large", "large", true],
  ] as const)("%s", (_label, size, large) => {
    renderWithProviders(<FingerprintDrawing strokes={STROKES} size={size} />);

    expect(screen.getByRole("img").classList.contains("fpm-fingerprint-drawing--large")).toBe(
      large,
    );
  });

  it("draws its ridges one after another when animated", () => {
    const { container } = renderWithProviders(<FingerprintDrawing strokes={STROKES} animated />);
    const paths = [...container.querySelectorAll("path")];

    expect(screen.getByRole("img")).toHaveClass("fpm-fingerprint-drawing--animated");
    expect(paths.map((path) => path.getAttribute("pathLength"))).toEqual(["1", "1"]);
    expect(paths.map((path) => path.style.getPropertyValue("--fpm-ridge-index"))).toEqual([
      "0",
      "1",
    ]);
  });

  it("draws every ridge at once when not animated", () => {
    const { container } = renderWithProviders(<FingerprintDrawing strokes={STROKES} />);
    const paths = [...container.querySelectorAll("path")];

    expect(screen.getByRole("img")).not.toHaveClass("fpm-fingerprint-drawing--animated");
    expect(paths.every((path) => !path.hasAttribute("pathLength"))).toBe(true);
    expect(paths.every((path) => !path.hasAttribute("style"))).toBe(true);
  });
});
