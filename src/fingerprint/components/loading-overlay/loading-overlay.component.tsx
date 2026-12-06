import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { FingerprintDrawing } from "@/fingerprint/components/fingerprint-drawing/fingerprint-drawing.component";
import { useInitialLoading } from "@/fingerprint/hooks/use-initial-loading.hook";
import { cx } from "@/shared/utils/cx.utils";
import "@/fingerprint/components/loading-overlay/loading-overlay.component.css";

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
 *   <div className="fpm-app">…</div>
 * </LoadingOverlay>
 */
export function LoadingOverlay({ children }: LoadingOverlayProps) {
  const { t } = useTranslation();
  const { phase, covering, strokes } = useInitialLoading();

  return (
    <>
      <div className="fpm-loading-overlay__page" inert={covering}>
        {children}
      </div>
      {phase !== "gone" && (
        <div
          className={cx("fpm-loading-overlay", ["fpm-loading-overlay--leaving", !covering])}
          role="status"
          aria-busy={covering}
        >
          <FingerprintDrawing strokes={strokes} animated />
          <p className="fpm-loading-overlay__text">{t("loading.reading")}</p>
        </div>
      )}
    </>
  );
}
