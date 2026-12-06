import { describe, expect, it, vi } from "vitest";
import {
  WEBGL_RENDER_SHOWN_HASH_LENGTH,
  WEBGL_RENDER_SIZE,
} from "@/signals/webgl-render/constants/webgl-render.constants";
import { collectWebGlRender } from "@/signals/webgl-render/services/webgl-render-signal.service";

/**
 * A fake WebGL context whose `readPixels` fills the buffer through `paint` (called with the number of
 * the read, starting at 0) and that records whether it was freed.
 */
function fakeGl(paint: (pixels: Uint8Array, read: number) => void, linked = true) {
  let reads = 0;
  const loseContext = vi.fn();
  const gl = {
    VERTEX_SHADER: 1,
    FRAGMENT_SHADER: 2,
    ARRAY_BUFFER: 3,
    STATIC_DRAW: 4,
    FLOAT: 5,
    TRIANGLES: 6,
    RGBA: 7,
    UNSIGNED_BYTE: 8,
    COLOR_BUFFER_BIT: 9,
    LINK_STATUS: 10,
    createShader: () => ({}),
    shaderSource: () => {},
    compileShader: () => {},
    createProgram: () => ({}),
    attachShader: () => {},
    linkProgram: () => {},
    getProgramParameter: () => linked,
    useProgram: () => {},
    createBuffer: () => ({}),
    bindBuffer: () => {},
    bufferData: () => {},
    getAttribLocation: () => 0,
    enableVertexAttribArray: () => {},
    vertexAttribPointer: () => {},
    viewport: () => {},
    clearColor: () => {},
    clear: () => {},
    drawArrays: () => {},
    readPixels: (
      _x: number,
      _y: number,
      _w: number,
      _h: number,
      _f: number,
      _t: number,
      pixels: Uint8Array,
    ) => {
      paint(pixels, reads);
      reads += 1;
    },
    getExtension: (name: string) => (name === "WEBGL_lose_context" ? { loseContext } : null),
  };
  return { gl, loseContext };
}

/** A document whose canvases return `gl` for WebGL. */
const documentWith = (gl: unknown) => ({
  createElement: () => ({ getContext: () => gl, width: 0, height: 0 }) as unknown as HTMLElement,
});

const gradient = (pixels: Uint8Array) => {
  pixels.forEach((_, index) => {
    pixels[index] = index % 251;
  });
};

describe("collectWebGlRender", () => {
  it("renders a small 3D scene twice, hashes its pixels and frees the contexts", async () => {
    const { gl, loseContext } = fakeGl(gradient);

    const reading = await collectWebGlRender({ document: documentWith(gl) });

    expect(reading.status).toBe("ok");
    if (reading.status !== "ok") return;
    expect(reading.value).toMatch(/^[0-9a-f]{64}$/);
    expect(reading.randomised).toBe(false);
    expect(reading.summary.key).toBe("webglRender");
    expect(String(reading.summary.params?.hash).replaceAll(" ", "")).toHaveLength(
      WEBGL_RENDER_SHOWN_HASH_LENGTH,
    );
    expect(loseContext).toHaveBeenCalledTimes(2);
  });

  it("reads the whole canvas", async () => {
    let size = 0;
    const { gl } = fakeGl((pixels) => {
      size = pixels.length;
      gradient(pixels);
    });

    await collectWebGlRender({ document: documentWith(gl) });

    expect(size).toBe(WEBGL_RENDER_SIZE * WEBGL_RENDER_SIZE * 4);
  });

  it("marks the reading randomised when the two renders differ (Brave, Firefox noise)", async () => {
    const { gl } = fakeGl((pixels, read) => {
      gradient(pixels);
      pixels[0] = read;
    });

    const reading = await collectWebGlRender({ document: documentWith(gl) });

    expect(reading).toMatchObject({
      status: "ok",
      randomised: true,
      summary: { key: "webglRenderRandomised" },
    });
  });

  it("is blocked when the pixels come back empty", async () => {
    const { gl } = fakeGl(() => {});

    await expect(collectWebGlRender({ document: documentWith(gl) })).resolves.toEqual({
      status: "blocked",
    });
  });

  it("fails when the shaders do not link", async () => {
    const { gl } = fakeGl(gradient, false);

    await expect(collectWebGlRender({ document: documentWith(gl) })).resolves.toEqual({
      status: "failed",
    });
  });

  it("is blocked when reading the pixels throws", async () => {
    const { gl } = fakeGl(() => {
      throw new DOMException("denied", "SecurityError");
    });

    await expect(collectWebGlRender({ document: documentWith(gl) })).resolves.toEqual({
      status: "blocked",
    });
  });

  it.each([
    ["no WebGL", { document: documentWith(null) }],
    ["no document", {}],
  ])("is unsupported with %s", async (_, source) => {
    await expect(collectWebGlRender(source)).resolves.toEqual({ status: "unsupported" });
  });
});
