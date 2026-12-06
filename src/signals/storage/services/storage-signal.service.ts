import type { SignalReading } from "@/signals/types/signal.types";
import { finiteOrNull } from "@/signals/utils/value-guards.utils";

/** Bytes per GB, as storage quotas are reported in decimal units. */
const BYTES_PER_GB = 1e9;

/** The browser globals the storage signal reads. */
export interface StorageSource {
  /** The browser's `navigator`. */
  navigator?: {
    /** Whether cookies are allowed. */
    cookieEnabled?: boolean;
    /** The Storage API; missing in insecure contexts. */
    storage?: {
      /** Quota and usage in bytes; the quota is much smaller in private windows. */
      estimate?: () => Promise<{ quota?: number; usage?: number }>;
    };
  };
  /** Present unless storage is disabled. */
  localStorage?: unknown;
  /** Present unless storage is disabled. */
  sessionStorage?: unknown;
  /** Present unless storage is disabled. */
  indexedDB?: unknown;
}

/** Whether reading the property throws (some browsers throw when storage is disabled). */
function available(read: () => unknown): boolean {
  try {
    return read() !== undefined && read() !== null;
  } catch {
    return false;
  }
}

/**
 * Reads which storage the browser allows (cookies, local, session, IndexedDB), the storage quota,
 * which depends on disk size and is far smaller in private windows, and how many bytes this site
 * already stores (a fresh profile or private window starts near zero). The card shows e.g. "cookies
 * on · 299.4 GB quota". `unsupported` without a navigator.
 *
 * @example
 * await collectStorage();
 */
export async function collectStorage(
  source: StorageSource = globalThis as unknown as StorageSource,
): Promise<SignalReading> {
  const navigator = source.navigator;
  if (!navigator) return { status: "unsupported" };

  let quota: number | null = null;
  let usage: number | null = null;
  try {
    const estimate = await navigator.storage?.estimate?.();
    quota = typeof estimate?.quota === "number" ? estimate.quota : null;
    usage = finiteOrNull(estimate?.usage);
  } catch {
    quota = null;
  }
  const cookies = navigator.cookieEnabled === true;
  const quotaGb = quota === null ? null : Math.round((quota / BYTES_PER_GB) * 10) / 10;
  const cookiesToken = { token: cookies ? "on" : "off" } as const;

  return {
    status: "ok",
    value: {
      cookies,
      localStorage: available(() => source.localStorage),
      sessionStorage: available(() => source.sessionStorage),
      indexedDB: available(() => source.indexedDB),
      quotaGb,
      usageBytes: usage !== null && usage >= 0 ? usage : null,
    },
    summary:
      quotaGb === null
        ? { key: "storageNoQuota", params: { cookies: cookiesToken } }
        : { key: "storageQuota", params: { cookies: cookiesToken, quota: quotaGb } },
  };
}
