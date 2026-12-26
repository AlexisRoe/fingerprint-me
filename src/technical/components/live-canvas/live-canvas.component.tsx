import { Text } from 'minerva-ui-lib/components/text'
import { useTranslation } from 'react-i18next'
import { useCanvasPreview } from '@/signals/canvas/hooks/use-canvas-preview.hook'
import { LiveView } from '@/technical/components/live-view/live-view.component'
import { useLiveReading } from '@/technical/hooks/use-live-reading.hook'

/**
 * The two test images of the canvas signal, drawn by the visitor's browser. They appear only after the
 * reading, so they cannot disturb it. They always stand on the light ground: their colours are measurement input, are made
 * for white and must never follow the mode.
 */
export function LiveCanvas() {
  const { t } = useTranslation()
  const { ready } = useLiveReading()
  const textRef = useCanvasPreview('text')
  const shapesRef = useCanvasPreview('shapes')

  return (
    <LiveView ready={ready}>
      <div data-ground="light" className="flex flex-wrap items-center gap-6 bg-background in-data-[ground=dark]:p-4">
        <canvas ref={textRef} role="img" aria-label={t('technical.underTheHood.live.canvasText')} className="max-w-full" />
        <canvas ref={shapesRef} role="img" aria-label={t('technical.underTheHood.live.canvasShapes')} className="max-w-full" />
      </div>
      <Text size="label">{t('technical.underTheHood.live.canvasNote')}</Text>
    </LiveView>
  )
}
