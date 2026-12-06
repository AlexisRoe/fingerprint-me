import type { JsonValue, SignalReading } from "@/signals/types/signal.types";
import { WEBGL_PARAMETERS } from "@/signals/webgl/constants/webgl.constants";

/** The parts of a WebGL context the signal uses. */
export interface WebGlContext {
  /** Reads a parameter by its enum. */
  getParameter: (parameter: number) => unknown;
  /** Returns an extension object, or `null` when unsupported or hidden. */
  getExtension: (name: string) => unknown;
  /** Names of all supported extensions. */
  getSupportedExtensions: () => string[] | null;
}

/** The browser globals the WebGL signal uses. */
export interface WebGlSource {
  /** The page's `document`, to create an off-screen canvas. */
  document?: Pick<Document, "createElement">;
}

/** The debug extension that reveals the real GPU (`UNMASKED_*_WEBGL` enums). */
interface DebugRendererInfo {
  /** Enum of the real GPU vendor. */
  UNMASKED_VENDOR_WEBGL: number;
  /** Enum of the real GPU model and driver. */
  UNMASKED_RENDERER_WEBGL: number;
}

/** A parameter as JSON: typed arrays become plain arrays, unknown kinds become `null`. */
function toJson(value: unknown): JsonValue {
  if (ArrayBuffer.isView(value)) return Array.from(value as unknown as ArrayLike<number>);
  if (["string", "number", "boolean"].includes(typeof value)) return value as JsonValue;
  return null;
}

/**
 * Asks the 3D graphics interface which GPU and driver draw the page (the "unmasked" vendor and
 * renderer, where the browser reveals them), plus its limits and supported extensions. The card
 * shows the renderer, e.g. "ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Pro)", or only the vendor
 * when the model is hidden (Safari says "Apple GPU"). `unsupported` without WebGL.
 *
 * @example
 * await collectWebGl();
 */
export async function collectWebGl(
  source: WebGlSource = globalThis as unknown as WebGlSource,
): Promise<SignalReading> {
  const canvas = source.document?.createElement("canvas") as HTMLCanvasElement | undefined;
  const gl = (canvas?.getContext("webgl") ?? canvas?.getContext("experimental-webgl")) as unknown as
    | (WebGlContext & Record<string, unknown>)
    | null;
  if (!gl) return { status: "unsupported" };

  const read = (name: string) => {
    const enumValue = gl[name];
    return typeof enumValue === "number" ? toJson(gl.getParameter(enumValue)) : null;
  };
  const debug = gl.getExtension("WEBGL_debug_renderer_info") as DebugRendererInfo | null;
  const unmaskedVendor = debug ? toJson(gl.getParameter(debug.UNMASKED_VENDOR_WEBGL)) : null;
  const unmaskedRenderer = debug ? toJson(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)) : null;
  const parameters = Object.fromEntries(WEBGL_PARAMETERS.map((name) => [name, read(name)]));
  const extensions = [...(gl.getSupportedExtensions() ?? [])].sort();
  // Free the GPU context right away; browsers allow only a few at a time.
  (gl.getExtension("WEBGL_lose_context") as { loseContext?: () => void } | null)?.loseContext?.();

  const vendor = String(unmaskedVendor ?? parameters.VENDOR ?? "?");
  return {
    status: "ok",
    value: { unmaskedVendor, unmaskedRenderer, parameters, extensions },
    summary:
      typeof unmaskedRenderer === "string" && unmaskedRenderer !== ""
        ? { key: "webgl", params: { renderer: unmaskedRenderer } }
        : { key: "webglHidden", params: { vendor } },
  };
}
