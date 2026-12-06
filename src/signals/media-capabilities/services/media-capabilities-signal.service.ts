import { MEDIA_CAPABILITIES_TIMEOUT_MS } from "@/app/config/fingerprint.config";
import {
  DECODING_CONFIGS,
  DRM_CONFIG,
  DRM_KEY_SYSTEMS,
  DRM_LABELS,
  ENCODING_CONFIGS,
} from "@/signals/media-capabilities/constants/media-capabilities.constants";
import type { SignalReading } from "@/signals/types/signal.types";

/** What the browser answers about one format. */
interface CapabilityAnswer {
  /** Whether it can be played or recorded at all. */
  supported: boolean;
  /** Whether it runs without dropped frames. */
  smooth: boolean;
  /** Whether it runs on dedicated hardware, sparing the battery. */
  powerEfficient: boolean;
}

/** How well a format works: hardware (`efficient`), `smooth` in software, merely `supported`, or `no`. */
type Rating = "efficient" | "smooth" | "supported" | "no";

/** The browser globals the media capabilities signal uses. */
export interface MediaCapabilitiesSource {
  /** The browser's `navigator`. */
  navigator?: {
    /** The Media Capabilities API; missing in older browsers. */
    mediaCapabilities?: {
      /** How well a format plays. */
      decodingInfo: (config: MediaDecodingConfiguration) => Promise<CapabilityAnswer>;
      /** How well a format records. */
      encodingInfo: (config: MediaEncodingConfiguration) => Promise<CapabilityAnswer>;
    };
    /** Encrypted Media Extensions: resolves when the DRM system is available; missing without EME. */
    requestMediaKeySystemAccess?: (
      keySystem: string,
      configurations: MediaKeySystemConfiguration[],
    ) => Promise<unknown>;
  };
}

/** Marks an answer that did not arrive in time. */
const TIMED_OUT = Symbol("timed out");

/** The promise's value, or `TIMED_OUT` after `MEDIA_CAPABILITIES_TIMEOUT_MS`. */
function withTimeout<T>(promise: Promise<T>): Promise<T | typeof TIMED_OUT> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<typeof TIMED_OUT>((resolve) => {
    timer = setTimeout(() => resolve(TIMED_OUT), MEDIA_CAPABILITIES_TIMEOUT_MS);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/** The rating of an answer, or `null` when it is missing, late or not of the expected shape. */
async function rate(ask: () => Promise<CapabilityAnswer>): Promise<Rating | null> {
  try {
    const answer = await withTimeout(ask());
    if (typeof answer !== "object" || answer === null || typeof answer.supported !== "boolean") {
      return null;
    }
    if (!answer.supported) return "no";
    if (answer.powerEfficient === true) return "efficient";
    return answer.smooth === true ? "smooth" : "supported";
  } catch {
    return null;
  }
}

/** Whether the DRM system grants access in time; a refusal or no answer is `false`. */
async function grants(request: () => Promise<unknown>): Promise<boolean> {
  try {
    return (await withTimeout(request())) !== TIMED_OUT;
  } catch {
    return false;
  }
}

/** Asks every question of `questions` at once and keys the answers like the questions. */
async function askAll<Key extends string, Answer>(
  questions: Readonly<Record<Key, unknown>>,
  ask: (key: Key) => Promise<Answer>,
): Promise<Record<Key, Answer>> {
  const keys = Object.keys(questions) as Key[];
  const answers = await Promise.all(keys.map(ask));
  return Object.fromEntries(keys.map((key, index) => [key, answers[index]])) as Record<Key, Answer>;
}

/**
 * Asks the browser how well it plays and records common video and audio formats (in hardware, smoothly
 * in software, or not at all) and which copy-protection (DRM) systems it offers. Hardware decoding
 * depends on the graphics chip; DRM tells browsers and builds apart (Chromium without Widevine, Safari
 * with FairPlay). Nothing is played, recorded or downloaded. Each question gets a short time limit, so
 * the result may vary on a busy page; that keeps the signal out of the ID. `unsupported` without the
 * Media Capabilities API.
 *
 * @param source Defaults to the browser window; tests pass a fake.
 * @example
 * await collectMediaCapabilities(); // summary "4 of 6 formats decoded in hardware · DRM: Widevine"
 */
export async function collectMediaCapabilities(
  source: MediaCapabilitiesSource = globalThis as unknown as MediaCapabilitiesSource,
): Promise<SignalReading> {
  const navigator = source.navigator;
  const capabilities = navigator?.mediaCapabilities;
  if (!navigator || !capabilities) return { status: "unsupported" };
  const requestAccess = navigator.requestMediaKeySystemAccess;

  const [decoding, encoding, drm] = await Promise.all([
    askAll(DECODING_CONFIGS, (name) =>
      rate(() => capabilities.decodingInfo(DECODING_CONFIGS[name])),
    ),
    askAll(ENCODING_CONFIGS, (name) =>
      rate(() => capabilities.encodingInfo(ENCODING_CONFIGS[name])),
    ),
    typeof requestAccess === "function"
      ? askAll(DRM_KEY_SYSTEMS, (name) =>
          grants(() => requestAccess.call(navigator, DRM_KEY_SYSTEMS[name], [...DRM_CONFIG])),
        )
      : Promise.resolve(null),
  ]);
  const offered = drm
    ? (Object.keys(DRM_LABELS) as Array<keyof typeof DRM_LABELS>)
        .filter((name) => drm[name])
        .map((name) => DRM_LABELS[name])
    : [];

  return {
    status: "ok",
    value: { decoding, encoding, drm },
    summary: {
      key: "mediaCapabilities",
      params: {
        efficient: Object.values(decoding).filter((rating) => rating === "efficient").length,
        tested: Object.keys(decoding).length,
        drm: offered.length > 0 ? offered.join(", ") : { token: "drmNone" },
      },
    },
  };
}
