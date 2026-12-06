import type { SignalReading } from "@/signals/types/signal.types";

/** The browser globals the media devices signal reads. */
export interface MediaDevicesSource {
  /** The browser's `navigator`. */
  navigator?: {
    /** Media device access; missing in insecure contexts and old browsers. */
    mediaDevices?: {
      /** Lists devices; without permission only their kinds are meaningful. */
      enumerateDevices?: () => Promise<ReadonlyArray<{ kind: string }>>;
    };
  };
  /** `document`, for the page's own Permissions Policy (Chromium's `featurePolicy`). */
  document?: {
    /** Chromium's view of the page's Permissions Policy. */
    featurePolicy?: {
      /** Whether the page may use a feature such as `"camera"`. */
      allowsFeature: (feature: string) => boolean;
    };
  };
}

/**
 * Counts connected cameras, microphones and speakers (names stay hidden without permission). Returns
 * `blocked` when the page's own Permissions Policy forbids camera and microphone (this site does, for
 * safety), because the browser then hides those devices and a count of zero would be misleading;
 * `unsupported` without `enumerateDevices`; `blocked` when listing is refused.
 *
 * @param source Defaults to the browser window; tests pass a fake.
 * @example
 * await collectMediaDevices(); // summary "1 cameras · 2 microphones · 3 speakers"
 */
export async function collectMediaDevices(
  source: MediaDevicesSource = globalThis as unknown as MediaDevicesSource,
): Promise<SignalReading> {
  const enumerate = source.navigator?.mediaDevices?.enumerateDevices;
  if (!enumerate) return { status: "unsupported" };

  const policy = source.document?.featurePolicy;
  if (policy && !policy.allowsFeature("camera") && !policy.allowsFeature("microphone")) {
    return { status: "blocked" };
  }

  let devices: ReadonlyArray<{ kind: string }>;
  try {
    devices = await enumerate.call(source.navigator?.mediaDevices);
  } catch {
    return { status: "blocked" };
  }
  const count = (kind: string) => devices.filter((device) => device.kind === kind).length;
  const value = {
    cameras: count("videoinput"),
    microphones: count("audioinput"),
    speakers: count("audiooutput"),
  };

  return {
    status: "ok",
    value,
    summary: {
      key: "mediaDevices",
      params: {
        cameras: { token: "cameraCount", count: value.cameras },
        microphones: { token: "microphoneCount", count: value.microphones },
        speakers: { token: "speakerCount", count: value.speakers },
      },
    },
  };
}
