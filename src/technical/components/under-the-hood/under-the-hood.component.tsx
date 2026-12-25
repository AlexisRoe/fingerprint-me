import { Container } from "minerva-ui-lib/components/container";
import { Section } from "minerva-ui-lib/components/section";
import {
  ChartColumnIcon,
  GlobeIcon,
  KeyRoundIcon,
  LinkIcon,
  ListFilterIcon,
  PencilIcon,
  SearchIcon,
  UserIcon,
} from "minerva-ui-lib/icons";
import {
  FeatureCard,
  FeatureCardDescription,
  FeatureCardHeader,
  FeatureCardTitle,
} from "minerva-ui-lib/minerva/feature-card";
import { SectionHeader } from "minerva-ui-lib/minerva/section-header";
import type { ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { IconTile } from "@/shared/components/icon-tile/icon-tile.component";
import { SECTION_IDS } from "@/shared/constants/sections.constants";
import { LiveBits } from "@/technical/components/live-bits/live-bits.component";
import { LiveCanvas } from "@/technical/components/live-canvas/live-canvas.component";
import { LiveHashes } from "@/technical/components/live-hashes/live-hashes.component";
import { LiveServer } from "@/technical/components/live-server/live-server.component";
import { useUnderTheHood } from "@/technical/hooks/use-under-the-hood.hook";
import type { UnderTheHoodTopicId } from "@/technical/types/technical.types";

/** The decorative icon of each topic. */
const TOPIC_ICONS = {
  pipeline: SearchIcon,
  hashing: UserIcon,
  entropy: ChartColumnIcon,
  edge: GlobeIcon,
  reverseDns: LinkIcon,
  cssProbe: PencilIcon,
  checks: ListFilterIcon,
  security: KeyRoundIcon,
} as const satisfies Record<UnderTheHoodTopicId, typeof SearchIcon>;

/** The topics that show the visitor's own reading below their text. */
const LIVE_VIEWS: Partial<Record<UnderTheHoodTopicId, ComponentType>> = {
  pipeline: LiveCanvas,
  hashing: LiveHashes,
  entropy: LiveBits,
  edge: LiveServer,
};

/**
 * "Under the hood": how the page works technically (reading pipeline, hashing and ID, entropy, edge
 * worker, reverse DNS, CSS-only probe, consistency checks, security model), for developers and the
 * curious. The first four topics show the visitor's own reading as an example. The target of the
 * header's "Under the hood" link.
 */
export function UnderTheHood() {
  const { t } = useTranslation();
  const { items } = useUnderTheHood();
  const titleId = `${SECTION_IDS.technical}-title`;

  return (
    <Section id={SECTION_IDS.technical} aria-labelledby={titleId}>
      <Container className="flex flex-col gap-12">
        <SectionHeader
          eyebrow={t("technical.underTheHood.eyebrow")}
          title={t("technical.underTheHood.title")}
          titleId={titleId}
        >
          {t("technical.underTheHood.lead")}
        </SectionHeader>
        <div className="grid gap-6 md:grid-cols-2">
          {items.map((item) => {
            const Icon = TOPIC_ICONS[item.id];
            const Live = LIVE_VIEWS[item.id];
            return (
              <FeatureCard key={item.id} data-testid="technical-item" className="justify-between">
                <FeatureCardHeader>
                  <IconTile>
                    <Icon />
                  </IconTile>
                  <FeatureCardTitle render={(props) => <h3 {...props} />}>
                    {item.title}
                  </FeatureCardTitle>
                  <FeatureCardDescription>{item.text}</FeatureCardDescription>
                </FeatureCardHeader>
                {Live && <Live />}
              </FeatureCard>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}
