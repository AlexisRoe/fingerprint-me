import { describe, expect, it, vi } from "vitest";
import { collectWebGl } from "@/signals/webgl/services/webgl-signal.service";

const UNMASKED_VENDOR = 0x9245;
const UNMASKED_RENDERER = 0x9246;

/** A fake WebGL context; `debug` decides whether the real GPU is revealed. */
function fakeGl(debug: boolean) {
  const loseContext = vi.fn();
  const values: Record<number, unknown> = {
    1: "WebKit",
    2: "WebKit WebGL",
    3: 16384,
    4: new Int32Array([16384, 16384]),
    [UNMASKED_VENDOR]: "Google Inc. (Apple)",
    [UNMASKED_RENDERER]: "ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Pro)",
  };
  const gl = {
    VENDOR: 1,
    RENDERER: 2,
    MAX_TEXTURE_SIZE: 3,
    MAX_VIEWPORT_DIMS: 4,
    getParameter: (parameter: number) => values[parameter] ?? null,
    getExtension: (name: string) => {
      if (name === "WEBGL_debug_renderer_info" && debug) {
        return {
          UNMASKED_VENDOR_WEBGL: UNMASKED_VENDOR,
          UNMASKED_RENDERER_WEBGL: UNMASKED_RENDERER,
        };
      }
      if (name === "WEBGL_lose_context") return { loseContext };
      return null;
    },
    getSupportedExtensions: () => ["WEBGL_lose_context", "ANGLE_instanced_arrays"],
    VERTEX_SHADER: 10,
    FRAGMENT_SHADER: 11,
    LOW_FLOAT: 20,
    MEDIUM_FLOAT: 21,
    HIGH_FLOAT: 22,
    LOW_INT: 23,
    MEDIUM_INT: 24,
    HIGH_INT: 25,
    getShaderPrecisionFormat: (shader: number, precision: number) =>
      shader === 11 && precision === 22
        ? { rangeMin: 127, rangeMax: 127, precision: 23 }
        : precision === 25
          ? null
          : { rangeMin: 15, rangeMax: 15, precision: 10 },
  };
  return { gl, loseContext };
}

/** A document whose canvases return `gl` for WebGL. */
const documentWith = (gl: unknown) => ({
  createElement: () => ({ getContext: () => gl }) as unknown as HTMLElement,
});

describe("collectWebGl", () => {
  it("reads the real GPU, the limits and the extensions, then frees the context", async () => {
    const { gl, loseContext } = fakeGl(true);

    const reading = await collectWebGl({ document: documentWith(gl) });

    expect(reading.status).toBe("ok");
    if (reading.status !== "ok") return;
    expect(reading.summary).toEqual({
      key: "webgl",
      params: { renderer: "ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Pro)" },
    });
    expect(reading.value).toMatchObject({
      unmaskedVendor: "Google Inc. (Apple)",
      parameters: {
        VENDOR: "WebKit",
        MAX_TEXTURE_SIZE: 16384,
        MAX_VIEWPORT_DIMS: [16384, 16384],
        VERSION: null,
      },
      extensions: ["ANGLE_instanced_arrays", "WEBGL_lose_context"],
    });
    expect(loseContext).toHaveBeenCalledOnce();
  });

  it("reads the shader precision of every number type in vertex and fragment shaders", async () => {
    const reading = await collectWebGl({ document: documentWith(fakeGl(true).gl) });

    expect(reading.status === "ok" && reading.value).toMatchObject({
      shaderPrecision: {
        vertex: { LOW_FLOAT: [15, 15, 10], HIGH_FLOAT: [15, 15, 10], HIGH_INT: null },
        fragment: { HIGH_FLOAT: [127, 127, 23], MEDIUM_INT: [15, 15, 10], HIGH_INT: null },
      },
    });
  });

  it("stores the shader precision as null where the browser cannot report it", async () => {
    const { gl } = fakeGl(true);
    const reading = await collectWebGl({
      document: documentWith({ ...gl, getShaderPrecisionFormat: undefined }),
    });

    expect(reading.status === "ok" && reading.value).toMatchObject({ shaderPrecision: null });
  });

  it("stores a precision format that throws as null", async () => {
    const { gl } = fakeGl(true);
    const reading = await collectWebGl({
      document: documentWith({
        ...gl,
        getShaderPrecisionFormat: () => {
          throw new Error("context lost");
        },
      }),
    });

    expect(reading.status === "ok" && reading.value).toMatchObject({ shaderPrecision: null });
  });

  it("shows only the vendor when the browser hides the model", async () => {
    const reading = await collectWebGl({ document: documentWith(fakeGl(false).gl) });

    expect(reading.status === "ok" && reading.summary).toEqual({
      key: "webglHidden",
      params: { vendor: "WebKit" },
    });
    expect(reading.status === "ok" && reading.value).toMatchObject({ unmaskedRenderer: null });
  });

  it.each([
    ["no WebGL", { document: documentWith(null) }],
    ["no document", {}],
  ])("is unsupported with %s", async (_, source) => {
    await expect(collectWebGl(source)).resolves.toEqual({ status: "unsupported" });
  });
});
