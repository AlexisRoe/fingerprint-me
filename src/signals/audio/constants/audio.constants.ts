/** Length of the rendered test sound in samples, and its sample rate in Hz (as FingerprintJS). */
export const AUDIO_RENDER = { samples: 5000, sampleRate: 44100 } as const;

/** First sample summed; earlier samples are the compressor's attack and vary less. */
export const AUDIO_SUM_FROM = 4500;

/** Frequency of the triangle test tone, in Hz. */
export const AUDIO_FREQUENCY = 10000;
