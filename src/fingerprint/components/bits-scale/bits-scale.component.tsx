import { Text } from 'minerva-ui-lib/components/text'
import { MetricsComparison } from 'minerva-ui-lib/minerva/metrics-bar'
import { useTranslation } from 'react-i18next'
import { BITS_LANDMARKS } from '@/fingerprint/constants/bits-landmarks.constants'
import { useFingerprint } from '@/fingerprint/hooks/use-fingerprint.hook'

/** Writes the figures of the scale as "20 bits", in the visitor's language. */
const BITS_FORMAT = { style: 'unit', unit: 'bit', unitDisplay: 'long' } as const satisfies Intl.NumberFormatOptions

/**
 * The visitor's identifying power: the bits as an estimate, and where they stand between the bits that
 * single out one person in a village, a city and the whole world. Stands at 0 until the browser has been read.
 */
export function BitsScale() {
  const { t } = useTranslation()
  const { status, bits } = useFingerprint()
  const reading = status !== 'done'

  return (
    <div className="flex min-w-0 flex-col gap-6" data-testid="bits-scale">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <Text size="name">{t('card.power')}</Text>
        <Text size="data" aria-live="polite" data-testid="bits-value">
          {reading ? '…' : t('card.powerValue', { count: bits })}
        </Text>
      </div>
      <MetricsComparison
        value={reading ? 0 : bits}
        label={t('card.you')}
        format={BITS_FORMAT}
        landmarks={BITS_LANDMARKS.map((landmark) => ({
          name: t(`card.landmarks.${landmark.id}.name`),
          shortName: t(`card.landmarks.${landmark.id}.short`),
          value: landmark.bits,
        }))}
      />
      <Text size="label" className="text-muted-foreground">
        {t('card.landmarksNote')}
      </Text>
    </div>
  )
}
