import { describe, expect, it, vi } from "vitest";
import { installTrustedTypesPolicy, isAllowedScriptUrl } from "@/app/trusted-types";

const ORIGIN = "https://fingerprint-me.example";

describe("isAllowedScriptUrl", () => {
  it.each(["/assets/index-V4DQS4Sg.js", `${ORIGIN}/assets/canvas.worker-a1b2.js`])(
    "allows the app's own script %s",
    (url) => {
      expect(isAllowedScriptUrl(url, ORIGIN)).toBe(true);
    },
  );

  it.each([
    "https://evil.example/assets/x.js",
    "//evil.example/assets/x.js",
    "/sw.js",
    "javascript:alert(1)",
    "data:text/javascript,alert(1)",
    "/assets/../evil.js",
    "/assets/sub/dir.js",
    "/assets/x.js?x=1",
    "/index.html",
    "/assets/style.css",
    "blob:https://fingerprint-me.example/123",
  ])("refuses %s", (url) => {
    expect(isAllowedScriptUrl(url, ORIGIN)).toBe(false);
  });
});

describe("installTrustedTypesPolicy", () => {
  it("does nothing without Trusted Types support", () => {
    expect(() => installTrustedTypesPolicy()).not.toThrow();
  });

  it("installs a default policy that throws for disallowed script URLs", () => {
    let rules: { createScriptURL: (input: string) => string } | undefined;
    vi.stubGlobal("trustedTypes", {
      createPolicy: (name: string, r: typeof rules) => {
        expect(name).toBe("default");
        rules = r;
      },
    });
    installTrustedTypesPolicy();
    vi.unstubAllGlobals();
    expect(rules?.createScriptURL("/assets/a.js")).toBe("/assets/a.js");
    expect(() => rules?.createScriptURL("https://evil.example/x.js")).toThrow(TypeError);
  });
});
