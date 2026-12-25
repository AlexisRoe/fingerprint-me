import type { ReactNode } from "react";

/** Props of {@link IconTile}. */
export interface IconTileProps {
  /** One icon of 16px from `minerva-ui-lib/icons`. */
  children: ReactNode;
}

/**
 * A small dark tile that holds an icon above the title of a card, in the look of the library's workflow
 * steps. It is decoration and hidden from screen readers, so the title must say everything.
 *
 * @example
 * <IconTile><LinkIcon /></IconTile>
 */
export function IconTile({ children }: IconTileProps) {
  return (
    <span
      aria-hidden="true"
      className="mb-2 flex size-8 shrink-0 items-center justify-center rounded-md bg-foreground text-background"
    >
      {children}
    </span>
  );
}
