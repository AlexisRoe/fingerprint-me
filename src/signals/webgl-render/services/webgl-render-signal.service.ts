import type { SignalReading } from "@/signals/types/signal.types";
import { sha256Hex } from "@/signals/utils/hash.utils";
import {
  WEBGL_RENDER_FRAGMENT_SHADER,
  WEBGL_RENDER_SHOWN_HASH_LENGTH,
  WEBGL_RENDER_SIZE,
  WEBGL_RENDER_TRIANGLES,
  WEBGL_RENDER_VERTEX_SHADER,
} from "@/signals/webgl-render/constants/webgl-render.constants";

/** The browser globals the WebGL render signal uses. */
export interface WebGlRenderSource {
  /** The page's `document`, to create off-screen canvases (never added to the page). */
  document?: Pick<Document, "createElement">;
}

/** The parts of a WebGL context the drawing uses. */
type RenderContext = Pick<
  WebGLRenderingContext,
  | "VERTEX_SHADER"
  | "FRAGMENT_SHADER"
  | "ARRAY_BUFFER"
  | "STATIC_DRAW"
  | "FLOAT"
  | "TRIANGLES"
  | "RGBA"
  | "UNSIGNED_BYTE"
  | "COLOR_BUFFER_BIT"
  | "LINK_STATUS"
  | "createShader"
  | "shaderSource"
  | "compileShader"
  | "createProgram"
  | "attachShader"
  | "linkProgram"
  | "getProgramParameter"
  | "useProgram"
  | "createBuffer"
  | "bindBuffer"
  | "bufferData"
  | "getAttribLocation"
  | "enableVertexAttribArray"
  | "vertexAttribPointer"
  | "viewport"
  | "clearColor"
  | "clear"
  | "drawArrays"
  | "readPixels"
  | "getExtension"
>;

/** Thrown when the shaders do not compile or link, which is a failure, not a privacy block. */
class ShaderLinkError extends Error {}

/** A compiled shader of `type` from `code`. */
function shader(gl: RenderContext, type: number, code: string): WebGLShader {
  const compiled = gl.createShader(type);
  if (!compiled) throw new ShaderLinkError();
  gl.shaderSource(compiled, code);
  gl.compileShader(compiled);
  return compiled;
}

/**
 * Draws the test scene on a fresh canvas and returns its pixels, or `null` without WebGL. Frees the
 * context afterwards, as browsers allow only a few at a time.
 */
function draw(document: Pick<Document, "createElement">): Uint8Array | null {
  const canvas = document.createElement("canvas");
  canvas.width = WEBGL_RENDER_SIZE;
  canvas.height = WEBGL_RENDER_SIZE;
  const gl = canvas.getContext("webgl", {
    antialias: true,
    preserveDrawingBuffer: true,
  }) as RenderContext | null;
  if (!gl) return null;
  try {
    const program = gl.createProgram();
    if (!program) throw new ShaderLinkError();
    gl.attachShader(program, shader(gl, gl.VERTEX_SHADER, WEBGL_RENDER_VERTEX_SHADER));
    gl.attachShader(program, shader(gl, gl.FRAGMENT_SHADER, WEBGL_RENDER_FRAGMENT_SHADER));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new ShaderLinkError();
    // biome-ignore lint/correctness/useHookAtTopLevel: WebGL's useProgram, not a React hook
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(WEBGL_RENDER_TRIANGLES), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    gl.viewport(0, 0, WEBGL_RENDER_SIZE, WEBGL_RENDER_SIZE);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, WEBGL_RENDER_TRIANGLES.length / 2);

    const pixels = new Uint8Array(WEBGL_RENDER_SIZE * WEBGL_RENDER_SIZE * 4);
    gl.readPixels(0, 0, WEBGL_RENDER_SIZE, WEBGL_RENDER_SIZE, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    return pixels;
  } finally {
    (gl.getExtension("WEBGL_lose_context") as { loseContext?: () => void } | null)?.loseContext?.();
  }
}

/** The pixels as one hex string, the input of the hash. */
const toHex = (pixels: Uint8Array) =>
  Array.from(pixels, (byte) => byte.toString(16).padStart(2, "0")).join("");

/**
 * Has the graphics chip draw a small 3D scene (shaded, overlapping triangles) off screen and reads the
 * pixels back. Rounding, anti-aliasing and shader maths differ between GPU models and drivers, so the
 * SHA-256 of the pixels tells apart devices that report the same GPU name. Drawn twice: if the two
 * differ, the browser adds noise and the reading is `randomised`. `unsupported` without WebGL,
 * `blocked` when the read is refused or comes back empty, `failed` when the shaders do not link.
 *
 * @param source Defaults to the browser window; tests pass a fake.
 * @example
 * await collectWebGlRender(); // summary "hash 3b0d 77c2 a915"
 */
export async function collectWebGlRender(
  source: WebGlRenderSource = globalThis as unknown as WebGlRenderSource,
): Promise<SignalReading> {
  const document = source.document;
  if (!document) return { status: "unsupported" };

  let renders: [Uint8Array | null, Uint8Array | null];
  try {
    renders = [draw(document), draw(document)];
  } catch (error) {
    return { status: error instanceof ShaderLinkError ? "failed" : "blocked" };
  }
  const [first, second] = renders;
  if (!first || !second) return { status: "unsupported" };
  if (first.every((byte) => byte === 0)) return { status: "blocked" };

  const firstHex = toHex(first);
  const randomised = firstHex !== toHex(second);
  const hash = await sha256Hex(firstHex);
  const shown =
    hash
      .slice(0, WEBGL_RENDER_SHOWN_HASH_LENGTH)
      .match(/.{1,4}/g)
      ?.join(" ") ?? "";

  return {
    status: "ok",
    value: hash,
    summary: { key: randomised ? "webglRenderRandomised" : "webglRender", params: { hash: shown } },
    randomised,
  };
}
