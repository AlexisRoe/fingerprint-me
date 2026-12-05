import { useCallback, useSyncExternalStore } from "react";

/**
 * Whether a CSS media query currently matches, updated live when it changes (window resized, device
 * rotated, setting toggled). Returns `false` where `matchMedia` is unavailable, e.g. in old browsers.
 * Use it when a component must render different markup per layout; prefer plain CSS when only the
 * styling differs.
 *
 * @param query A media query list, e.g. `"(max-width: 600px)"`.
 * @example
 * const isPhone = useMediaQuery(PHONE_MEDIA_QUERY);
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = globalThis.matchMedia?.(query);
      list?.addEventListener("change", onChange);
      return () => list?.removeEventListener("change", onChange);
    },
    [query],
  );
  const getSnapshot = () => globalThis.matchMedia?.(query).matches ?? false;

  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
