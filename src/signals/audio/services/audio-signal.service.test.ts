import { describe, expect, it } from "vitest";
import {
  type AudioSource,
  collectAudio,
  type OfflineAudioContextConstructor,
} from "@/signals/audio/services/audio-signal.service";

/** A fake OfflineAudioContext whose n-th rendering is filled with `fill(n)`. */
function fakeContext(
  fill: (render: number) => number,
  fail = false,
): OfflineAudioContextConstructor {
  let renders = 0;
  const param = () => ({ value: 0 });
  const node = () => ({ connect: () => {}, start: () => {} });
  return class {
    destination = {};
    length: number;
    constructor(_channels: number, length: number) {
      this.length = length;
    }
    createOscillator() {
      return { ...node(), type: "", frequency: param() };
    }
    createDynamicsCompressor() {
      return {
        ...node(),
        threshold: param(),
        knee: param(),
        ratio: param(),
        attack: param(),
        release: param(),
      };
    }
    async startRendering() {
      if (fail) throw new DOMException("not allowed", "NotSupportedError");
      renders += 1;
      const data = new Float32Array(this.length).fill(fill(renders));
      return { getChannelData: () => data };
    }
  } as unknown as OfflineAudioContextConstructor;
}

describe("collectAudio", () => {
  it("sums the rendered tail of the test tone", async () => {
    const reading = await collectAudio({ OfflineAudioContext: fakeContext(() => -0.25) });

    expect(reading).toEqual({
      status: "ok",
      value: 125,
      summary: { key: "audio", params: { sum: "125" } },
      randomised: false,
    });
  });

  it("marks the reading randomised when two renderings differ (noise)", async () => {
    const reading = await collectAudio({ OfflineAudioContext: fakeContext((n) => 0.25 + n / 1e6) });

    expect(reading).toMatchObject({ randomised: true, summary: { key: "audioRandomised" } });
  });

  it("uses the prefixed constructor of older Safari", async () => {
    const reading = await collectAudio({ webkitOfflineAudioContext: fakeContext(() => 0.5) });

    expect(reading.status).toBe("ok");
  });

  it.each([
    ["rendering fails", fakeContext(() => 1, true)],
    ["the result is silence", fakeContext(() => 0)],
  ])("is blocked when %s", async (_, Context) => {
    await expect(collectAudio({ OfflineAudioContext: Context })).resolves.toEqual({
      status: "blocked",
    });
  });

  it("is unsupported without Web Audio", async () => {
    await expect(collectAudio({} as AudioSource)).resolves.toEqual({ status: "unsupported" });
  });
});
