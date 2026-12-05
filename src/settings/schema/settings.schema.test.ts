import { describe, expect, it } from "vitest";
import { parseSettings } from "@/settings/schema/settings.schema";

describe("parseSettings", () => {
  it.each(["en", "de", "es"] as const)("accepts the picked language %s", (language) => {
    expect(parseSettings({ language })).toEqual({ language });
  });

  it("accepts settings where no language was picked yet", () => {
    expect(parseSettings({ language: null })).toEqual({ language: null });
  });

  it("fills in the default for a missing setting", () => {
    expect(parseSettings({})).toEqual({ language: null });
  });

  it("drops unknown keys, including prototype pollution attempts", () => {
    const hostile = JSON.parse('{"language":"de","__proto__":{"admin":true},"extra":1}');
    const settings = parseSettings(hostile);

    expect(settings).toEqual({ language: "de" });
    expect(Object.keys(settings ?? {})).toEqual(["language"]);
    expect(({} as Record<string, unknown>).admin).toBeUndefined();
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["a string", "language"],
    ["a number", 1],
    ["an array", ["de"]],
    ["an unsupported language", { language: "fr" }],
    ["a region tag", { language: "de-DE" }],
    ["an uppercase code", { language: "DE" }],
    ["a number language", { language: 1 }],
    ["an empty language", { language: "" }],
    ["a script payload", { language: "<script>alert(1)</script>" }],
    ["a path traversal payload", { language: "../../etc/passwd" }],
  ])("rejects %s", (_, input) => {
    expect(parseSettings(input)).toBeNull();
  });
});
