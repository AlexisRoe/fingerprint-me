import { buildProbeStylesheet } from "@edge/css-probe/services/probe-stylesheet.service";
import { describe, expect, it } from "vitest";
import { listCssProbeTargets } from "@/shared/utils/css-probe-catalogue.utils";

const PROBE_SESSION = "3f2b8c1e-9a4d-4e6f-8b2a-1c3d5e7f9a0b";

describe("buildProbeStylesheet", () => {
  it("has a supports and a not-supports rule per feature, each loading its hit URL", () => {
    const css = buildProbeStylesheet(PROBE_SESSION);

    expect(css).toContain(
      `@supports (display: grid) { .fpm-css-probe__grid--yes { background-image: url("/css-probe/hit.gif?t=${PROBE_SESSION}&test=grid&value=yes"); } }`,
    );
    expect(css).toContain(
      `@supports not (display: grid) { .fpm-css-probe__grid--no { background-image: url("/css-probe/hit.gif?t=${PROBE_SESSION}&test=grid&value=no"); } }`,
    );
  });

  it("has a media rule per media value", () => {
    expect(buildProbeStylesheet(PROBE_SESSION)).toContain(
      `@media (prefers-color-scheme: dark) { .fpm-css-probe__color-scheme--dark { background-image: url("/css-probe/hit.gif?t=${PROBE_SESSION}&test=color-scheme&value=dark"); } }`,
    );
  });

  it("contains a hit rule for every catalogue target and nothing else", () => {
    const urls = [...buildProbeStylesheet(PROBE_SESSION).matchAll(/url\("([^"]+)"\)/g)].map(
      (match) => match[1],
    );

    expect(urls).toEqual(
      listCssProbeTargets().map(
        ({ test, value }) => `/css-probe/hit.gif?t=${PROBE_SESSION}&test=${test}&value=${value}`,
      ),
    );
  });

  it("sends no hit to the worker's /api/ routes, so hits cost no worker request", () => {
    expect(buildProbeStylesheet(PROBE_SESSION)).not.toContain("/api/");
  });

  it("keeps the probe elements rendered but off-screen, so their backgrounds load", () => {
    const css = buildProbeStylesheet(PROBE_SESSION);

    expect(css).toContain(".fpm-css-probe { position: absolute; inset-inline-start: -9999px;");
    expect(css).not.toMatch(/display:\s*none/);
  });

  it.each([
    ["an uppercase UUID", PROBE_SESSION.toUpperCase()],
    ["a CSS injection", `${PROBE_SESSION}"); } body { background: url("//evil.example`],
    ["a path", "../../result"],
    ["an empty token", ""],
  ])("refuses %s as token", (_, token) => {
    expect(() => buildProbeStylesheet(token)).toThrow("invalid probe token");
  });
});
