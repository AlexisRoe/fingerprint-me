import { describe, expect, it } from "vitest";
import { describeRawValue } from "@/signals/services/raw-value.service";

describe("describeRawValue", () => {
  it("shows a list of found fonts as one item each, in the collector's order", () => {
    expect(describeRawValue(["Arial", "Calibri", "Segoe UI"])).toEqual({
      kind: "list",
      items: ["Arial", "Calibri", "Segoe UI"],
    });
  });

  it("shows an object as key/value rows, nested values as compact JSON", () => {
    expect(
      describeRawValue({
        width: 1512,
        colorDepth: 30,
        extended: true,
        orientation: null,
        available: { width: 1512, height: 944 },
        modes: ["a", "b"],
        label: "built-in",
      }),
    ).toEqual({
      kind: "entries",
      entries: [
        { key: "width", text: "1512" },
        { key: "colorDepth", text: "30" },
        { key: "extended", text: "true" },
        { key: "orientation", text: "null" },
        { key: "available", text: '{"width":1512,"height":944}' },
        { key: "modes", text: '["a","b"]' },
        { key: "label", text: "built-in" },
      ],
    });
  });

  it("shows list items that are objects or lists as compact JSON", () => {
    expect(describeRawValue([{ name: "Anna", lang: "de-DE" }, [1, 2], 3, null, false])).toEqual({
      kind: "list",
      items: ['{"name":"Anna","lang":"de-DE"}', "[1,2]", "3", "null", "false"],
    });
  });

  it.each([
    ["a string as it is", "Europe/Berlin", "Europe/Berlin"],
    ["an empty string", "", ""],
    ["a number", -1.4214488238747245, "-1.4214488238747245"],
    ["zero", 0, "0"],
    ["true", true, "true"],
    ["false", false, "false"],
    ["null", null, "null"],
  ])("shows a single value as text: %s", (_name, value, text) => {
    expect(describeRawValue(value)).toEqual({ kind: "text", text });
  });

  it("keeps an empty list and an empty object as such", () => {
    expect(describeRawValue([])).toEqual({ kind: "list", items: [] });
    expect(describeRawValue({})).toEqual({ kind: "entries", entries: [] });
  });

  it("keeps unicode and emoji unchanged", () => {
    expect(describeRawValue(["😀", "👩‍👩‍👧", "Ünïcödé", "日本語"])).toEqual({
      kind: "list",
      items: ["😀", "👩‍👩‍👧", "Ünïcödé", "日本語"],
    });
  });

  it.each([
    "<script>alert(1)</script>",
    '<img src=x onerror="alert(1)">',
    "'; DROP TABLE fonts; --",
    "$(rm -rf /)",
    "../../etc/passwd",
  ])("keeps a hostile string verbatim as plain text: %s", (payload) => {
    expect(describeRawValue([payload])).toEqual({ kind: "list", items: [payload] });
    expect(describeRawValue({ [payload]: payload })).toEqual({
      kind: "entries",
      entries: [{ key: payload, text: payload }],
    });
  });

  it("handles a list of 10 000 items", () => {
    const items = Array.from({ length: 10_000 }, (_, index) => `font ${index}`);
    const view = describeRawValue(items);
    expect(view.kind === "list" && view.items.length).toBe(10_000);
  });
});
