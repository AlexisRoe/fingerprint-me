import { describe, expect, it } from "vitest";
import { FONT_CANDIDATES } from "@/signals/fonts/constants/fonts.constants";
import { collectFonts } from "@/signals/fonts/services/fonts-signal.service";

/** A document whose canvas measures text wider when its font list starts with an installed font. */
function documentWithFonts(installed: string[]) {
  const context = {
    font: "",
    measureText(this: { font: string }) {
      const first = /"([^"]+)"/.exec(this.font)?.[1];
      const base = this.font.split(" ").at(-1) ?? "";
      return { width: (first && installed.includes(first) ? 500 : 400) + base.length };
    },
  };
  return {
    createElement: () => ({ getContext: () => context }) as unknown as HTMLElement,
  };
}

describe("collectFonts", () => {
  it("lists the installed fonts, sorted", async () => {
    const reading = await collectFonts(documentWithFontsSource(["Consolas", "Calibri"]));

    expect(reading).toEqual({
      status: "ok",
      value: ["Calibri", "Consolas"],
      summary: { key: "fonts", params: { found: 2, tested: FONT_CANDIDATES.length } },
    });
  });

  it("finds nothing on a system with only the generic fonts", async () => {
    const reading = await collectFonts(documentWithFontsSource([]));

    expect(reading.status === "ok" && reading.value).toEqual([]);
  });

  it("tests a given list", async () => {
    const reading = await collectFonts(documentWithFontsSource(["Menlo"]), ["Menlo", "Unknown"]);

    expect(reading.status === "ok" && reading.summary.params).toEqual({ found: 1, tested: 2 });
  });

  it.each([
    [
      "no 2D canvas",
      { document: { createElement: () => ({ getContext: () => null }) as unknown as HTMLElement } },
    ],
    ["no document", {}],
  ])("is unsupported with %s", async (_, source) => {
    await expect(collectFonts(source)).resolves.toEqual({ status: "unsupported" });
  });
});

/** The fonts source for a system with `installed` fonts. */
function documentWithFontsSource(installed: string[]) {
  return { document: documentWithFonts(installed) };
}
