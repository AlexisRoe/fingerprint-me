import { describe, expect, it } from "vitest";
import { collectCanvas, showTestImage } from "@/signals/canvas/services/canvas-signal.service";

/** What one fake canvas returns, given whether anything was drawn and its call number. */
type Pixels = (drawn: boolean, call: number) => string;

/** A document whose canvases return `pixels` from `toDataURL`. */
function documentWith(pixels: Pixels, options: { noContext?: boolean; throws?: boolean } = {}) {
  let calls = 0;
  return {
    createElement: () => {
      let drawn = false;
      const context = new Proxy(
        {},
        {
          get: () => () => {
            drawn = true;
          },
          set: () => true,
        },
      );
      return {
        width: 0,
        height: 0,
        getContext: () => (options.noContext ? null : context),
        toDataURL: () => {
          if (options.throws) throw new DOMException("tainted", "SecurityError");
          calls += 1;
          return pixels(drawn, calls);
        },
      } as unknown as HTMLElement;
    },
  };
}

/** The same image every time, blank when nothing was drawn. */
const stable: Pixels = (drawn) =>
  drawn ? "data:image/png;base64,DRAWN" : "data:image/png;base64,BLANK";

describe("collectCanvas", () => {
  it("hashes the text and shape drawings", async () => {
    const reading = await collectCanvas({ document: documentWith(stable) });

    expect(reading.status).toBe("ok");
    if (reading.status !== "ok") return;
    expect(reading.value).toEqual({
      text: expect.stringMatching(/^[0-9a-f]{64}$/),
      geometry: expect.stringMatching(/^[0-9a-f]{64}$/),
    });
    expect(reading.randomised).toBe(false);
    expect(reading.summary.key).toBe("canvas");
    expect(reading.summary.params?.hash).toMatch(/^[0-9a-f]{4} [0-9a-f]{4} [0-9a-f]{4}$/);
  });

  it("gives the same value on every read in an unprotected browser", async () => {
    const first = await collectCanvas({ document: documentWith(stable) });
    const second = await collectCanvas({ document: documentWith(stable) });

    expect(first).toEqual(second);
  });

  it("marks the reading randomised when two drawings differ (noise)", async () => {
    const noisy: Pixels = (drawn, call) => (drawn ? `data:image/png;base64,NOISE${call}` : "BLANK");

    const reading = await collectCanvas({ document: documentWith(noisy) });

    expect(reading).toMatchObject({
      status: "ok",
      randomised: true,
      summary: { key: "canvasRandomised" },
    });
  });

  it("is blocked when the drawing comes back blank", async () => {
    const blank: Pixels = () => "data:image/png;base64,BLANK";

    await expect(collectCanvas({ document: documentWith(blank) })).resolves.toEqual({
      status: "blocked",
    });
  });

  it("is blocked when reading the pixels is refused", async () => {
    await expect(
      collectCanvas({ document: documentWith(stable, { throws: true }) }),
    ).resolves.toEqual({
      status: "blocked",
    });
  });

  it.each([
    ["no 2D canvas", { document: documentWith(stable, { noContext: true }) }],
    ["no document", {}],
  ])("is unsupported with %s", async (_, source) => {
    await expect(collectCanvas(source)).resolves.toEqual({ status: "unsupported" });
  });
});

describe("showTestImage", () => {
  it.each([
    ["text", 240, 60],
    ["shapes", 122, 110],
  ] as const)("draws the %s image at the size that is measured", (image, width, height) => {
    const canvas = documentWith(stable).createElement() as unknown as HTMLCanvasElement;

    showTestImage(canvas, image);

    expect([canvas.width, canvas.height]).toEqual([width, height]);
    expect(canvas.toDataURL()).toContain("DRAWN");
  });

  it("does nothing without 2D support", () => {
    const canvas = documentWith(stable, {
      noContext: true,
    }).createElement() as unknown as HTMLCanvasElement;

    expect(() => showTestImage(canvas, "text")).not.toThrow();
    expect(canvas.toDataURL()).toContain("BLANK");
  });
});
