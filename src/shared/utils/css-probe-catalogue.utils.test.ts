import { describe, expect, it } from "vitest";
import {
  CSS_FEATURE_TESTS,
  CSS_MEDIA_TESTS,
  CSS_PROBE_TOKEN_PATTERN,
} from "@/shared/constants/css-probe-catalogue.constants";
import { isCssProbeTarget, listCssProbeTargets } from "@/shared/utils/css-probe-catalogue.utils";

describe("the CSS probe catalogue", () => {
  it("uses only safe kebab-case identifiers and values, without duplicates", () => {
    const ids = [...CSS_FEATURE_TESTS, ...CSS_MEDIA_TESTS].map((test) => test.id);

    expect(new Set(ids).size).toBe(ids.length);
    for (const { test, value } of listCssProbeTargets()) {
      expect(test).toMatch(/^[a-z][a-z0-9-]*$/);
      expect(value).toMatch(/^[a-z][a-z0-9-]*$/);
    }
  });

  it("keeps conditions free of characters that could end a rule or a URL", () => {
    for (const { condition } of CSS_FEATURE_TESTS) {
      expect(condition).not.toMatch(/[{}"';]|url\(|@import/i);
    }
  });

  it.each([
    ["3f2b8c1e-9a4d-4e6f-8b2a-1c3d5e7f9a0b", true],
    ["3F2B8C1E-9A4D-4E6F-8B2A-1C3D5E7F9A0B", false],
    ["3f2b8c1e-9a4d-1e6f-8b2a-1c3d5e7f9a0b", false],
    ["../../etc/passwd", false],
    ["", false],
    ["3f2b8c1e-9a4d-4e6f-8b2a-1c3d5e7f9a0b/x", false],
  ])("accepts %j as a token: %s", (token, valid) => {
    expect(CSS_PROBE_TOKEN_PATTERN.test(token)).toBe(valid);
  });
});

describe("listCssProbeTargets", () => {
  it("lists yes and no for every feature and every media value", () => {
    const targets = listCssProbeTargets();
    const mediaValues = CSS_MEDIA_TESTS.reduce((sum, test) => sum + test.values.length, 0);

    expect(targets).toHaveLength(CSS_FEATURE_TESTS.length * 2 + mediaValues);
    expect(targets[0]).toEqual({
      test: "grid",
      value: "yes",
      className: "fpm-css-probe__grid--yes",
    });
  });
});

describe("isCssProbeTarget", () => {
  it.each([
    ["grid", "yes", true],
    ["color-scheme", "dark", true],
    ["grid", "maybe", false],
    ["color-scheme", "yes", false],
    ["unknown", "yes", false],
    ["grid", "../yes", false],
    ["<script>", "yes", false],
    ["", "", false],
  ])("%s / %s → %s", (test, value, expected) => {
    expect(isCssProbeTarget(test, value)).toBe(expected);
  });
});
