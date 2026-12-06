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

  it("lists the codecs WebRTC calls can use, in the browser's order, without duplicates", async () => {
    const reading = await collectCodecs({
      document: documentPlaying(),
      RTCRtpSender: {
        getCapabilities: (kind) =>
          kind === "audio"
            ? { codecs: [{ mimeType: "audio/opus" }, { mimeType: "audio/G722" }] }
            : {
                codecs: [
                  { mimeType: "video/VP8" },
                  { mimeType: "video/rtx" },
                  { mimeType: "video/H264" },
                  { mimeType: "video/rtx" },
                  { mimeType: "video/AV1" },
                ],
              },
      },
    });

    expect(reading.status === "ok" && reading.value).toMatchObject({
      rtc: {
        audio: ["audio/opus", "audio/G722"],
        video: ["video/VP8", "video/rtx", "video/H264", "video/AV1"],
      },
    });
  });

  it.each([
    ["no RTCRtpSender", {}],
    [
      "capabilities that throw",
      {
        RTCRtpSender: {
          getCapabilities: () => {
            throw new Error("no");
          },
        },
      },
    ],
    ["null capabilities", { RTCRtpSender: { getCapabilities: () => null } }],
  ])("stores the WebRTC codecs as null with %s", async (_, rtc) => {
    const reading = await collectCodecs({ document: documentPlaying(), ...rtc });

    expect(reading.status === "ok" && reading.value).toMatchObject({ rtc: null });
  });

  it("skips codec entries that are not text", async () => {
    const reading = await collectCodecs({
      document: documentPlaying(),
      RTCRtpSender: {
        getCapabilities: () => ({
          codecs: [{ mimeType: "audio/opus" }, { mimeType: 7 as unknown as string }, {} as never],
        }),
      },
    });

    expect(reading.status === "ok" && reading.value).toMatchObject({
      rtc: { audio: ["audio/opus"], video: ["audio/opus"] },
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
