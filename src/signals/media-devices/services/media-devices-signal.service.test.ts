import { describe, expect, it } from "vitest";
import { collectMediaDevices } from "@/signals/media-devices/services/media-devices-signal.service";

/** A navigator whose device list is `kinds`. */
const withDevices = (...kinds: string[]) => ({
  mediaDevices: { enumerateDevices: async () => kinds.map((kind) => ({ kind })) },
});

describe("collectMediaDevices", () => {
  it("counts cameras, microphones and speakers", async () => {
    const reading = await collectMediaDevices({
      navigator: withDevices("videoinput", "audioinput", "audioinput", "audiooutput"),
    });

    expect(reading).toEqual({
      status: "ok",
      value: { cameras: 1, microphones: 2, speakers: 1 },
      summary: {
        key: "mediaDevices",
        params: {
          cameras: { token: "cameraCount", count: 1 },
          microphones: { token: "microphoneCount", count: 2 },
          speakers: { token: "speakerCount", count: 1 },
        },
      },
    });
  });

  it("is blocked when the page's own policy forbids camera and microphone", async () => {
    const reading = await collectMediaDevices({
      navigator: withDevices("videoinput"),
      document: { featurePolicy: { allowsFeature: () => false } },
    });

    expect(reading).toEqual({ status: "blocked" });
  });

  it("counts when the policy allows at least one of them", async () => {
    const reading = await collectMediaDevices({
      navigator: withDevices("audioinput"),
      document: { featurePolicy: { allowsFeature: (feature) => feature === "microphone" } },
    });

    expect(reading.status).toBe("ok");
  });

  it("is blocked when listing is refused", async () => {
    const reading = await collectMediaDevices({
      navigator: {
        mediaDevices: {
          enumerateDevices: async () => {
            throw new DOMException("denied", "NotAllowedError");
          },
        },
      },
    });

    expect(reading).toEqual({ status: "blocked" });
  });

  it.each([
    ["no navigator", {}],
    ["no media devices", { navigator: {} }],
    ["no enumerateDevices", { navigator: { mediaDevices: {} } }],
  ])("is unsupported with %s", async (_, source) => {
    await expect(collectMediaDevices(source)).resolves.toEqual({ status: "unsupported" });
  });
});
