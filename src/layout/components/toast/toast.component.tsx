import "@/layout/components/toast/toast.component.css";

/** Props of {@link Toast}. */
export interface ToastProps {
  /** The message to show; nothing is shown when `null`. */
  message: string | null;
}

/**
 * A short message at the bottom of the screen confirming an action. The live region is always in the
 * page, so screen readers announce every new message.
 */
export function Toast({ message }: ToastProps) {
  return (
    <div className="fpm-toast" role="status" aria-live="polite">
      {message && <p className="fpm-toast__message">{message}</p>}
    </div>
  );
}
