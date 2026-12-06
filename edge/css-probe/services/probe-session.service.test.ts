import {
  createProbeSession,
  recordHit,
  takeHits,
} from "@edge/css-probe/services/probe-session.service";
import { describe, expect, it } from "vitest";
import { listCssProbeTargets } from "@/shared/utils/css-probe-catalogue.utils";

const START = 1_000_000;

describe("probe sessions", () => {
  it("records catalogue hits and returns them grouped by test", () => {
    const session = createProbeSession(START);

    recordHit(session, "grid", "yes", START);
    recordHit(session, "color-gamut", "srgb", START);
    recordHit(session, "color-gamut", "p3", START);

    expect(takeHits(session, START + 1000)).toEqual({
      hits: { "color-gamut": ["p3", "srgb"], grid: ["yes"] },
    });
  });

  it("returns the result only once", () => {
    const session = createProbeSession(START);
    recordHit(session, "grid", "yes", START);

    takeHits(session, START);

    expect(takeHits(session, START)).toEqual({ hits: {} });
  });

  it.each([
    ["an unknown test", "evil", "yes"],
    ["an unknown value", "grid", "maybe"],
    ["a path in the value", "grid", "../yes"],
  ])("ignores %s", (_, test, value) => {
    const session = createProbeSession(START);

    expect(recordHit(session, test, value, START)).toBe(false);
    expect(takeHits(session, START)).toEqual({ hits: {} });
  });

  it("stores a repeated hit once", () => {
    const session = createProbeSession(START);
    recordHit(session, "grid", "yes", START);
    recordHit(session, "grid", "yes", START);

    expect(takeHits(session, START).hits.grid).toEqual(["yes"]);
  });

  it("accepts nothing and returns nothing after two minutes", () => {
    const session = createProbeSession(START);
    recordHit(session, "grid", "yes", START);

    expect(recordHit(session, "contents", "yes", START + 120_001)).toBe(false);
    expect(takeHits(session, START + 120_001)).toEqual({ hits: {} });
  });

  it("holds at most one hit per catalogue target and accepts nothing more", () => {
    const session = createProbeSession(START);
    for (const { test, value } of listCssProbeTargets()) recordHit(session, test, value, START);

    expect(session.hits.size).toBe(listCssProbeTargets().length);
    expect(recordHit(session, "grid", "yes", START)).toBe(false);
    expect(session.hits.size).toBe(listCssProbeTargets().length);
  });
});
