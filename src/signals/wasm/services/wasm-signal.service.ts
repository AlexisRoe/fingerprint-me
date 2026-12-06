import type { SignalReading } from "@/signals/types/signal.types";
import { WASM_BASE_MODULE, WASM_FEATURE_MODULES } from "@/signals/wasm/constants/wasm.constants";

/** The part of the `WebAssembly` object the signal uses. */
export interface WasmEngine {
  /** Whether the bytes form a valid module for this engine; never runs them. */
  validate: (bytes: BufferSource) => boolean;
}

/** The browser globals the WebAssembly signal uses. */
export interface WasmSource {
  /** Missing where WebAssembly is switched off (some hardened browsers, Safari Lockdown Mode). */
  WebAssembly?: WasmEngine;
}

/** Whether the engine accepts the module, treating a thrown error as "no". */
function accepts(engine: WasmEngine, bytes: readonly number[]): boolean {
  try {
    return engine.validate(Uint8Array.from(bytes)) === true;
  } catch {
    return false;
  }
}

/**
 * Asks the WebAssembly engine which of twelve newer features it supports (SIMD, threads, exceptions,
 * garbage collection, tail calls, 64-bit memory and more) by validating a tiny module for each. The set
 * dates the engine: it changes with browser updates and differs between Chrome, Firefox and Safari of
 * the same age. Nothing is compiled or run. `unsupported` without WebAssembly, `blocked` when the engine
 * refuses even an empty module.
 *
 * @param source Defaults to the browser window; tests pass a fake.
 * @example
 * await collectWasm(); // summary "12 of 12 WebAssembly features"
 */
export async function collectWasm(
  source: WasmSource = globalThis as unknown as WasmSource,
): Promise<SignalReading> {
  const engine = source.WebAssembly;
  if (!engine || typeof engine.validate !== "function") return { status: "unsupported" };

  const features = Object.fromEntries(
    Object.entries(WASM_FEATURE_MODULES).map(([name, bytes]) => [name, accepts(engine, bytes)]),
  );
  const supported = Object.values(features).filter(Boolean).length;
  const tested = Object.keys(features).length;
  if (supported === 0 && !accepts(engine, WASM_BASE_MODULE)) return { status: "blocked" };

  return { status: "ok", value: features, summary: { key: "wasm", params: { supported, tested } } };
}
