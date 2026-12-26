import { type InitialLoading, useInitialLoading as useLibraryLoading } from 'minerva-ui-lib/hooks/use-initial-loading'
import { useMemo } from 'react'
import { INITIAL_LOADING_MIN_MS, LOADING_OVERLAY_FADE_MS } from '@/app/config/ui.config'
import { PLACEHOLDER_DRAWING_SEED } from '@/fingerprint/constants/fingerprint-drawing.constants'
import { drawFingerprint } from '@/fingerprint/services/fingerprint-drawing.service'
import { useFingerprintStore } from '@/fingerprint/store/fingerprint-store.context'
import type { DrawingStroke } from '@/fingerprint/types/fingerprint.types'

/** What {@link useInitialLoading} returns: where the overlay is, and what it draws. */
export interface UseInitialLoadingReturn extends InitialLoading {
  /**
   * The ridges the overlay draws: the placeholder drawing, so it never jumps to another shape when
   * the visitor's ID arrives mid-drawing.
   */
  strokes: readonly DrawingStroke[]
}

/**
 * The first-load overlay: covers the page until the first reading of the browser is done and
 * `INITIAL_LOADING_MIN_MS` has passed (whichever comes later), so the page appears once,
 * complete, instead of flickering as readings arrive. Then fades out over `LOADING_OVERLAY_FADE_MS`,
 * or disappears at once when the visitor prefers reduced motion. Happens once per page load:
 * "Read again" never brings it back. Only watches the reading; the page's `useFingerprint` starts it.
 *
 * @example
 * const { phase, covering, strokes } = useInitialLoading();
 */
export function useInitialLoading(): UseInitialLoadingReturn {
  const ready = useFingerprintStore((state) => state.status === 'done')
  const loading = useLibraryLoading({ ready, minimumMs: INITIAL_LOADING_MIN_MS, fadeMs: LOADING_OVERLAY_FADE_MS })
  const strokes = useMemo(() => drawFingerprint(PLACEHOLDER_DRAWING_SEED), [])

  return { ...loading, strokes }
}
