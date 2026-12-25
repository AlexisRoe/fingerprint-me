import { Button } from "minerva-ui-lib/components/button";
import { Container } from "minerva-ui-lib/components/container";
import {
  EmptyState,
  EmptyStateContent,
  EmptyStateDescription,
  EmptyStateHeader,
  EmptyStateTitle,
} from "minerva-ui-lib/components/empty-state";
import { Field, FieldLabel } from "minerva-ui-lib/components/field";
import { SearchField } from "minerva-ui-lib/components/search-field";
import { Section } from "minerva-ui-lib/components/section";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "minerva-ui-lib/components/select";
import { Text } from "minerva-ui-lib/components/text";
import { ToggleGroup, ToggleGroupItem } from "minerva-ui-lib/components/toggle-group";
import { SectionHeader } from "minerva-ui-lib/minerva/section-header";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useFingerprint } from "@/fingerprint/hooks/use-fingerprint.hook";
import { SECTION_IDS } from "@/shared/constants/sections.constants";
import { SignalCard } from "@/signals/components/signal-card/signal-card.component";
import { CATEGORY_ICONS } from "@/signals/constants/category-icons.constants";
import {
  CATEGORY_FILTERS,
  SIGNAL_SORTS,
  SOURCE_FILTERS,
} from "@/signals/constants/signal-explorer.constants";
import { useSignalExplorer } from "@/signals/hooks/use-signal-explorer.hook";

/**
 * The option a visitor pressed in a group where one always stays on: pressing the active one again
 * empties the group's value, which finds nothing, so nothing changes.
 */
function pressedOption<Option extends string>(
  options: readonly Option[],
  pressed: readonly string[],
): Option | undefined {
  return options.find((option) => pressed.includes(option));
}

/**
 * "N signals, and where each one comes from": every signal as a card with search, source filter,
 * sort and category chips (with match counts), a live "Showing k of n" line, reset, and an empty
 * state. Readings appear as they finish.
 */
export function SignalExplorer() {
  const { t } = useTranslation();
  const { definitions, results } = useFingerprint();
  const explorer = useSignalExplorer(definitions, results);
  const { filters } = explorer;
  const titleId = `${SECTION_IDS.signals}-title`;
  const sourceId = useId();
  const sorts = SIGNAL_SORTS.map((sort) => ({ value: sort, label: t(`signals.sorts.${sort}`) }));

  return (
    <Section id={SECTION_IDS.signals} aria-labelledby={titleId}>
      <Container className="flex flex-col gap-12">
        <SectionHeader
          eyebrow={t("signals.eyebrow")}
          title={t("signals.title", { count: explorer.total })}
          titleId={titleId}
          align="start"
        >
          {t("signals.lead")}
        </SectionHeader>

        <div className="flex flex-col gap-6">
          <div className="grid items-end gap-4 md:grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_auto_auto]">
            <Field className="md:col-span-full lg:col-span-1">
              <FieldLabel>{t("signals.searchLabel")}</FieldLabel>
              <SearchField
                value={filters.query}
                onValueChange={explorer.setQuery}
                placeholder={t("signals.searchPlaceholder")}
                autoComplete="off"
                spellCheck={false}
              />
            </Field>
            <div className="flex flex-col gap-2">
              <span id={sourceId} className="text-label">
                {t("signals.sourceLabel")}
              </span>
              <ToggleGroup
                variant="outline"
                aria-labelledby={sourceId}
                value={[filters.source]}
                onValueChange={(pressed) => {
                  const source = pressedOption(SOURCE_FILTERS, pressed);
                  if (source) explorer.setSource(source);
                }}
              >
                {SOURCE_FILTERS.map((source) => (
                  <ToggleGroupItem key={source} value={source}>
                    {t(`signals.sources.${source}`)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
            <Field>
              <FieldLabel nativeLabel={false} render={<div />}>
                {t("signals.sortLabel")}
              </FieldLabel>
              <Select
                items={sorts}
                value={filters.sort}
                onValueChange={(sort) => {
                  if (sort) explorer.setSort(sort);
                }}
              >
                <SelectTrigger className="w-full md:w-52">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {sorts.map((sort) => (
                    <SelectItem key={sort.value} value={sort.value}>
                      {sort.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <ToggleGroup
            variant="outline"
            aria-label={t("signals.categoryLabel")}
            value={[filters.category]}
            onValueChange={(pressed) => {
              const category = pressedOption(CATEGORY_FILTERS, pressed);
              if (category) explorer.setCategory(category);
            }}
          >
            {CATEGORY_FILTERS.map((category) => {
              const Icon = category === "all" ? null : CATEGORY_ICONS[category];
              return (
                <ToggleGroupItem key={category} value={category}>
                  {Icon && <Icon />}
                  {t(`signals.categories.${category}`)}{" "}
                  <span className="font-mono text-caption">
                    {explorer.categoryCounts[category]}
                  </span>
                </ToggleGroupItem>
              );
            })}
          </ToggleGroup>

          <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
            <Text size="label" aria-live="polite">
              {t("signals.showing", { shown: explorer.cards.length, count: explorer.total })}
            </Text>
            {explorer.filtered && (
              <Button variant="ghost" onClick={explorer.reset}>
                {t("signals.reset")}
              </Button>
            )}
          </div>

          {explorer.cards.length === 0 ? (
            <EmptyState>
              <EmptyStateHeader>
                <EmptyStateTitle>{t("signals.empty", { query: filters.query })}</EmptyStateTitle>
                <EmptyStateDescription>{t("signals.emptyHint")}</EmptyStateDescription>
              </EmptyStateHeader>
              <EmptyStateContent>
                <Button variant="secondary" onClick={explorer.reset}>
                  {t("signals.reset")}
                </Button>
              </EmptyStateContent>
            </EmptyState>
          ) : (
            // Every card takes three rows (name, value, ratings) and shares them through a subgrid, so
            // they line up. Dense packing fills the gap an open, full-width card would leave.
            <div
              data-testid="signal-grid"
              className="grid grid-flow-row-dense grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
            >
              {explorer.cards.map((card) => (
                <SignalCard
                  key={card.id}
                  card={card}
                  onToggle={() => explorer.toggle(card.id)}
                  onToggleAllData={() => explorer.toggleAllData(card.id)}
                />
              ))}
            </div>
          )}
        </div>
      </Container>
    </Section>
  );
}
