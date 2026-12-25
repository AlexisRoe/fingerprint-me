import { useCallback } from "react";
import {
  type CanvasTestImage,
  showTestImage,
} from "@/signals/canvas/services/canvas-signal.service";

/** What {@link useCanvasPreview} returns: a `ref` for the `<canvas>` that shows the image. */
export type UseCanvasPreviewReturn = (canvas: HTMLCanvasElement | null) => void;

/**
 * Shows a test image of the canvas signal on the `<canvas>` it is given as `ref`, drawn once when the
 * canvas appears.
 *
 * @example
 * <canvas ref={useCanvasPreview("text")} role="img" aria-label="…" />
 */
export function useCanvasPreview(image: CanvasTestImage): UseCanvasPreviewReturn {
  return useCallback(
    (canvas) => {
      if (canvas) showTestImage(canvas, image);
    },
    [image],
  );
}
