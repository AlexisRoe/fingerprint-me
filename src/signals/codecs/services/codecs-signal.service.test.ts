import { describe, expect, it } from "vitest";
import { PLAYBACK_TYPES, RECORDING_TYPES } from "@/signals/codecs/constants/codecs.constants";
import { collectCodecs } from "@/signals/codecs/services/codecs-signal.service";

/** A document whose media elements answer `probably` for `playable` types and `""` otherwise. */
const documentPlaying = (...playable: string[]) => ({
  createElement: () =>
    ({ canPlayType: (type: string) => (playable.includes(type) ? "probably" : "") }) as never,
});

describe("collectCodecs", () => {
  it("records each playback and recording answer and counts the supported ones", async () => {
    const reading = await collectCodecs({
      document: documentPlaying("audio/mpeg", "audio/wav"),
      MediaRecorder: { isTypeSupported: (type) => type.startsWith("video/webm") },
    });

    expect(reading.status).toBe("ok");
    if (reading.status !== "ok") return;
    expect(reading.value).toMatchObject({
      playback: { "audio/mpeg": "probably", "audio/aac": "" },
      recording: { "video/webm; codecs=vp8": true, "audio/mp4": false },
    });
    expect(reading.summary).toEqual({
      key: "codecs",
      params: { supported: 5, tested: PLAYBACK_TYPES.length + RECORDING_TYPES.length },
    });
  });

  it("tests playback only where recording is unavailable", async () => {
    const reading = await collectCodecs({ document: documentPlaying() });

    expect(reading.status === "ok" && reading.value).toMatchObject({ recording: null });
    expect(reading.status === "ok" && reading.summary.params).toEqual({
      supported: 0,
      tested: PLAYBACK_TYPES.length,
    });
  });

  it("is unsupported without a document", async () => {
    await expect(collectCodecs({})).resolves.toEqual({ status: "unsupported" });
  });
});
