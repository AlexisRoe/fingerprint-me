import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useCanvasPreview } from "@/signals/canvas/hooks/use-canvas-preview.hook";

/** A canvas showing the text image. */
function Preview() {
  return <canvas ref={useCanvasPreview("text")} />;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useCanvasPreview", () => {
  it("draws the image once, not again when the page updates", () => {
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const { container, rerender } = render(<Preview />);
    rerender(<Preview />);

    expect(getContext).toHaveBeenCalledTimes(1);
    expect(container.querySelector("canvas")).toHaveAttribute("width", "240");
  });
});
