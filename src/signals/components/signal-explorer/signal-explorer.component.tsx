import { Button } from 'minerva-ui-lib/components/button'
import { Container } from 'minerva-ui-lib/components/container'
import { EmptyState, EmptyStateContent, EmptyStateDescription, EmptyStateHeader, EmptyStateTitle } from 'minerva-ui-lib/components/empty-state'
import { Field, FieldLabel } from 'minerva-ui-lib/components/field'
import { SearchField } from 'minerva-ui-lib/components/search-field'
import { Section } from 'minerva-ui-lib/components/section'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from 'minerva-ui-lib/components/select'
import { Text } from 'minerva-ui-lib/components/text'
import type { GlobeIcon } from 'minerva-ui-lib/icons'
import { SectionHeader } from 'minerva-ui-lib/minerva/section-header'
import { useTranslation } from 'react-i18next'
import { useFingerprint } from '@/fingerprint/hooks/use-fingerprint.hook'
import { SECTION_IDS } from '@/shared/constants/sections.constants'
import { SignalCard } from '@/signals/components/signal-card/signal-card.component'
import { CATEGORY_ICONS } from '@/signals/constants/category-icons.constants'
import { CATEGORY_FILTERS, SIGNAL_SORTS, SOURCE_FILTERS } from '@/signals/constants/signal-explorer.constants'
import { useSignalExplorer } from '@/signals/hooks/use-signal-explorer.hook'

/** One option of a {@link FilterSelect}. */
interface FilterOption<Value extends string> {
  /** The value that is set when the option is chosen. */
  value: Value
  /** The option in words. */
  label: string
  /** Helps to scan the list; the label says the same in words. */
  icon?: typeof GlobeIcon | undefined
  /** How many signals the option finds. */
  count?: number
}

/** Props of {@link FilterSelect}. */
interface FilterSelectProps<Value extends string> {
  /** The name above the list. */
  label: string
  /** The options, in the order of the list. */
  options: readonly FilterOption<Value>[]
  /** The chosen option; there always is one. */
  value: Value
  /** Called with the option the visitor chose. */
  onChange: (value: Value) => void
}

/** A list to choose one filter from, with an icon and a count where the options have them. */
function FilterSelect<Value extends string>({ label, options, value, onChange }: FilterSelectProps<Value>) {
  const withIcons = options.some((option) => option.icon)
  const show = ({ icon: Icon, label: words, count }: FilterOption<Value>, inList: boolean) => (
    <span className="flex items-center gap-2">
      {Icon ? <Icon className="size-4 shrink-0" /> : inList && withIcons && <span className="size-4 shrink-0" />}
      {/* The space keeps word and count apart for screen readers. */}
      <span className="truncate">{words}</span> {count !== undefined && <span className="ms-auto font-mono text-caption">{count}</span>}
    </span>
  )

  return (
    <Field>
      <FieldLabel nativeLabel={false} render={<div />}>
        {label}
      </FieldLabel>
      <Select
        items={options}
        value={value}
        onValueChange={(chosen) => {
          if (chosen) onChange(chosen)
        }}
      >
        <SelectTrigger>
          <SelectValue>
            {(chosen: Value) => {
              const option = options.find((candidate) => candidate.value === chosen)
              return option && show(option, false)
            }}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {show(option, true)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

/**
 * "N signals, and where each one comes from": every signal as a card with search and, below it, lists
 * for the category (with match counts), the source and the order, a live "Showing k of n" line, reset, and an empty
 * state. Readings appear as they finish.
 */
export function SignalExplorer() {
  const { t } = useTranslation()
  const { definitions, results } = useFingerprint()
  const explorer = useSignalExplorer(definitions, results)
  const { filters } = explorer
  const titleId = `${SECTION_IDS.signals}-title`
  const categories = CATEGORY_FILTERS.map((category) => ({
    value: category,
    label: t(`signals.categories.${category}`),
    icon: category === 'all' ? undefined : CATEGORY_ICONS[category],
    count: explorer.categoryCounts[category],
  }))
  const sources = SOURCE_FILTERS.map((source) => ({ value: source, label: t(`signals.sources.${source}`) }))
  const sorts = SIGNAL_SORTS.map((sort) => ({ value: sort, label: t(`signals.sorts.${sort}`) }))

  return (
    <Section id={SECTION_IDS.signals} aria-labelledby={titleId}>
      <Container className="flex flex-col gap-12">
        <SectionHeader eyebrow={t('signals.eyebrow')} title={t('signals.title', { count: explorer.total })} titleId={titleId}>
          {t('signals.lead')}
        </SectionHeader>

        <div className="flex flex-col gap-6">
          <Field>
            <FieldLabel>{t('signals.searchLabel')}</FieldLabel>
            <SearchField
              value={filters.query}
              onValueChange={explorer.setQuery}
              placeholder={t('signals.searchPlaceholder')}
              autoComplete="off"
              spellCheck={false}
            />
          </Field>
          <div className="grid gap-4 md:grid-cols-3">
            <FilterSelect label={t('signals.categoryLabel')} options={categories} value={filters.category} onChange={explorer.setCategory} />
            <FilterSelect label={t('signals.sourceLabel')} options={sources} value={filters.source} onChange={explorer.setSource} />
            <FilterSelect label={t('signals.sortLabel')} options={sorts} value={filters.sort} onChange={explorer.setSort} />
          </div>

          <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
            <Text size="label" aria-live="polite">
              {t('signals.showing', { shown: explorer.cards.length, count: explorer.total })}
            </Text>
            {explorer.filtered && (
              <Button variant="ghost" className="max-sm:-ms-4" onClick={explorer.reset}>
                {t('signals.reset')}
              </Button>
            )}
          </div>

          {explorer.cards.length === 0 ? (
            <EmptyState>
              <EmptyStateHeader>
                <EmptyStateTitle>{t('signals.empty', { query: filters.query })}</EmptyStateTitle>
                <EmptyStateDescription>{t('signals.emptyHint')}</EmptyStateDescription>
              </EmptyStateHeader>
              <EmptyStateContent>
                <Button variant="secondary" onClick={explorer.reset}>
                  {t('signals.reset')}
                </Button>
              </EmptyStateContent>
            </EmptyState>
          ) : (
            // Every card takes three rows (name, value, ratings) and shares them through a subgrid, so
            // they line up. Dense packing fills the gap an open, full-width card would leave.
            <div data-testid="signal-grid" className="grid grid-flow-row-dense grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {explorer.cards.map((card) => (
                <SignalCard key={card.id} card={card} onToggle={() => explorer.toggle(card.id)} onToggleAllData={() => explorer.toggleAllData(card.id)} />
              ))}
            </div>
          )}
        </div>
      </Container>
    </Section>
  )
}
