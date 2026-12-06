import { describe, expect, it } from "vitest";
import { hashValue, sha256Hex, stableStringify } from "@/signals/utils/hash.utils";

describe("stableStringify", () => {
  it("sorts object keys at every level", () => {
    expect(stableStringify({ b: 1, a: [2, { d: 3, c: 4 }] })).toBe('{"a":[2,{"c":4,"d":3}],"b":1}');
  });

  it.each([
    [null, "null"],
    [true, "true"],
    [1.5, "1.5"],
    ['ü"<', '"ü\\"<"'],
    [[], "[]"],
    [{}, "{}"],
  ])("serialises %j like JSON", (value, expected) => {
    expect(stableStringify(value)).toBe(expected);
  });

  it("keeps array order, which carries meaning", () => {
    expect(stableStringify(["de", "en"])).not.toBe(stableStringify(["en", "de"]));
  });
});

describe("sha256Hex", () => {
  it("matches the SHA-256 test vector", async () => {
    await expect(sha256Hex("abc")).resolves.toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
});

describe("hashValue", () => {
  it("gives equal values the same hash whatever their key order", async () => {
    const first = await hashValue({ width: 1920, height: 1080 });
    const second = await hashValue({ height: 1080, width: 1920 });

    expect(first).toBe(second);
    expect(first).toMatch(/^[0-9a-f]{64}$/);
  });

  it("gives different values different hashes", async () => {
    expect(await hashValue({ cores: 8 })).not.toBe(await hashValue({ cores: 4 }));
  });
});
