import { describe, expect, it } from "vitest";
import { WASM_FEATURE_MODULES } from "@/signals/wasm/constants/wasm.constants";
import { collectWasm } from "@/signals/wasm/services/wasm-signal.service";

const FEATURES = Object.keys(WASM_FEATURE_MODULES);

describe("collectWasm", () => {
  it("tests every feature against the real WebAssembly engine", async () => {
    const reading = await collectWasm({ WebAssembly });

    expect(reading).toEqual({
      status: "ok",
      value: Object.fromEntries(FEATURES.map((feature) => [feature, true])),
      summary: { key: "wasm", params: { supported: FEATURES.length, tested: FEATURES.length } },
    });
  });

  it("holds a valid module for every feature, so a missing feature is the browser's answer", () => {
    for (const bytes of Object.values(WASM_FEATURE_MODULES)) {
      const corrupted = Uint8Array.from(bytes);
      corrupted[corrupted.length - 1] = (corrupted.at(-1) ?? 0) ^ 0xff;

      expect(WebAssembly.validate(Uint8Array.from(bytes))).toBe(true);
      expect(WebAssembly.validate(corrupted)).toBe(false);
    }
  });

  it("records which features an older engine lacks", async () => {
    const lacking = [WASM_FEATURE_MODULES.gc, WASM_FEATURE_MODULES.memory64].map(String);
    const reading = await collectWasm({
      WebAssembly: { validate: (bytes) => !lacking.includes(String(bytes)) },
    });

    expect(reading).toMatchObject({
      status: "ok",
      value: { gc: false, memory64: false, simd: true },
      summary: { params: { supported: FEATURES.length - 2 } },
    });
  });

  it("only validates and never compiles or runs a module", async () => {
    const calls: string[] = [];
    await collectWasm({
      WebAssembly: {
        validate: () => {
          calls.push("validate");
          return true;
        },
        compile: () => {
          calls.push("compile");
        },
        instantiate: () => {
          calls.push("instantiate");
        },
      } as never,
    });

    expect(new Set(calls)).toEqual(new Set(["validate"]));
  });

  it("records a feature whose check throws as unsupported", async () => {
    const reading = await collectWasm({
      WebAssembly: {
        validate: (bytes) => {
          if ((bytes as Uint8Array).length > 8) throw new TypeError("unknown opcode");
          return true;
        },
      },
    });

    expect(reading).toMatchObject({ status: "ok", summary: { params: { supported: 0 } } });
  });

  it("is blocked when even a plain module is refused (WebAssembly switched off)", async () => {
    await expect(collectWasm({ WebAssembly: { validate: () => false } })).resolves.toEqual({
      status: "blocked",
    });
  });

  it("is unsupported without WebAssembly", async () => {
    await expect(collectWasm({})).resolves.toEqual({ status: "unsupported" });
  });
});
