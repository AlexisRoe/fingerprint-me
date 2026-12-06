import { describe, expect, it } from "vitest";
import { buildReport, formatReport } from "@/report/services/report.service";
import type { ReportInput } from "@/report/types/report.types";
import { INFO_GERMAN_HOME_LINE } from "@/server-info/fixtures/info.fixtures";
import type { SignalDefinition } from "@/signals/types/signal.types";

const blocked = async () => ({ status: "blocked" as const });

/** A definition of `id`, in or out of the ID. */
const definition = (id: SignalDefinition["id"], partOfId: boolean): SignalDefinition => ({
  id,
  category: "device",
  source: "script",
  identifies: 1,
  stability: 1,
  entropyBits: 1,
  partOfId,
  collect: blocked,
});

const INPUT: ReportInput = {
  definitions: [definition("canvas", true), definition("battery", false)],
  results: [
    {
      id: "canvas",
      hash: "ab12",
      reading: { status: "ok", value: { text: "x" }, summary: { key: "canvas" }, randomised: true },
    },
    { id: "battery", hash: null, reading: { status: "blocked" } },
  ],
  browserId: "a3f91c07e2b4",
  identifyingBits: 38,
  checks: [
    {
      id: "timezone",
      outcome: "consistent",
      message: "timezoneSame",
      params: { ip: "Europe/Berlin" },
    },
    { id: "automation", outcome: "unknown", message: "notEnoughData" },
  ],
  server: INFO_GERMAN_HOME_LINE,
  now: new Date("2026-12-06T12:00:00Z"),
};

describe("buildReport", () => {
  it("contains the ID, every signal, every check and what the server saw", () => {
    expect(buildReport(INPUT)).toEqual({
      generator: "fingerprint-me",
      generatedAt: "2026-12-06T12:00:00.000Z",
      browserId: "a3f91c07e2b4",
      identifyingBits: 38,
      signals: [
        {
          id: "canvas",
          status: "ok",
          partOfId: true,
          randomised: true,
          hash: "ab12",
          value: { text: "x" },
        },
        {
          id: "battery",
          status: "blocked",
          partOfId: false,
          randomised: false,
          hash: null,
          value: null,
        },
      ],
      checks: [
        {
          id: "timezone",
          outcome: "consistent",
          message: "timezoneSame",
          params: { ip: "Europe/Berlin" },
        },
        { id: "automation", outcome: "unknown", message: "notEnoughData", params: {} },
      ],
      server: INFO_GERMAN_HOME_LINE,
    });
  });

  it("works before anything was read", () => {
    const report = buildReport({
      ...INPUT,
      results: [],
      checks: [],
      browserId: null,
      server: null,
    });

    expect(report).toMatchObject({ browserId: null, signals: [], checks: [], server: null });
  });
});

describe("formatReport", () => {
  it("writes valid, indented JSON that reads back to the same report", () => {
    const report = buildReport(INPUT);
    const text = formatReport(report);

    expect(text.split("\n")[1]).toBe('  "generator": "fingerprint-me",');
    expect(JSON.parse(text)).toEqual(report);
  });
});
