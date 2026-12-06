import { API_PATHS } from "@/signals/apis/constants/apis.constants";
import type { SignalReading } from "@/signals/types/signal.types";

/** Whether the path (e.g. `"navigator.usb"`) leads to a defined value from `root`. */
function exists(root: object, path: string): boolean {
  let current: unknown = root;
  for (const part of path.split(".")) {
    if (current === null || current === undefined) return false;
    try {
      // `in` instead of reading the value: some getters (e.g. navigator.xr) have side effects.
      if (!(part in (current as object))) return false;
      current = (current as Record<string, unknown>)[part];
    } catch {
      return false;
    }
  }
  return current !== undefined && current !== null;
}

/**
 * Checks which of a fixed list of newer browser interfaces exist. The set changes with browser,
 * version and flags. The value is the sorted list of present ones. Always `ok`.
 *
 * @param root Where to look; defaults to `globalThis`.
 * @example
 * await collectApis(); // summary "24 of 35 features present"
 */
export async function collectApis(root: object = globalThis): Promise<SignalReading> {
  const present = API_PATHS.filter((path) => exists(root, path));

  return {
    status: "ok",
    value: [...present].sort(),
    summary: { key: "apis", params: { present: present.length, tested: API_PATHS.length } },
  };
}
