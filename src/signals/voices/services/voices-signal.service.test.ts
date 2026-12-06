import { afterEach, describe, expect, it, vi } from "vitest";
import { collectVoices, type VoiceInfo } from "@/signals/voices/services/voices-signal.service";

const ANNA: VoiceInfo = {
  name: "Anna",
  lang: "de-DE",
  localService: true,
  default: true,
  voiceURI: "com.apple.voice.compact.de-DE.Anna",
};
const SAMANTHA: VoiceInfo = {
  name: "Samantha",
  lang: "en-US",
  localService: true,
  default: false,
  voiceURI: "com.apple.voice.compact.en-US.Samantha",
};

afterEach(() => {
  vi.useRealTimers();
});

describe("collectVoices", () => {
  it("lists the voices that are already loaded", async () => {
    const reading = await collectVoices({ speechSynthesis: { getVoices: () => [ANNA, SAMANTHA] } });

    expect(reading).toEqual({
      status: "ok",
      value: [ANNA, SAMANTHA],
      summary: { key: "voices", params: { count: 2 } },
    });
  });

  it("keeps only the identifying fields and stores a missing voice address as null", async () => {
    const extra = { ...ANNA, voiceURI: undefined, extra: "ignored" } as unknown as VoiceInfo;

    const reading = await collectVoices({ speechSynthesis: { getVoices: () => [extra] } });

    expect(reading.status === "ok" && reading.value).toEqual([{ ...ANNA, voiceURI: null }]);
  });

  it("waits for voices that load later (Chrome)", async () => {
    let voices: VoiceInfo[] = [];
    let listener: (() => void) | undefined;
    const removed = vi.fn();
    const pending = collectVoices({
      speechSynthesis: {
        getVoices: () => voices,
        addEventListener: (_, callback) => {
          listener = callback;
        },
        removeEventListener: removed,
      },
    });

    voices = [SAMANTHA];
    listener?.();

    expect((await pending).status).toBe("ok");
    expect(removed).toHaveBeenCalledWith("voiceschanged", listener);
  });

  it("keeps waiting when voiceschanged fires before the list is filled", async () => {
    vi.useFakeTimers();
    let voices: VoiceInfo[] = [];
    let listener: (() => void) | undefined;
    const pending = collectVoices({
      speechSynthesis: {
        getVoices: () => voices,
        addEventListener: (_, callback) => {
          listener = callback;
        },
        removeEventListener: () => {},
      },
    });

    listener?.();
    voices = [ANNA];
    listener?.();
    await vi.advanceTimersByTimeAsync(0);

    expect((await pending).status).toBe("ok");
  });

  it("picks up voices that appear without an event, and waits long enough on a busy page", async () => {
    vi.useFakeTimers();
    let voices: VoiceInfo[] = [];
    const pending = collectVoices({
      speechSynthesis: {
        getVoices: () => voices,
        addEventListener: () => {},
        removeEventListener: () => {},
      },
    });

    await vi.advanceTimersByTimeAsync(1500);
    voices = [ANNA];
    await vi.advanceTimersByTimeAsync(200);

    expect(await pending).toMatchObject({ status: "ok", value: [ANNA] });
  });

  it("is blocked when no voices appear in time", async () => {
    vi.useFakeTimers();
    const pending = collectVoices(
      {
        speechSynthesis: {
          getVoices: () => [],
          addEventListener: () => {},
          removeEventListener: () => {},
        },
      },
      500,
    );

    await vi.advanceTimersByTimeAsync(500);

    expect(await pending).toEqual({ status: "blocked" });
  });

  it("is blocked when the list is empty and cannot change", async () => {
    await expect(collectVoices({ speechSynthesis: { getVoices: () => [] } })).resolves.toEqual({
      status: "blocked",
    });
  });

  it("is unsupported without speech synthesis", async () => {
    await expect(collectVoices({})).resolves.toEqual({ status: "unsupported" });
  });
});
