import "@/i18n/components/language-icon/language-icon.component.css";

/**
 * A plain flag outline marking the language menu. It is drawn in the current text colour (white on the
 * dark header) and looks the same whatever language is shown, so it reads as "language" rather than as
 * one country. Purely decorative: it is hidden from assistive technology, so the surrounding control
 * must carry an accessible name.
 *
 * @example
 * <button aria-label="Language: English"><LanguageIcon /></button>
 */
export function LanguageIcon() {
  return (
    <svg
      className="fpm-language-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M6.5 21V3" />
      <path d="M6.5 3h11L15 7.5l2.5 4.5h-11" />
    </svg>
  );
}
