import type { JsonValue } from "@/signals/types/signal.types";

/**
 * Serialises a JSON value with object keys in sorted order, so equal values always give the same text
 * (and hash) regardless of the order their properties were created in.
 *
 * @example
 * stableStringify({ b: 1, a: [2, { d: 3, c: 4 }] }); // '{"a":[2,{"c":4,"d":3}],"b":1}'
 */
export function stableStringify(value: JsonValue): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((item) => stableStringify(item)).join(",")}]`;

  const record = value as { readonly [key: string]: JsonValue };
  const entries = Object.keys(record)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key] ?? null)}`);
  return `{${entries.join(",")}}`;
}

/**
 * SHA-256 of a text as 64 lowercase hex characters, computed by the browser's Web Crypto API.
 *
 * @example
 * await sha256Hex("abc"); // "ba7816bf…"
 */
export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Hash of a raw signal value: SHA-256 of its {@link stableStringify} form, hex encoded.
 *
 * @example
 * await hashValue({ cores: 8 }); // same as hashValue of an equal object built in another order
 */
export function hashValue(value: JsonValue): Promise<string> {
  return sha256Hex(stableStringify(value));
}
