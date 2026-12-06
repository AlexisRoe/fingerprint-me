import { describe, expect, it } from "vitest";
import {
  computeFingerprintId,
  formatFingerprintId,
  idComponents,
} from "@/fingerprint/services/fingerprint-id.service";
import type { SignalDefinition, SignalReading, SignalResult } from "@/signals/types/signal.types";

/** A definition that is or is not part of the ID. */
const definition = (id: SignalDefinition["id"], partOfId = true): SignalDefinition => ({
  id,
  category: "device",
  source: "script",
  identifies: 1,
  stability: 1,
  entropyBits: 1,
  partOfId,
  collect: async () => ({ status: "unsupported" }),
});

const OK: SignalReading = { status: "ok", value: 1, summary: { key: "cpuCores" } };

/** A result with the given hash and reading. */
const result = (
  id: SignalResult["id"],
  hash: string | null,
  reading: SignalReading = OK,
): SignalResult => ({
  id,
  reading,
  hash,
});

const DEFINITIONS = [definition("screen"), definition("cpu"), definition("battery", false)];

describe("computeFingerprintId", () => {
  it("gives a 12 character hex ID", async () => {
    await expect(computeFingerprintId(DEFINITIONS, [result("screen", "aa")])).resolves.toMatch(
      /^[0-9a-f]{12}$/,
    );
  });

  it("does not depend on the order the signals finished in", async () => {
    const first = await computeFingerprintId(DEFINITIONS, [
      result("screen", "aa"),
      result("cpu", "bb"),
    ]);
    const second = await computeFingerprintId(DEFINITIONS, [
      result("cpu", "bb"),
      result("screen", "aa"),
    ]);

    expect(first).toBe(second);
  });

  it("changes when a stable component changes", async () => {
    const first = await computeFingerprintId(DEFINITIONS, [
      result("screen", "aa"),
      result("cpu", "bb"),
    ]);
    const second = await computeFingerprintId(DEFINITIONS, [
      result("screen", "aa"),
      result("cpu", "bc"),
    ]);

    expect(first).not.toBe(second);
  });

  it("ignores volatile, randomised and unread signals", async () => {
    const base = await computeFingerprintId(DEFINITIONS, [result("screen", "aa")]);
    const withNoise = await computeFingerprintId(DEFINITIONS, [
      result("screen", "aa"),
      result("battery", "zz"),
      result("cpu", "yy", { ...OK, randomised: true }),
    ]);
    const withUnread = await computeFingerprintId(DEFINITIONS, [
      result("screen", "aa"),
      result("cpu", null, { status: "blocked" }),
    ]);

    expect(withNoise).toBe(base);
    expect(withUnread).toBe(base);
  });

  it("is null when nothing could be read", async () => {
    await expect(
      computeFingerprintId(DEFINITIONS, [result("screen", null, { status: "failed" })]),
    ).resolves.toBeNull();
  });

  it("ignores results of unknown signals", () => {
    expect(idComponents([], [result("screen", "aa")])).toEqual([]);
  });
});

describe("formatFingerprintId", () => {
  it.each([
    ["a3f91c07e2b4", "a3f9 1c07 e2b4"],
    ["a3f9", "a3f9"],
    ["a3f91", "a3f9 1"],
    ["", ""],
  ])("formats %j as %j", (id, expected) => {
    expect(formatFingerprintId(id)).toBe(expected);
  });
});
