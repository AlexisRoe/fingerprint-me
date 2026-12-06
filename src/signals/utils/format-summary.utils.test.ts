import { describe, expect, it } from "vitest";
import { createI18n } from "@/i18n/utils/create-i18n.utils";
import { formatSummary } from "@/signals/utils/format-summary.utils";

describe("formatSummary", () => {
  it("fills the value text with its parameters", () => {
    const { t } = createI18n("en");

    expect(formatSummary({ key: "voices", params: { count: 176 } }, t)).toBe(
      "176 voices installed",
    );
  });

  it("translates parameters that are value texts", () => {
    const { t } = createI18n("de");

    expect(
      formatSummary({ key: "privacy", params: { dnt: { token: "off" }, gpc: { token: "on" } } }, t),
    ).toBe("Do Not Track aus · GPC an");
  });

  it.each([
    ["en", { key: "cpuCores", params: { count: 1 } }, "1 core"],
    ["en", { key: "cpuCores", params: { count: 8 } }, "8 cores"],
    ["de", { key: "cpuCores", params: { count: 1 } }, "1 Kern"],
    ["es", { key: "cpuCores", params: { count: 1 } }, "1 núcleo"],
    ["en", { key: "voices", params: { count: 1 } }, "1 voice installed"],
    ["de", { key: "voices", params: { count: 1 } }, "1 Stimme installiert"],
    ["es", { key: "voices", params: { count: 0 } }, "0 voces instaladas"],
    ["es", { key: "voices", params: { count: 1_000_000 } }, "1000000 voces instaladas"],
    [
      "en",
      { key: "touchPoints", params: { count: 1, pointer: { token: "pointerCoarse" } } },
      "1 touch point · coarse pointer",
    ],
    [
      "en",
      { key: "emoji", params: { count: 1, emojis: 8, width: 20, height: 20 } },
      "1 size for 8 emoji · 😀 20 × 20 px",
    ],
    [
      "en",
      { key: "webgpu", params: { vendor: "apple", architecture: "metal-3", count: 1 } },
      "apple · metal-3 · 1 feature",
    ],
    ["de", { key: "cpuMemoryOnly", params: { memory: 4 } }, "Speicherklasse 4 GB"],
  ] as const)("picks the plural form of the count (%s: %j)", (language, summary, text) => {
    expect(formatSummary(summary, createI18n(language).t)).toBe(text);
  });

  it("picks each parameter's own plural form when a text holds several counts", () => {
    const summary = {
      key: "mediaDevices",
      params: {
        cameras: { token: "cameraCount", count: 1 },
        microphones: { token: "microphoneCount", count: 2 },
        speakers: { token: "speakerCount", count: 0 },
      },
    } as const;

    expect(formatSummary(summary, createI18n("en").t)).toBe(
      "1 camera · 2 microphones · 0 speakers",
    );
    expect(formatSummary(summary, createI18n("es").t)).toBe(
      "1 cámara · 2 micrófonos · 0 altavoces",
    );
  });

  it("works without parameters", () => {
    const { t } = createI18n("es");

    expect(formatSummary({ key: "blockerNone" }, t)).toBe("ningún bloqueador detectado");
  });

  it("keeps markup in values as plain text", () => {
    const { t } = createI18n("en");

    expect(formatSummary({ key: "languages", params: { list: "<b>x</b>" } }, t)).toBe("<b>x</b>");
  });
});
