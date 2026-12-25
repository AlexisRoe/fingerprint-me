import {
  CANVAS_GEOMETRY_SIZE,
  CANVAS_SHOWN_HASH_LENGTH,
  CANVAS_TEXT,
  CANVAS_TEXT_SIZE,
} from "@/signals/canvas/constants/canvas.constants";
import type { SignalReading } from "@/signals/types/signal.types";
import { sha256Hex } from "@/signals/utils/hash.utils";

/** The browser globals the canvas signal uses. */
export interface CanvasSource {
  /** The page's `document`, to create off-screen canvases (never added to the page). */
  document?: Pick<Document, "createElement">;
}

/** A drawing routine for one test image. */
type Draw = (context: CanvasRenderingContext2D) => void;

/** Text in two fonts and colours, overlapping a rectangle, as FingerprintJS draws it. */
const drawText: Draw = (context) => {
  context.textBaseline = "alphabetic";
  context.fillStyle = "#f60";
  context.fillRect(100, 1, 62, 20);
  context.fillStyle = "#069";
  context.font = '11pt "Times New Roman"';
  context.fillText(CANVAS_TEXT, 2, 15);
  context.fillStyle = "rgba(102, 204, 0, 0.2)";
  context.font = "18pt Arial";
  context.fillText(CANVAS_TEXT, 4, 45);
};

/** Overlapping blended circles and an even-odd filled ring: anti-aliasing and blending. */
const drawGeometry: Draw = (context) => {
  context.globalCompositeOperation = "multiply";
  for (const [color, x, y] of [
    ["#f2f", 40, 40],
    ["#2ff", 80, 40],
    ["#ff2", 60, 80],
  ] as const) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, 40, 0, Math.PI * 2, true);
    context.closePath();
    context.fill();
  }
  context.fillStyle = "#f9c";
  context.arc(60, 60, 60, 0, Math.PI * 2, true);
  context.arc(60, 60, 20, 0, Math.PI * 2, true);
  context.fill("evenodd");
};

/** The two test images: the text and the blended shapes. */
export type CanvasTestImage = "text" | "shapes";

/** Size and drawing routine of each test image. */
const TEST_IMAGES = {
  text: { size: CANVAS_TEXT_SIZE, draw: drawText },
  shapes: { size: CANVAS_GEOMETRY_SIZE, draw: drawGeometry },
} as const satisfies Record<CanvasTestImage, unknown>;

/**
 * Draws a test image of the canvas signal on a canvas of the page, so visitors can see what is
 * measured. Sets the canvas's size and replaces what it showed. Reads nothing back and is not part of
 * the reading. Does nothing without 2D support.
 *
 * @example
 * showTestImage(canvas, "text");
 */
export function showTestImage(canvas: HTMLCanvasElement, image: CanvasTestImage): void {
  const { size, draw } = TEST_IMAGES[image];
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d");
  if (context) draw(context);
}

/** The canvas's pixels as a data URL, or `null` without 2D support. */
function render(
  document: Pick<Document, "createElement">,
  size: { width: number; height: number },
  draw?: Draw,
): string | null {
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  draw?.(context);
  return canvas.toDataURL();
}

/**
 * Draws hidden text and shapes and reads the pixels back; tiny differences of graphics chip, driver
 * and fonts make the result device-specific. The value holds SHA-256 hashes of both images. Each image
 * is drawn twice: if the two differ, the browser adds noise (Safari, Firefox) and the reading is marked
 * `randomised`. A blank image (Tor Browser) or a refused read is `blocked`; no 2D canvas is
 * `unsupported`.
 *
 * @example
 * await collectCanvas(); // summary "hash 7c1e 90ab 44f2"
 */
export async function collectCanvas(
  source: CanvasSource = globalThis as unknown as CanvasSource,
): Promise<SignalReading> {
  const document = source.document;
  if (!document) return { status: "unsupported" };

  let images: Array<string | null>;
  try {
    images = [
      render(document, CANVAS_TEXT_SIZE, drawText),
      render(document, CANVAS_TEXT_SIZE, drawText),
      render(document, CANVAS_GEOMETRY_SIZE, drawGeometry),
      render(document, CANVAS_GEOMETRY_SIZE, drawGeometry),
    ];
  } catch {
    return { status: "blocked" };
  }
  const [text, textAgain, geometry, geometryAgain] = images;
  if (!text || !geometry) return { status: "unsupported" };
  if (text === render(document, CANVAS_TEXT_SIZE)) return { status: "blocked" };

  const textHash = await sha256Hex(text);
  const randomised = text !== textAgain || geometry !== geometryAgain;
  const hash =
    textHash
      .slice(0, CANVAS_SHOWN_HASH_LENGTH)
      .match(/.{1,4}/g)
      ?.join(" ") ?? "";

  return {
    status: "ok",
    value: { text: textHash, geometry: await sha256Hex(geometry) },
    summary: { key: randomised ? "canvasRandomised" : "canvas", params: { hash } },
    randomised,
  };
}
