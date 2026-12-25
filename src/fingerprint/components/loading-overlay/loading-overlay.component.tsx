import { Text } from "minerva-ui-lib/components/text";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { FingerprintDrawing } from "@/fingerprint/components/fingerprint-drawing/fingerprint-drawing.component";
import { useInitialLoading } from "@/fingerprint/hooks/use-initial-loading.hook";
import { cx } from "@/shared/utils/cx.utils";

/** Props of {@link LoadingOverlay}. */
export interface LoadingOverlayProps {
  /** The page it covers; rendered (and read) from the start, but out of reach while covered. */
  children: ReactNode;
}

/**
 * Covers the page on first load with a fingerprint being drawn ridge by ridge and "Reading your
 * browser…", so the page appears once, complete, instead of flickering while signals are read
 * (issue #12). Wrap the whole page in it once; it fades out and removes itself when the first
 * reading is done and the minimum time has passed, and never comes back during the visit. While
 * covering, the page behind it is `inert` (no focus, not announced).
 *
 * @example
 * <LoadingOverlay>
 *   <div>…</div>
 * </LoadingOverlay>
 */
export function LoadingOverlay({ children }: LoadingOverlayProps) {
  const { t } = useTranslation();
  const { phase, covering, strokes } = useInitialLoading();

  return (
    <>
      <div className="contents" inert={covering}>
        {children}
      </div>
      {phase !== "gone" && (
        <div
          data-state={covering ? "covering" : "leaving"}
          className={cx(
            "fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-background text-foreground transition-opacity duration-300",
            ["pointer-events-none opacity-0", !covering],
          )}
          role="status"
          aria-busy={covering}
        >
          <FingerprintDrawing strokes={strokes} animated />
          <Text>{t("loading.reading")}</Text>
        </div>
      )}
    </>
  );
}
