import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlagIcon } from "@/i18n/components/flag-icon/flag-icon.component";
import { LanguageIcon } from "@/i18n/components/language-icon/language-icon.component";
import { useLanguage } from "@/i18n/hooks/use-language.hook";
import type { Language } from "@/i18n/types/language.types";
import { cx } from "@/shared/utils/cx.utils";
import "@/i18n/components/language-switcher/language-switcher.component.css";

/**
 * Lets the visitor pick the interface language (English, German, Spanish) on every screen size: a
 * white flag button opens a menu listing each language with its country flag and native name. The
 * choice applies at once and is remembered on the device. Keyboard: Enter/Space opens and selects,
 * arrow keys and Home/End move, Escape and Tab close; focus returns to the flag button.
 */
export function LanguageSwitcher() {
  const { t } = useTranslation();
  const { language, options, setLanguage } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [focusIndex, setFocusIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const menuId = useId();
  const current = options.find((option) => option.code === language) ?? options[0];

  useEffect(() => {
    if (isOpen) itemRefs.current[focusIndex]?.focus();
  }, [isOpen, focusIndex]);

  useEffect(() => {
    if (!isOpen) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer);
  }, [isOpen]);

  const open = () => {
    setFocusIndex(
      Math.max(
        0,
        options.findIndex((option) => option.code === language),
      ),
    );
    setIsOpen(true);
  };

  const close = () => {
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const select = (code: Language) => {
    setLanguage(code);
    close();
  };

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = options.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: focusIndex === last ? 0 : focusIndex + 1,
      ArrowUp: focusIndex === 0 ? last : focusIndex - 1,
      Home: 0,
      End: last,
    };
    const next = moves[event.key];

    if (next !== undefined) {
      event.preventDefault();
      setFocusIndex(next);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "Tab") {
      setIsOpen(false);
    }
  };

  return (
    <div className="fpm-language-menu" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="fpm-language-menu__trigger"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        aria-label={t("language.current", { language: current?.nativeName ?? "" })}
        onClick={() => (isOpen ? close() : open())}
      >
        <LanguageIcon />
      </button>
      {isOpen && (
        <div
          id={menuId}
          className="fpm-language-menu__list"
          role="menu"
          aria-label={t("language.choose")}
          onKeyDown={onMenuKeyDown}
        >
          {options.map((option, index) => (
            <button
              key={option.code}
              ref={(element) => {
                itemRefs.current[index] = element;
              }}
              type="button"
              role="menuitemradio"
              className={cx("fpm-language-menu__item", [
                "fpm-language-menu__item--active",
                option.code === language,
              ])}
              aria-checked={option.code === language}
              tabIndex={index === focusIndex ? 0 : -1}
              lang={option.code}
              onClick={() => select(option.code)}
            >
              <FlagIcon flag={option.flag} />
              {option.nativeName}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
