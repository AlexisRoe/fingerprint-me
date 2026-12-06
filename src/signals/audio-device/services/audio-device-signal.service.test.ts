import { describe, expect, it, vi } from "vitest";
import {
  type AudioContextLike,
  collectAudioDevice,
} from "@/signals/audio-device/services/audio-device-signal.service";

/** An AudioContext class that reports `fields` and records whether it was closed. */
function contextClass(fields: Partial<AudioContextLike>, close = vi.fn(async () => {})) {
  const Context = class {
    sampleRate = 48000;
    baseLatency = 0.005333;
    outputLatency = 0.0213;
    destination = { maxChannelCount: 2 };
    close = close;
    constructor() {
      Object.assign(this, fields);
    }
  };
  return { Context, close };
}

describe("collectAudioDevice", () => {
  it("reads the output's sample rate, latencies and channel count, then closes the context", async () => {
    const { Context, close } = contextClass({});

    const reading = await collectAudioDevice({ AudioContext: Context });

    expect(reading).toEqual({
      status: "ok",
      value: { sampleRate: 48000, baseLatency: 0.005333, outputLatency: 0.0213, maxChannels: 2 },
      summary: { key: "audioDevice", params: { rate: 48000, count: 2 } },
    });
    expect(close).toHaveBeenCalledOnce();
  });

  it("uses the prefixed constructor of older Safari", async () => {
    const { Context } = contextClass({ sampleRate: 44100 });

    const reading = await collectAudioDevice({ webkitAudioContext: Context });

    expect(reading.status === "ok" && reading.value).toMatchObject({ sampleRate: 44100 });
  });

  it.each([
    ["NaN latency", { outputLatency: Number.NaN }, { outputLatency: null }],
    [
      "missing latencies",
      { baseLatency: undefined, outputLatency: undefined },
      { baseLatency: null },
    ],
    ["a negative channel count", { destination: { maxChannelCount: -1 } }, { maxChannels: null }],
  ])("stores %s as null", async (_, fields, expected) => {
    const { Context } = contextClass(fields as Partial<AudioContextLike>);

    const reading = await collectAudioDevice({ AudioContext: Context });

    expect(reading.status === "ok" && reading.value).toMatchObject(expected);
  });

  it("still answers when closing the context fails", async () => {
    const { Context } = contextClass(
      {},
      vi.fn(async () => {
        throw new Error("already closed");
      }),
    );

    expect((await collectAudioDevice({ AudioContext: Context })).status).toBe("ok");
  });

  it("is blocked when the constructor throws (audio switched off by policy)", async () => {
    const Throwing = class {
      constructor() {
        throw new DOMException("not allowed", "NotAllowedError");
      }
    };

    await expect(
      collectAudioDevice({ AudioContext: Throwing as unknown as new () => AudioContextLike }),
    ).resolves.toEqual({ status: "blocked" });
  });

  it.each([
    ["zero", 0],
    ["a string", "48000"],
    ["NaN", Number.NaN],
  ])("is blocked when the sample rate is %s", async (_, sampleRate) => {
    const { Context } = contextClass({ sampleRate: sampleRate as number });

    await expect(collectAudioDevice({ AudioContext: Context })).resolves.toEqual({
      status: "blocked",
    });
  });

  it("is unsupported without Web Audio", async () => {
    await expect(collectAudioDevice({})).resolves.toEqual({ status: "unsupported" });
  });
});
