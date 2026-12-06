import type { SignalReading } from "@/signals/types/signal.types";
import { finiteOrNull } from "@/signals/utils/value-guards.utils";

/** The parts of a live `AudioContext` the signal reads. */
export interface AudioContextLike {
  /** Sample rate of the output device in Hz, e.g. 48000 for most headsets, 44100 for many speakers. */
  sampleRate: number;
  /** Processing delay inside the browser, in seconds. */
  baseLatency?: number;
  /** Delay from the browser to the speaker, in seconds; reveals Bluetooth audio (long delay). */
  outputLatency?: number;
  /** The speakers. */
  destination: {
    /** Most channels the output device takes: 2 for stereo, 6 or 8 for surround sound. */
    maxChannelCount: number;
  };
  /** Releases the audio device. */
  close: () => Promise<void>;
}

/** An `AudioContext` constructor. */
export type AudioContextConstructor = new () => AudioContextLike;

/** The browser globals the audio device signal uses. */
export interface AudioDeviceSource {
  /** Standard constructor. */
  AudioContext?: AudioContextConstructor;
  /** Prefixed constructor of older Safari. */
  webkitAudioContext?: AudioContextConstructor;
}

/** A finite count of at least 1, else `null`. */
function positiveOrNull(value: unknown): number | null {
  const number = finiteOrNull(value);
  return number !== null && number > 0 ? number : null;
}

/**
 * Asks the audio system about the current output device: its sample rate, latency and channel count.
 * No sound is played and no permission is needed; the context is closed straight away (browsers keep it
 * suspended without a click). The values change when headphones or a Bluetooth speaker are connected,
 * so the signal is shown but kept out of the ID. `unsupported` without Web Audio, `blocked` when the
 * context cannot be created or reports no sample rate.
 *
 * @param source Defaults to the browser window; tests pass a fake.
 * @example
 * await collectAudioDevice(); // summary "48000 Hz · 2 channels"
 */
export async function collectAudioDevice(
  source: AudioDeviceSource = globalThis as unknown as AudioDeviceSource,
): Promise<SignalReading> {
  const Context = source.AudioContext ?? source.webkitAudioContext;
  if (!Context) return { status: "unsupported" };

  let context: AudioContextLike;
  try {
    context = new Context();
  } catch {
    return { status: "blocked" };
  }
  const value = {
    sampleRate: positiveOrNull(context.sampleRate),
    baseLatency: finiteOrNull(context.baseLatency),
    outputLatency: finiteOrNull(context.outputLatency),
    maxChannels: positiveOrNull(context.destination?.maxChannelCount),
  };
  try {
    await context.close();
  } catch {
    // Closing an already closed context throws; the reading is complete either way.
  }
  if (value.sampleRate === null) return { status: "blocked" };

  return {
    status: "ok",
    value,
    summary: {
      key: "audioDevice",
      params: { rate: value.sampleRate, count: value.maxChannels ?? 0 },
    },
  };
}
