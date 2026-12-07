import { describe, expect, it } from "vitest";
import {
  CSS_FEATURE_TESTS,
  CSS_MEDIA_TESTS,
  CSS_PROBE_HIT_PATH,
  CSS_PROBE_TOKEN_PATTERN,
} from "@/shared/constants/css-probe-catalogue.constants";
import {
  buildCssProbeHitUrl,
  isCssProbeTarget,
  listCssProbeTargets,
  parseCssProbeHitUrl,
} from "@/shared/utils/css-probe-catalogue.utils";

const PROBE_SESSION = "3f2b8c1e-9a4d-4e6f-8b2a-1c3d5e7f9a0b";
const OTHER_SESSION = "11111111-1111-4111-8111-111111111111";
const ORIGIN = "https://fingerprint-me.mnrv.cc";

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

describe("CSS_PROBE_HIT_PATH", () => {
  it("is a static file outside the worker's /api/ routes", () => {
    expect(CSS_PROBE_HIT_PATH.startsWith("/api/")).toBe(false);
  });

  it("avoids words that common ad-block and privacy filter lists block", () => {
    expect(CSS_PROBE_HIT_PATH).not.toMatch(/pixel|beacon|track|fingerprint|analytics|collect/i);
  });
});

describe("buildCssProbeHitUrl", () => {
  it("points a hit at the static file, with the reading's token and the answer in the query", () => {
    expect(buildCssProbeHitUrl(PROBE_SESSION, "grid", "yes")).toBe(
      `/css-probe/hit.gif?t=${PROBE_SESSION}&test=grid&value=yes`,
    );
  });

  it("builds a URL for every hit of the catalogue that parses back to the same hit", () => {
    for (const { test, value } of listCssProbeTargets()) {
      const url = `${ORIGIN}${buildCssProbeHitUrl(PROBE_SESSION, test, value)}`;
      expect(parseCssProbeHitUrl(url, PROBE_SESSION, ORIGIN)).toEqual({ test, value });
    }
  });

  it.each([
    ["an invalid token", "../../etc", "grid", "yes"],
    ["an uppercase token", PROBE_SESSION.toUpperCase(), "grid", "yes"],
    ["an unknown test", PROBE_SESSION, "evil", "yes"],
    ["an unknown value", PROBE_SESSION, "grid", "maybe"],
    ["a value that would end the CSS url()", PROBE_SESSION, "grid", 'yes");}*{x:url("'],
  ])("throws on %s", (_case, token, test, value) => {
    expect(() => buildCssProbeHitUrl(token, test, value)).toThrow();
  });
});

describe("parseCssProbeHitUrl", () => {
  const hit = (query: string, path = CSS_PROBE_HIT_PATH, origin = ORIGIN) =>
    `${origin}${path}?${query}`;

  it("reads the test and value of this reading's hit", () => {
    expect(
      parseCssProbeHitUrl(
        hit(`t=${PROBE_SESSION}&test=color-gamut&value=p3`),
        PROBE_SESSION,
        ORIGIN,
      ),
    ).toEqual({ test: "color-gamut", value: "p3" });
  });

  it("accepts the parameters in any order", () => {
    expect(
      parseCssProbeHitUrl(hit(`value=yes&test=grid&t=${PROBE_SESSION}`), PROBE_SESSION, ORIGIN),
    ).toEqual({
      test: "grid",
      value: "yes",
    });
  });

  it.each([
    ["another reading's token", hit(`t=${OTHER_SESSION}&test=grid&value=yes`)],
    ["an unknown test", hit(`t=${PROBE_SESSION}&test=evil&value=yes`)],
    ["an unknown value", hit(`t=${PROBE_SESSION}&test=grid&value=maybe`)],
    ["a value of another test", hit(`t=${PROBE_SESSION}&test=grid&value=dark`)],
    ["a missing token", hit("test=grid&value=yes")],
    ["a missing test", hit(`t=${PROBE_SESSION}&value=yes`)],
    ["a missing value", hit(`t=${PROBE_SESSION}&test=grid`)],
    ["an empty value", hit(`t=${PROBE_SESSION}&test=grid&value=`)],
    ["a duplicated value", hit(`t=${PROBE_SESSION}&test=grid&value=yes&value=no`)],
    ["a duplicated token", hit(`t=${PROBE_SESSION}&t=${PROBE_SESSION}&test=grid&value=yes`)],
    ["an extra parameter", hit(`t=${PROBE_SESSION}&test=grid&value=yes&x=1`)],
    ["an encoded value", hit(`t=${PROBE_SESSION}&test=grid&value=%79es%00`)],
    ["a unicode look-alike", hit(`t=${PROBE_SESSION}&test=grid&value=y%D0%B5s`)],
    ["a path traversal", hit(`t=${PROBE_SESSION}&test=..%2F..%2Fgrid&value=yes`)],
    ["a script payload", hit(`t=${PROBE_SESSION}&test=%3Cscript%3E&value=yes`)],
    ["another path", hit(`t=${PROBE_SESSION}&test=grid&value=yes`, "/css-probe/other.gif")],
    ["the old API path", `${ORIGIN}/api/css/${PROBE_SESSION}/hit/grid/yes`],
    [
      "another origin",
      hit(`t=${PROBE_SESSION}&test=grid&value=yes`, CSS_PROBE_HIT_PATH, "https://evil.example"),
    ],
    ["a fragment", `${hit(`t=${PROBE_SESSION}&test=grid&value=yes`)}#x`],
    ["something that is not a URL", "not a url"],
    ["an empty string", ""],
  ])("returns null for %s", (_case, url) => {
    expect(parseCssProbeHitUrl(url, PROBE_SESSION, ORIGIN)).toBeNull();
  });

  it("returns null when the expected token itself is invalid", () => {
    expect(parseCssProbeHitUrl(hit("t=x&test=grid&value=yes"), "x", ORIGIN)).toBeNull();
  });
});
