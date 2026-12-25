import { afterEach, describe, expect, it, vi } from "vitest";
import { EMOJI_SAMPLES } from "@/signals/emoji/constants/emoji.constants";
import { collectEmoji } from "@/signals/emoji/services/emoji-signal.service";

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

/** Makes every span report a box from `size(index)`. */
function measure(size: (index: number) => [number, number]) {
  let index = 0;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => {
    const [width, height] = size(index);
    index += 1;
    return { width, height } as DOMRect;
  });
}

describe("collectEmoji", () => {
  it("measures every emoji, rounded, and counts the distinct sizes", async () => {
    measure((index) => [index < 6 ? 57.0512 : 64, 64.004]);

    const reading = await collectEmoji({ document });

    expect(reading.status).toBe("ok");
    if (reading.status !== "ok") return;
    expect(reading.value).toHaveLength(EMOJI_SAMPLES.length);
    expect((reading.value as number[][])[0]).toEqual([57.05, 64]);
    expect(reading.summary).toEqual({
      key: "emoji",
      params: { count: 2, emojis: EMOJI_SAMPLES.length, width: 57.05, height: 64 },
    });
  });

  it("measures in a generic font, independent of the page's web font loading", async () => {
    const styles: string[] = [];
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      const box = this.parentElement;
      styles.push(`${box?.style.fontFamily}|${box?.style.lineHeight}`);
      return { width: 10, height: 10 } as DOMRect;
    });

    await collectEmoji({ document });

    expect(new Set(styles)).toEqual(new Set(["sans-serif|normal"]));
  });

  it("sets every text style that changes sizes, so the page's design cannot change the ID", async () => {
    document.body.style.cssText =
      "font-weight: 300; font-style: italic; letter-spacing: 1px; word-spacing: 2px; font-stretch: 125%";
    const styles: Record<string, string>[] = [];
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      const { fontWeight, fontStyle, fontStretch, letterSpacing, wordSpacing } =
        this.parentElement?.style ?? document.body.style;
      styles.push({ fontWeight, fontStyle, fontStretch, letterSpacing, wordSpacing });
      return { width: 10, height: 10 } as DOMRect;
    });

    await collectEmoji({ document });
    document.body.removeAttribute("style");

    expect(styles).toHaveLength(EMOJI_SAMPLES.length);
    expect(styles[0]).toEqual({
      fontWeight: "400",
      fontStyle: "normal",
      fontStretch: "normal",
      letterSpacing: "normal",
      wordSpacing: "normal",
    });
  });

  it("removes the measuring box again", async () => {
    measure(() => [10, 10]);

    await collectEmoji({ document });

    expect(document.body.children).toHaveLength(0);
  });

  it("is unsupported when nothing is laid out", async () => {
    measure(() => [0, 0]);

    await expect(collectEmoji({ document })).resolves.toEqual({ status: "unsupported" });
  });

  it("is unsupported without a document", async () => {
    await expect(collectEmoji({})).resolves.toEqual({ status: "unsupported" });
  });
});
