import { describe, expect, it } from "vitest";
import { collectLanguages } from "@/signals/languages/services/languages-signal.service";

describe("collectLanguages", () => {
  it("reads the preferred languages in order", async () => {
    await expect(
      collectLanguages({ navigator: { languages: ["de-DE", "en-US", "en"], language: "de-DE" } }),
    ).resolves.toEqual({
      status: "ok",
      value: ["de-DE", "en-US", "en"],
      summary: { key: "languages", params: { list: "de-DE, en-US, en" } },
    });
  });

  it("falls back to the single language", async () => {
    const reading = await collectLanguages({ navigator: { languages: [], language: "es" } });

    expect(reading.status === "ok" && reading.value).toEqual(["es"]);
  });

  it("shows at most five languages but keeps all in the value", async () => {
    const languages = ["a", "b", "c", "d", "e", "f"];
    const reading = await collectLanguages({ navigator: { languages } });

    expect(reading.status === "ok" && reading.value).toEqual(languages);
    expect(reading.status === "ok" && reading.summary.params?.list).toBe("a, b, c, d, e");
  });

  it.each([
    ["no navigator", {}],
    ["no languages", { navigator: { languages: [] } }],
  ])("is unsupported with %s", async (_, source) => {
    await expect(collectLanguages(source)).resolves.toEqual({ status: "unsupported" });
  });
});
