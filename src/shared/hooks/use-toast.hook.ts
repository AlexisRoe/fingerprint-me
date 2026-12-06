import { useCallback, useEffect, useRef, useState } from "react";
import { TOAST_DURATION_MS } from "@/app/config/ui.config";

/** What {@link useToast} returns. */
export interface UseToastReturn {
  /** The message shown now, or `null`. */
  message: string | null;
  /** Shows a message, replacing the current one, for `TOAST_DURATION_MS`. */
  show: (message: string) => void;
}

/**
 * A short confirmation message that hides itself after `TOAST_DURATION_MS`; a new message replaces
 * the old one and restarts the timer. The timer is cleared on unmount.
 *
 * @example
 * const toast = useToast();
 * toast.show(t("report.toastCopied"));
 */
export function useToast(): UseToastReturn {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const show = useCallback((next: string) => {
    clearTimeout(timer.current);
    setMessage(next);
    timer.current = setTimeout(() => setMessage(null), TOAST_DURATION_MS);
  }, []);

  return { message, show };
}
