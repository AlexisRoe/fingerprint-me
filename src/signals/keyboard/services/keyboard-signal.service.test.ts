import { describe, expect, it } from "vitest";
import { collectKeyboard } from "@/signals/keyboard/services/keyboard-signal.service";

/** A Keyboard API whose top row types `row`. */
const keyboardTyping = (row: string) => ({
  navigator: {
    keyboard: {
      getLayoutMap: async () =>
        new Map(
          ["KeyQ", "KeyW", "KeyE", "KeyR", "KeyT", "KeyY"].flatMap((code, i) =>
            row[i] ? [[code, row[i]] as const] : [],
          ),
        ),
    },
  },
});

describe("collectKeyboard", () => {
  it.each([
    ["qwerty", "QWERTY"],
    ["qwertz", "QWERTZ"],
    ["azerty", "AZERTY"],
  ])("names the %s layout", async (row, layout) => {
    const reading = await collectKeyboard(keyboardTyping(row));

    expect(reading.status === "ok" && reading.summary).toEqual({
      key: "keyboard",
      params: { layout },
    });
  });

  it("records the character of each layout key, null where unknown", async () => {
    const reading = await collectKeyboard(keyboardTyping("qwertz"));

    expect(reading.status === "ok" && reading.value).toMatchObject({ KeyY: "z", Semicolon: null });
  });

  it("marks missing top-row keys", async () => {
    const reading = await collectKeyboard(keyboardTyping("qw"));

    expect(reading.status === "ok" && reading.summary.params?.layout).toBe("QW????");
  });

  it("is blocked when the browser refuses", async () => {
    const reading = await collectKeyboard({
      navigator: {
        keyboard: {
          getLayoutMap: async () => {
            throw new DOMException("not allowed", "SecurityError");
          },
        },
      },
    });

    expect(reading).toEqual({ status: "blocked" });
  });

  it.each([
    ["no navigator", {}],
    ["no Keyboard API", { navigator: {} }],
  ])("is unsupported with %s", async (_, source) => {
    await expect(collectKeyboard(source)).resolves.toEqual({ status: "unsupported" });
  });
});
