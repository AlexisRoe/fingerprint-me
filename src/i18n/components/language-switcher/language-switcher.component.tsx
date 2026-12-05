import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlagIcon } from "@/i18n/components/flag-icon/flag-icon.component";
import { type LanguageOption, useLanguage } from "@/i18n/hooks/use-language.hook";
import type { Language } from "@/i18n/types/language.types";
import { PHONE_MEDIA_QUERY } from "@/shared/constants/breakpoints.constants";
import { useMediaQuery } from "@/shared/hooks/use-media-query.hook";
import { cx } from "@/shared/utils/cx.utils";
import "@/i18n/components/language-switcher/language-switcher.component.css";

/**
 * Lets the visitor pick the interface language (English, German, Spanish); the choice applies at once
 * and is remembered on the device. On wide screens it is a row of toggle buttons (EN / DE / ES); on
 * phones it collapses into a small flag button that opens a menu, so the header stays one line.
 */
export function LanguageSwitcher() {
  const { language, options, setLanguage } = useLanguage();
  const isPhone = useMediaQuery(PHONE_MEDIA_QUERY);

  return isPhone ? (
    <LanguageMenu language={language} options={options} onSelect={setLanguage} />
  ) : (
    <LanguageButtons language={language} options={options} onSelect={setLanguage} />
  );
}

/** Props shared by both switcher layouts. */
interface LanguageChoiceProps {
  /** The language shown right now. */
  language: Language;
  /** The languages to offer, in order. */
  options: readonly LanguageOption[];
  /** Called with the language the visitor picked. */
  onSelect: (language: Language) => void;
}

/** The wide-screen switcher: one toggle button per language. */
function LanguageButtons({ language, options, onSelect }: LanguageChoiceProps) {
  const { t } = useTranslation();

  return (
    <fieldset className="fpm-language-switcher" aria-label={t("language.label")}>
      {options.map((option) => (
        <button
          key={option.code}
          type="button"
          className={cx("fpm-language-switcher__button", [
            "fpm-language-switcher__button--active",
            option.code === language,
          ])}
          aria-pressed={option.code === language}
          title={option.nativeName}
          lang={option.code}
          onClick={() => onSelect(option.code)}
        >
          {option.shortLabel}
        </button>
      ))}
    </fieldset>
  );
}

/**
 * The phone switcher: a flag button opening a menu of languages. Keyboard: Enter/Space opens and
 * selects, arrow keys and Home/End move, Escape and Tab close; focus returns to the flag button.
 */
function LanguageMenu({ language, options, onSelect }: LanguageChoiceProps) {
  const { t } = useTranslation();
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
    onSelect(code);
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
        {current && <FlagIcon flag={current.flag} />}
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
