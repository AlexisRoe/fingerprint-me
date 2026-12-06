import { VOICES_POLL_MS, VOICES_WAIT_MS } from "@/app/config/fingerprint.config";
import type { SignalReading } from "@/signals/types/signal.types";
import { textOrNull } from "@/signals/utils/value-guards.utils";

/** The parts of a speech synthesis voice that identify the system. */
export interface VoiceInfo {
  /** Voice name, e.g. `"Anna"`. */
  name: string;
  /** BCP 47 language, e.g. `"de-DE"`. */
  lang: string;
  /** Whether it runs on the device (installed) rather than as an online voice. */
  localService: boolean;
  /** Whether it is the system's default voice. */
  default: boolean;
  /** The voice's address, e.g. `"com.apple.voice.compact.de-DE.Anna"`; reveals the speech engine. */
  voiceURI?: string;
}

/** The speech synthesis object the signal reads. */
export interface SpeechSource {
  /** Lists voices; often empty until the `voiceschanged` event fires. */
  getVoices: () => readonly VoiceInfo[];
  /** Subscribes to `voiceschanged`. */
  addEventListener?: (type: "voiceschanged", listener: () => void) => void;
  /** Unsubscribes from `voiceschanged`. */
  removeEventListener?: (type: "voiceschanged", listener: () => void) => void;
}

/** Where the voices signal finds speech synthesis. */
export interface VoicesSource {
  /** `window.speechSynthesis`; missing in some browsers. */
  speechSynthesis?: SpeechSource;
}

/**
 * Voices as soon as the list is filled (after a `voiceschanged` event or found on a regular look, as
 * Chromium may fire the event while the list is still empty), or an empty list after `waitMs`.
 */
function loadVoices(speech: SpeechSource, waitMs: number): Promise<readonly VoiceInfo[]> {
  const now = speech.getVoices();
  if (now.length > 0 || !speech.addEventListener) return Promise.resolve(now);

  return new Promise((resolve) => {
    const finish = (voices: readonly VoiceInfo[]) => {
      clearTimeout(timer);
      clearInterval(poll);
      speech.removeEventListener?.("voiceschanged", check);
      resolve(voices);
    };
    const check = () => {
      const voices = speech.getVoices();
      if (voices.length > 0) finish(voices);
    };
    const timer = setTimeout(() => finish(speech.getVoices()), waitMs);
    const poll = setInterval(check, VOICES_POLL_MS);
    speech.addEventListener?.("voiceschanged", check);
  });
}

/**
 * Reads the installed text-to-speech voices (name, language, local or online, default, address).
 * Their list reflects the operating system, its language
 * packs and extra downloads. Waits up to `waitMs` for browsers that load voices lazily; an empty list
 * then counts as `blocked` (Tor and Firefox resistFingerprinting hide voices). `unsupported` without
 * speech synthesis.
 *
 * @param waitMs How long to wait for lazily loaded voices, in milliseconds; `VOICES_WAIT_MS` by default.
 * @example
 * await collectVoices(); // summary "176 voices installed"
 */
export async function collectVoices(
  source: VoicesSource = globalThis as unknown as VoicesSource,
  waitMs = VOICES_WAIT_MS,
): Promise<SignalReading> {
  const speech = source.speechSynthesis;
  if (!speech) return { status: "unsupported" };
  const voices = await loadVoices(speech, waitMs);
  if (voices.length === 0) return { status: "blocked" };

  return {
    status: "ok",
    value: voices.map((voice) => ({
      name: voice.name,
      lang: voice.lang,
      localService: voice.localService,
      default: voice.default,
      voiceURI: textOrNull(voice.voiceURI),
    })),
    summary: { key: "voices", params: { count: voices.length } },
  };
}
