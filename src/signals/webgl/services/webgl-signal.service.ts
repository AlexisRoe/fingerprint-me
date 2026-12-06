import type { JsonValue, SignalReading } from "@/signals/types/signal.types";
import {
  WEBGL_PARAMETERS,
  WEBGL_PRECISION_TYPES,
  WEBGL_SHADER_STAGES,
} from "@/signals/webgl/constants/webgl.constants";

/** The parts of a WebGL context the signal uses. */
export interface WebGlContext {
  /** Reads a parameter by its enum. */
  getParameter: (parameter: number) => unknown;
  /** Returns an extension object, or `null` when unsupported or hidden. */
  getExtension: (name: string) => unknown;
  /** Names of all supported extensions. */
  getSupportedExtensions: () => string[] | null;
  /** Range and precision of a number type in a shader stage; `null` when unknown. */
  getShaderPrecisionFormat?: (shaderType: number, precisionType: number) => PrecisionFormat | null;
}

/** What `getShaderPrecisionFormat` answers. */
interface PrecisionFormat {
  /** Log2 of the smallest representable magnitude. */
  rangeMin: number;
  /** Log2 of the largest representable magnitude. */
  rangeMax: number;
  /** Bits of precision (0 for integers). */
  precision: number;
}

/** `[rangeMin, rangeMax, precision]` per number type, per shader stage; `null` per unknown entry. */
type PrecisionTable = Record<string, Record<string, [number, number, number] | null>>;

/**
 * The precision table of both shader stages, or `null` when the browser cannot report it or the call
 * throws (lost context).
 */
function readPrecision(gl: WebGlContext & Record<string, unknown>): PrecisionTable | null {
  const read = gl.getShaderPrecisionFormat;
  if (typeof read !== "function") return null;
  try {
    return Object.fromEntries(
      Object.entries(WEBGL_SHADER_STAGES).map(([stage, stageEnum]) => [
        stage,
        Object.fromEntries(
          WEBGL_PRECISION_TYPES.map((type) => {
            const format = read.call(gl, gl[stageEnum] as number, gl[type] as number);
            return [
              type,
              format ? [format.rangeMin, format.rangeMax, format.precision] : null,
            ] as const;
          }),
        ),
      ]),
    );
  } catch {
    return null;
  }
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
 * renderer, where the browser reveals them), plus its limits, supported extensions and the number
 * precision of its shaders. The card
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
  const shaderPrecision = readPrecision(gl);
  // Free the GPU context right away; browsers allow only a few at a time.
  (gl.getExtension("WEBGL_lose_context") as { loseContext?: () => void } | null)?.loseContext?.();

  const vendor = String(unmaskedVendor ?? parameters.VENDOR ?? "?");
  return {
    status: "ok",
    value: { unmaskedVendor, unmaskedRenderer, parameters, extensions, shaderPrecision },
    summary:
      typeof unmaskedRenderer === "string" && unmaskedRenderer !== ""
        ? { key: "webgl", params: { renderer: unmaskedRenderer } }
        : { key: "webglHidden", params: { vendor } },
  };
}
