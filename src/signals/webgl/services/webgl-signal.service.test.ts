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
