import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DECODING_CONFIGS,
  DRM_KEY_SYSTEMS,
  ENCODING_CONFIGS,
} from "@/signals/media-capabilities/constants/media-capabilities.constants";
import { collectMediaCapabilities } from "@/signals/media-capabilities/services/media-capabilities-signal.service";

afterEach(() => {
  vi.useRealTimers();
});

/** A capabilities answer. */
const answer = (supported: boolean, smooth: boolean, powerEfficient: boolean) =>
  Promise.resolve({ supported, smooth, powerEfficient });

/** MediaCapabilities that decode `efficient` types in hardware and the rest in software. */
const capabilities = (...efficient: string[]) => ({
  decodingInfo: (config: { video?: { contentType: string }; audio?: { contentType: string } }) => {
    const type = config.video?.contentType ?? config.audio?.contentType ?? "";
    return efficient.includes(type) ? answer(true, true, true) : answer(true, false, false);
  },
  encodingInfo: () => answer(false, false, false),
});

const H264 = DECODING_CONFIGS.h264.video?.contentType ?? "";

describe("collectMediaCapabilities", () => {
  it("records how each format decodes and encodes and which DRM systems answer", async () => {
    const reading = await collectMediaCapabilities({
      navigator: {
        mediaCapabilities: capabilities(H264),
        requestMediaKeySystemAccess: (keySystem) =>
          keySystem === DRM_KEY_SYSTEMS.widevine
            ? Promise.resolve({})
            : Promise.reject(new Error()),
      },
    });

    expect(reading.status).toBe("ok");
    if (reading.status !== "ok") return;
    expect(reading.value).toMatchObject({
      decoding: { h264: "efficient", av1: "supported" },
      encoding: Object.fromEntries(Object.keys(ENCODING_CONFIGS).map((name) => [name, "no"])),
      drm: { widevine: true, playready: false, fairplay: false, clearkey: false },
    });
    expect(reading.summary).toEqual({
      key: "mediaCapabilities",
      params: {
        efficient: 1,
        tested: Object.keys(DECODING_CONFIGS).length,
        drm: "Widevine",
      },
    });
  });

  it.each([
    [true, true, true, "efficient"],
    [true, true, false, "smooth"],
    [true, false, false, "supported"],
    [false, false, false, "no"],
  ])(
    "rates supported=%s smooth=%s powerEfficient=%s as %s",
    async (supported, smooth, power, rating) => {
      const reading = await collectMediaCapabilities({
        navigator: {
          mediaCapabilities: {
            decodingInfo: () => answer(supported, smooth, power),
            encodingInfo: () => answer(supported, smooth, power),
          },
        },
      });

      expect(reading.status === "ok" && reading.value).toMatchObject({
        decoding: { h264: rating },
        encoding: { vp8: rating },
      });
    },
  );

  it("shows no DRM and stores it as null where EME is missing (insecure page, Tor)", async () => {
    const reading = await collectMediaCapabilities({
      navigator: { mediaCapabilities: capabilities() },
    });

    expect(reading.status === "ok" && reading.value).toMatchObject({ drm: null });
    expect(reading.status === "ok" && reading.summary.params?.drm).toEqual({ token: "drmNone" });
  });

  it("records a check that rejects or answers garbage as null", async () => {
    const reading = await collectMediaCapabilities({
      navigator: {
        mediaCapabilities: {
          decodingInfo: () => Promise.reject(new TypeError("unsupported config")),
          encodingInfo: () => Promise.resolve("yes" as never),
        },
      },
    });

    expect(reading.status === "ok" && reading.value).toMatchObject({
      decoding: { h264: null },
      encoding: { vp8: null },
    });
  });

  it("gives up on a check that never answers", async () => {
    vi.useFakeTimers();
    const pending = collectMediaCapabilities({
      navigator: {
        mediaCapabilities: {
          decodingInfo: () => new Promise(() => {}),
          encodingInfo: () => new Promise(() => {}),
        },
        requestMediaKeySystemAccess: () => new Promise(() => {}),
      },
    });

    await vi.runAllTimersAsync();

    expect(await pending).toMatchObject({
      status: "ok",
      value: { decoding: { h264: null }, drm: { widevine: false } },
    });
  });

  it("is unsupported without MediaCapabilities", async () => {
    await expect(collectMediaCapabilities({ navigator: {} })).resolves.toEqual({
      status: "unsupported",
    });
    await expect(collectMediaCapabilities({})).resolves.toEqual({ status: "unsupported" });
  });
});
