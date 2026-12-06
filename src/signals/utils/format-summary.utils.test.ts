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

  it("works without parameters", () => {
    const { t } = createI18n("es");

    expect(formatSummary({ key: "blockerNone" }, t)).toBe("ningún bloqueador detectado");
  });

  it("keeps markup in values as plain text", () => {
    const { t } = createI18n("en");

    expect(formatSummary({ key: "languages", params: { list: "<b>x</b>" } }, t)).toBe("<b>x</b>");
  });
});
