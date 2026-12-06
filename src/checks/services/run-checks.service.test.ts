import { describe, expect, it } from "vitest";
import { CHECK_DEFINITIONS } from "@/checks/constants/check-registry.constants";
import { checkInput } from "@/checks/fixtures/check-input.fixtures";
import { checkHostingNetwork } from "@/checks/services/network-checks.service";
import { runChecks } from "@/checks/services/run-checks.service";

describe("runChecks", () => {
  it("finds a consistent German home line consistent in every check it can compare", () => {
    const results = runChecks(CHECK_DEFINITIONS, checkInput());

    expect(results.map((result) => result.id)).toEqual([
      "webrtcLeak",
      "timezone",
      "hostingNetwork",
      "rttGap",
      "acceptLanguage",
      "userAgent",
      "clientHints",
      "automation",
      "tampering",
      "gpuTiming",
      "countryLanguage",
      "privateMode",
    ]);
    const compared = results.filter((result) => result.id !== "gpuTiming");
    expect(compared.every((result) => result.outcome === "consistent")).toBe(true);
    // The GPU check waits for the visitor to run the opt-in test.
    expect(results.find((result) => result.id === "gpuTiming")).toMatchObject({
      outcome: "unknown",
      message: "gpuNotRun",
    });
  });

  it("finds a VPN in the US with a leaking WebRTC address", () => {
    const results = runChecks(
      CHECK_DEFINITIONS,
      checkInput({
        serverInfo: (info) => {
          info.ip.address = "2a0b:f4c0::1";
          info.location.timezone = "America/New_York";
          info.location.country = "US";
          info.network.isHostingAsn = true;
        },
      }),
    );
    const outcome = (id: string) => results.find((result) => result.id === id)?.outcome;

    expect(outcome("webrtcLeak")).toBe("mismatch");
    expect(outcome("timezone")).toBe("mismatch");
    expect(outcome("hostingNetwork")).toBe("mismatch");
    expect(outcome("countryLanguage")).toBe("info");
  });

  it("compares nothing before a reading, without failing", () => {
    const results = runChecks(CHECK_DEFINITIONS, {
      results: [],
      serverInfo: null,
      now: new Date(),
      gpuTiming: null,
    });

    expect(results.every((result) => result.outcome === "unknown")).toBe(true);
  });

  it("counts a check that throws as unknown and still runs the others", () => {
    const results = runChecks(
      [
        {
          id: "timezone",
          run: () => {
            throw new Error("broken");
          },
        },
        { id: "hostingNetwork", run: checkHostingNetwork },
      ],
      checkInput(),
    );

    expect(results).toEqual([
      { id: "timezone", outcome: "unknown", message: "notEnoughData" },
      {
        id: "hostingNetwork",
        outcome: "consistent",
        message: "hostingNo",
        params: { organisation: "Deutsche Telekom AG" },
      },
    ]);
  });
});
