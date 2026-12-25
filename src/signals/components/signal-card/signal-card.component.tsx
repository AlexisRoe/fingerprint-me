import { Badge } from "minerva-ui-lib/components/badge";
import { Button } from "minerva-ui-lib/components/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "minerva-ui-lib/components/collapsible";
import {
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
} from "minerva-ui-lib/components/description-list";
import { Link } from "minerva-ui-lib/components/link";
import { Meter } from "minerva-ui-lib/components/meter";
import { ScrollArea } from "minerva-ui-lib/components/scroll-area";
import { Text } from "minerva-ui-lib/components/text";
import { ChevronDownIcon } from "minerva-ui-lib/icons";
import { UntrustedText } from "minerva-ui-lib/security";
import type { ComponentProps, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { cx } from "@/shared/utils/cx.utils";
import { CATEGORY_ICONS } from "@/signals/constants/category-icons.constants";
import { STRENGTH_SCALE } from "@/signals/constants/strength.constants";
import type { RawValueView } from "@/signals/types/raw-value.types";
import type { SignalSource, Strength } from "@/signals/types/signal.types";
import type { SignalCardModel } from "@/signals/types/signal-explorer.types";

/** The badge of each source. They only help to tell sources apart; the words name them. */
const SOURCE_BADGES = {
  script: "secondary",
  css: "outline",
  server: "default",
} as const satisfies Record<SignalSource, ComponentProps<typeof Badge>["variant"]>;

/** Props of {@link SignalCard}. */
export interface SignalCardProps {
  /** What the card shows. */
  card: SignalCardModel;
  /** Called when the visitor opens or closes the card. */
  onToggle: () => void;
  /** Called when the visitor opens or closes the "All data received" panel. */
  onToggleAllData: () => void;
}

/** Props of {@link RawData}. */
interface RawDataProps {
  /** The prepared raw value. */
  value: RawValueView;
}

/** Props of {@link RawText}. */
interface RawTextProps {
  /** Text the browser or the visitor's system chose, e.g. a font name. */
  text: string;
}

/**
 * A raw text in full, with invisible characters made visible. The library shortens long texts and reads
 * an infinite limit as 0, so the limit is the largest safe integer.
 */
function RawText({ text }: RawTextProps) {
  return <UntrustedText text={text} maxLength={Number.MAX_SAFE_INTEGER} />;
}

/** Props of {@link Rating}. */
interface RatingProps {
  /** What is rated, e.g. "Identifies". */
  name: string;
  /** The rating. */
  value: Strength;
  /** Name and value in words, for screen readers. */
  label: string;
}

/** A rating as steps. It sits inside a button, where only its words are read out. */
function Rating({ name, value, label }: RatingProps) {
  return (
    <span className="flex min-w-0 flex-col gap-1.5">
      <span aria-hidden="true" className="text-caption">
        {name}
      </span>
      <Meter
        value={value}
        max={STRENGTH_SCALE}
        segments={STRENGTH_SCALE}
        render={<span />}
        aria-hidden="true"
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** Props of {@link Detail}. */
interface DetailProps {
  /** Heading of the block. */
  title: string;
  /** What it explains. */
  children: ReactNode;
}

/** One titled block of the open card. */
function Detail({ title, children }: DetailProps) {
  return (
    <section className="flex flex-col gap-2">
      <h4 className="font-medium">{title}</h4>
      {children}
    </section>
  );
}

/**
 * The complete raw value as a numbered list, key/value rows or one text, each with its size. Every
 * text is untrusted (font or voice names) and shown as text, so it cannot inject markup.
 */
function RawData({ value }: RawDataProps) {
  const { t } = useTranslation();

  if (value.kind === "list") {
    return (
      <>
        <Text size="label">{t("signals.itemCount", { count: value.items.length })}</Text>
        <ol className="list-decimal ps-10 text-label">
          {value.items.map((item, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static list, position is the identity
            <li key={index}>
              <RawText text={item} />
            </li>
          ))}
        </ol>
      </>
    );
  }
  if (value.kind === "entries") {
    return (
      <>
        <Text size="label">{t("signals.fieldCount", { count: value.entries.length })}</Text>
        <DescriptionList>
          {value.entries.map((entry) => (
            <DescriptionItem key={entry.key}>
              <DescriptionTerm>
                <RawText text={entry.key} />
              </DescriptionTerm>
              <DescriptionDetails>
                <RawText text={entry.text} />
              </DescriptionDetails>
            </DescriptionItem>
          ))}
        </DescriptionList>
      </>
    );
  }
  return (
    <p className="text-label">
      <RawText text={value.text} />
    </p>
  );
}

/**
 * One signal: category icon, name, source badge, the reading and its two ratings on a button that opens the details
 * (where it comes from, how reliable it is, how to block it) and the technical details (how it is read,
 * what the value contains, links to the specifications). A second button reveals all data received:
 * the complete raw value, its SHA-256 and whether it counts towards the ID. An open card spans the
 * full row. Specification links open in a new tab without referrer or opener.
 */
export function SignalCard({ card, onToggle, onToggleAllData }: SignalCardProps) {
  const { t } = useTranslation();
  const CategoryIcon = CATEGORY_ICONS[card.category];
  const technicalTitleId = `signal-${card.id}-technical`;

  return (
    <Collapsible
      variant="plain"
      open={card.open}
      onOpenChange={onToggle}
      render={<article />}
      data-testid="signal-card"
      className={cx(
        "grid grid-rows-subgrid gap-y-0 rounded-xl bg-card text-card-foreground shadow-card",
        ["row-span-3", !card.open],
        ["col-span-full row-span-4", card.open],
      )}
    >
      <h3 className="row-span-3 grid grid-rows-subgrid gap-y-0">
        <CollapsibleTrigger className="group row-span-3 grid cursor-pointer grid-cols-1 grid-rows-subgrid gap-y-3 rounded-xl p-6 text-start">
          <span className="flex items-start justify-between gap-3">
            <span
              data-testid="signal-name"
              className={cx("min-w-0 grow text-lead font-medium hyphens-auto", [
                "min-h-[2lh]",
                !card.open,
              ])}
            >
              {card.name}
            </span>
            {/* Shown before the name, but read after it: the name comes first in the button's name. */}
            <span className="order-first flex h-lh shrink-0 items-center text-lead">
              <CategoryIcon label={card.categoryLabel} />
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <Badge variant={SOURCE_BADGES[card.source]}>{card.sourceLabel}</Badge>
              <ChevronDownIcon className="transition-[rotate] duration-200 group-data-panel-open:rotate-180" />
            </span>
          </span>
          <span
            data-testid="signal-value"
            data-status={card.status}
            className={cx(
              "wrap-anywhere",
              ["line-clamp-2 min-h-[2lh]", !card.open],
              ["text-muted-foreground italic", card.status !== "ok"],
            )}
          >
            {card.valueText}
          </span>
          <span data-testid="signal-ratings" className="grid grid-cols-2 gap-6 self-end">
            <Rating
              name={t("signals.identifies")}
              value={card.identifies}
              label={t("signals.strength", {
                label: t("signals.identifies"),
                value: card.identifies,
              })}
            />
            <Rating
              name={t("signals.stable")}
              value={card.stability}
              label={t("signals.strength", { label: t("signals.stable"), value: card.stability })}
            />
          </span>
        </CollapsibleTrigger>
      </h3>
      {/* Removed at once on closing: a panel still folding up would lie over the closed card. */}
      {card.open && (
        <CollapsibleContent className="mx-6 flex flex-col gap-6 border-t border-border py-6">
          <div className="grid gap-6 lg:grid-cols-3 lg:gap-8">
            <Detail title={t("signals.where")}>
              <Text>{card.where}</Text>
            </Detail>
            <Detail title={t("signals.reliability")}>
              <Text>{card.reliability}</Text>
            </Detail>
            <Detail title={t("signals.block")}>
              <ul className="list-disc ps-5">
                {card.block.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </Detail>
          </div>
          <section
            aria-labelledby={technicalTitleId}
            className="flex flex-col gap-4 border-t border-border pt-6"
          >
            <h4 id={technicalTitleId} className="font-medium">
              {t("signals.technical")}
            </h4>
            <DescriptionList>
              <DescriptionItem>
                <DescriptionTerm>{t("signals.technicalHow")}</DescriptionTerm>
                <DescriptionDetails>{card.technicalHow}</DescriptionDetails>
              </DescriptionItem>
              <DescriptionItem>
                <DescriptionTerm>{t("signals.technicalValue")}</DescriptionTerm>
                <DescriptionDetails>{card.technicalValue}</DescriptionDetails>
              </DescriptionItem>
              <DescriptionItem>
                <DescriptionTerm>{t("signals.specs")}</DescriptionTerm>
                <DescriptionDetails>
                  <ul className="flex list-none flex-col gap-1">
                    {card.references.map((reference) => (
                      <li key={reference.url}>
                        <Link href={reference.url} target="_blank">
                          {reference.title}
                        </Link>{" "}
                        <span className="text-muted-foreground">({reference.publisher})</span>
                      </li>
                    ))}
                  </ul>
                </DescriptionDetails>
              </DescriptionItem>
            </DescriptionList>
            <Collapsible variant="plain" open={card.showAllData} onOpenChange={onToggleAllData}>
              <CollapsibleTrigger render={<Button variant="secondary" />} className="group">
                {t("signals.allData")}
                <ChevronDownIcon className="transition-[rotate] duration-200 group-data-panel-open:rotate-180" />
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-4">
                <ScrollArea
                  aria-label={t("signals.allData")}
                  className="flex max-h-96 flex-col rounded-lg border border-border"
                >
                  <div className="flex flex-col gap-3 p-4">
                    {card.rawValue === null ? (
                      <Text size="label">{t("signals.noData")}</Text>
                    ) : (
                      <>
                        <DescriptionList>
                          <DescriptionItem>
                            <DescriptionTerm>{t("signals.hash")}</DescriptionTerm>
                            <DescriptionDetails>{card.hash ?? "—"}</DescriptionDetails>
                          </DescriptionItem>
                        </DescriptionList>
                        <Text size="label">
                          {card.partOfId ? t("signals.partOfId") : t("signals.notPartOfId")}
                        </Text>
                        {card.randomised && <Text size="label">{t("signals.randomised")}</Text>}
                        <RawData value={card.rawValue} />
                      </>
                    )}
                  </div>
                </ScrollArea>
              </CollapsibleContent>
            </Collapsible>
          </section>
        </CollapsibleContent>
      )}
    </Collapsible>
  );
}
