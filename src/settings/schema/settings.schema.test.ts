import { describe, expect, it } from "vitest";
import { parseSettings } from "@/settings/schema/settings.schema";

describe("parseSettings", () => {
  it("accepts valid settings", () => {
    expect(parseSettings({ showRawValues: true })).toEqual({ showRawValues: true });
  });

  it("fills in the default for a missing setting", () => {
    expect(parseSettings({})).toEqual({ showRawValues: false });
  });

  it("drops unknown keys, including prototype pollution attempts", () => {
    const hostile = JSON.parse('{"showRawValues":true,"__proto__":{"admin":true},"extra":1}');
    const settings = parseSettings(hostile);

    expect(settings).toEqual({ showRawValues: true });
    expect(Object.keys(settings ?? {})).toEqual(["showRawValues"]);
    expect(({} as Record<string, unknown>).admin).toBeUndefined();
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["a string", "showRawValues"],
    ["a number", 1],
    ["an array", [true]],
    ["a string flag", { showRawValues: "true" }],
    ["a number flag", { showRawValues: 1 }],
    ["a null flag", { showRawValues: null }],
    ["a script payload", { showRawValues: "<script>alert(1)</script>" }],
  ])("rejects %s", (_, input) => {
    expect(parseSettings(input)).toBeNull();
  });
});
