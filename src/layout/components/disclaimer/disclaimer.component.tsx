import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import "@/layout/components/disclaimer/disclaimer.component.css";

/** Translation keys of the disclaimer's paragraphs, in reading order. */
const DISCLAIMER_PARAGRAPHS = [
  "footer.disclaimer.note",
  "footer.disclaimer.requests",
  "footer.disclaimer.cssProbe",
] as const;

/**
 * The "Disclaimer" link-styled button under the footer's build line. Pressing it opens a popover above
 * it with what happens to the visitor's data, which outside requests the page makes (its own server
 * and Cloudflare's STUN server) and what the CSS-only probe keeps. The × in its top right corner,
 * Escape (both return focus to the button), pressing the button again or a click anywhere else
 * closes it.
 */
export function Disclaimer() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverId = useId();
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer);
  }, [isOpen]);

  const close = () => {
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (isOpen && event.key === "Escape") {
      event.preventDefault();
      close();
    }
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: only catches Escape bubbling from inside
    <div ref={rootRef} className="fpm-disclaimer" onKeyDown={onKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        className="fpm-disclaimer__trigger"
        aria-expanded={isOpen}
        aria-controls={popoverId}
        onClick={() => setIsOpen((open) => !open)}
      >
        {t("footer.disclaimer.label")}
      </button>
      <section
        id={popoverId}
        className="fpm-disclaimer__popover"
        aria-labelledby={titleId}
        hidden={!isOpen}
      >
        <button
          type="button"
          className="fpm-disclaimer__close"
          aria-label={t("footer.disclaimer.close")}
          onClick={close}
        >
          <span aria-hidden="true">×</span>
        </button>
        <h2 id={titleId} className="fpm-disclaimer__title">
          {t("footer.disclaimer.title")}
        </h2>
        {DISCLAIMER_PARAGRAPHS.map((key) => (
          <p key={key} className="fpm-disclaimer__text">
            {t(key)}
          </p>
        ))}
      </section>
    </div>
  );
}
