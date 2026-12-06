import { describe, expect, it } from "vitest";
import { SYSTEM_COLOR_KEYWORDS } from "@/signals/system-colors/constants/system-colors.constants";
import { collectSystemColors } from "@/signals/system-colors/services/system-colors-signal.service";

/** What a browser resolves each keyword to; others resolve to black. */
const RESOLVED: Record<string, string> = {
  AccentColor: "rgb(0, 122, 255)",
  Highlight: "rgb(179, 215, 255)",
  Canvas: "rgb(255, 255, 255)",
};

/** Heights of the viewport units on a phone. */
const HEIGHTS: Record<string, string> = { "100svh": "640px", "100lvh": "720px", "100dvh": "680px" };

/** A probe element as the signal uses it; jsdom drops system colour keywords, so styles are recorded. */
interface FakeProbe {
  /** The styles set on the probe. */
  style: Record<string, unknown>;
  /** Whether the probe is on the page. */
  attached: boolean;
}

/** A document that records its probe element; `probes` lists every element created. */
function fakeDocument() {
  const probes: FakeProbe[] = [];
  const document = {
    body: {
      append: (element: FakeProbe) => {
        element.attached = true;
      },
    },
    createElement: () => {
      const probe: FakeProbe = { style: {}, attached: false };
      probe.style.setProperty = (property: string, value: string) => {
        probe.style[property] = value;
      };
      Object.assign(probe, {
        setAttribute: () => {},
        remove: () => {
          probe.attached = false;
        },
      });
      probes.push(probe);
      return probe;
    },
  } as unknown as Document;
  return { document, probes };
}

/** A computed style that resolves `color` per keyword and heights per viewport unit. */
const computed = (element: HTMLElement) => {
  const style = element.style as unknown as Record<string, string>;
  return {
    color: RESOLVED[style.color ?? ""] ?? "rgb(0, 0, 0)",
    height: HEIGHTS[style.height ?? ""] ?? "0px",
  } as CSSStyleDeclaration;
};

/** A CSS.supports that knows every keyword except `missing`. */
const supports =
  (...missing: string[]) =>
  (property: string, value: string) =>
    !missing.includes(value) && (property === "color" || property === "height");

describe("collectSystemColors", () => {
  it("reads every system colour and the small, large and dynamic viewport heights", async () => {
    const reading = await collectSystemColors({
      document: fakeDocument().document,
      getComputedStyle: computed,
      CSS: { supports: supports() },
    });

    expect(reading.status).toBe("ok");
    if (reading.status !== "ok") return;
    expect(reading.value).toMatchObject({
      colors: {
        AccentColor: "rgb(0, 122, 255)",
        Canvas: "rgb(255, 255, 255)",
        LinkText: "rgb(0, 0, 0)",
      },
      viewport: { svh: 640, lvh: 720, dvh: 680 },
    });
    expect(Object.keys((reading.value as { colors: object }).colors)).toEqual([
      ...SYSTEM_COLOR_KEYWORDS,
    ]);
    expect(reading.summary).toEqual({
      key: "systemColors",
      params: { accent: "rgb(0, 122, 255)", highlight: "rgb(179, 215, 255)" },
    });
  });

  it("stores a keyword the browser does not know as null and says so on the card", async () => {
    const reading = await collectSystemColors({
      document: fakeDocument().document,
      getComputedStyle: computed,
      CSS: { supports: supports("AccentColor", "100svh") },
    });

    expect(reading.status === "ok" && reading.value).toMatchObject({
      colors: { AccentColor: null },
      viewport: { svh: null },
    });
    expect(reading.status === "ok" && reading.summary.params?.accent).toEqual({
      token: "notSupported",
    });
  });

  it("removes its probe element from the page", async () => {
    const { document, probes } = fakeDocument();

    await collectSystemColors({
      document,
      getComputedStyle: computed,
      CSS: { supports: supports() },
    });

    expect(probes).toHaveLength(1);
    expect(probes[0]?.attached).toBe(false);
  });

  it("works on a real page", async () => {
    const reading = await collectSystemColors({
      document,
      getComputedStyle: (element) => window.getComputedStyle(element),
      CSS: { supports: () => true },
    });

    expect(reading.status).toBe("ok");
    expect(document.body.children).toHaveLength(0);
  });

  it("removes its probe element even when reading a style throws", async () => {
    const { document, probes } = fakeDocument();
    const reading = await collectSystemColors({
      document,
      getComputedStyle: () => {
        throw new Error("detached");
      },
      CSS: { supports: supports() },
    });

    expect(reading).toEqual({ status: "failed" });
    expect(probes[0]?.attached).toBe(false);
  });

  it.each([
    ["a script payload", "<img src=x onerror=alert(1)>"],
    ["a CSS injection", "red; background: url(https://evil.example)"],
  ])("keeps only colour values and drops %s", async (_, hostile) => {
    const reading = await collectSystemColors({
      document: fakeDocument().document,
      getComputedStyle: (element) =>
        ({
          color:
            (element.style as unknown as Record<string, string>).color === "Canvas"
              ? hostile
              : "rgb(1, 2, 3)",
          height: "1px",
        }) as CSSStyleDeclaration,
      CSS: { supports: supports() },
    });

    expect(reading.status === "ok" && reading.value).toMatchObject({ colors: { Canvas: null } });
  });

  it("is unsupported without CSS.supports or a page body", async () => {
    await expect(collectSystemColors({ document, getComputedStyle: computed })).resolves.toEqual({
      status: "unsupported",
    });
    await expect(collectSystemColors({})).resolves.toEqual({ status: "unsupported" });
  });
});
