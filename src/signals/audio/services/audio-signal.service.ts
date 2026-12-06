import {
  AUDIO_FREQUENCY,
  AUDIO_RENDER,
  AUDIO_SUM_FROM,
} from "@/signals/audio/constants/audio.constants";
import type { SignalReading } from "@/signals/types/signal.types";

/** An `OfflineAudioContext` constructor: renders sound into memory, never to the speakers. */
export type OfflineAudioContextConstructor = new (
  channels: number,
  length: number,
  sampleRate: number,
) => OfflineAudioContext;

/** The browser globals the audio signal uses. */
export interface AudioSource {
  /** Standard constructor. */
  OfflineAudioContext?: OfflineAudioContextConstructor;
  /** Prefixed constructor of older Safari. */
  webkitOfflineAudioContext?: OfflineAudioContextConstructor;
}

/** Renders the compressed triangle tone once and sums the absolute sample values of its tail. */
async function renderSum(Context: OfflineAudioContextConstructor): Promise<number> {
  const context = new Context(1, AUDIO_RENDER.samples, AUDIO_RENDER.sampleRate);
  const oscillator = context.createOscillator();
  oscillator.type = "triangle";
  oscillator.frequency.value = AUDIO_FREQUENCY;
  const compressor = context.createDynamicsCompressor();
  compressor.threshold.value = -50;
  compressor.knee.value = 40;
  compressor.ratio.value = 12;
  compressor.attack.value = 0;
  compressor.release.value = 0.25;
  oscillator.connect(compressor);
  compressor.connect(context.destination);
  oscillator.start(0);

  const samples = (await context.startRendering()).getChannelData(0);
  let sum = 0;
  for (let index = AUDIO_SUM_FROM; index < samples.length; index += 1) {
    sum += Math.abs(samples[index] ?? 0);
  }
  return sum;
}

/**
 * Generates a silent test sound in memory (no speaker output, no permission) and sums part of the
 * result; the exact number depends on the processor's maths and the system's audio code. Rendered
 * twice: if the sums differ, the browser adds noise (Brave, Safari) and the reading is `randomised`.
 * `unsupported` without Web Audio, `blocked` when rendering fails or yields only silence.
 *
 * @example
 * await collectAudio(); // summary "124.04347527516074"
 */
export async function collectAudio(
  source: AudioSource = globalThis as unknown as AudioSource,
): Promise<SignalReading> {
  const Context = source.OfflineAudioContext ?? source.webkitOfflineAudioContext;
  if (!Context) return { status: "unsupported" };

  let sums: [number, number];
  try {
    sums = [await renderSum(Context), await renderSum(Context)];
  } catch {
    return { status: "blocked" };
  }
  const [sum, again] = sums;
  if (sum === 0) return { status: "blocked" };
  const randomised = sum !== again;

  return {
    status: "ok",
    value: sum,
    summary: { key: randomised ? "audioRandomised" : "audio", params: { sum: String(sum) } },
    randomised,
  };
}
