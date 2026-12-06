import { useEffect, useMemo, useState } from "react";
import { INITIAL_LOADING_MIN_MS, LOADING_OVERLAY_FADE_MS } from "@/app/config/ui.config";
import { PLACEHOLDER_DRAWING_SEED } from "@/fingerprint/constants/fingerprint-drawing.constants";
import { drawFingerprint } from "@/fingerprint/services/fingerprint-drawing.service";
import { useFingerprintStore } from "@/fingerprint/store/fingerprint-store.context";
import type { DrawingStroke, InitialLoadingPhase } from "@/fingerprint/types/fingerprint.types";
import { REDUCED_MOTION_MEDIA_QUERY } from "@/shared/constants/motion.constants";
import { useMediaQuery } from "@/shared/hooks/use-media-query.hook";

/** What {@link useInitialLoading} returns. */
export interface UseInitialLoadingReturn {
  /** Where the overlay is; it only ever moves forward, so a later reading never brings it back. */
  phase: InitialLoadingPhase;
  /** Whether the page behind the overlay must stay out of reach (`phase === "covering"`). */
  covering: boolean;
  /**
   * The ridges the overlay draws: the placeholder drawing, so it never jumps to another shape when
   * the visitor's ID arrives mid-drawing.
   */
  strokes: readonly DrawingStroke[];
}

/**
 * The first-load overlay's timing: covers the page until the first reading of the browser is done
 * and `INITIAL_LOADING_MIN_MS` has passed (whichever comes later), so the page appears once,
 * complete, instead of flickering as readings arrive. Then fades out over `LOADING_OVERLAY_FADE_MS`,
 * or disappears at once when the visitor prefers reduced motion. Happens once per page load:
 * "Read again" never brings it back. Only watches the reading; the page's `useFingerprint` starts it.
 *
 * @example
 * const { phase, covering, strokes } = useInitialLoading();
 */
export function useInitialLoading(): UseInitialLoadingReturn {
  const status = useFingerprintStore((state) => state.status);
  const reducedMotion = useMediaQuery(REDUCED_MOTION_MEDIA_QUERY);
  const [phase, setPhase] = useState<InitialLoadingPhase>("covering");
  const [minimumPassed, setMinimumPassed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMinimumPassed(true), INITIAL_LOADING_MIN_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (phase === "covering" && minimumPassed && status === "done") {
      setPhase(reducedMotion ? "gone" : "leaving");
    }
  }, [phase, minimumPassed, status, reducedMotion]);

  useEffect(() => {
    if (phase !== "leaving") return;
    const timer = setTimeout(() => setPhase("gone"), LOADING_OVERLAY_FADE_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  const strokes = useMemo(() => drawFingerprint(PLACEHOLDER_DRAWING_SEED), []);

  return { phase, covering: phase === "covering", strokes };
}
