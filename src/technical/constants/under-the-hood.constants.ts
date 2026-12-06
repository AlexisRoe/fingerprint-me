import type { UnderTheHoodTopic } from "@/technical/types/technical.types";

/**
 * The topics of "Under the hood" in reading order, from reading a signal to the security model, each
 * with the files that implement it. Only public source files are listed; the app has no secrets.
 */
export const UNDER_THE_HOOD_TOPICS: readonly UnderTheHoodTopic[] = [
  {
    id: "pipeline",
    sourcePaths: [
      "src/signals/services/collect-signals.service.ts",
      "src/signals/constants/signal-registry.constants.ts",
    ],
  },
  {
    id: "hashing",
    sourcePaths: [
      "src/signals/utils/hash.utils.ts",
      "src/fingerprint/services/fingerprint-id.service.ts",
    ],
  },
  { id: "entropy", sourcePaths: ["src/fingerprint/services/fingerprint-summary.service.ts"] },
  {
    id: "edge",
    sourcePaths: [
      "edge/app/router.ts",
      "edge/info/services/request-info.service.ts",
      "edge/app/services/fetch-metadata.service.ts",
    ],
  },
  {
    id: "reverseDns",
    sourcePaths: [
      "edge/reverse-dns/services/ptr-name.service.ts",
      "edge/reverse-dns/clients/doh.client.ts",
    ],
  },
  {
    id: "cssProbe",
    sourcePaths: [
      "edge/css-probe/services/probe-stylesheet.service.ts",
      "edge/css-probe/durable-objects/css-probe-session.durable-object.ts",
      "docs/decisions/0007-css-probes-in-memory-durable-object.md",
    ],
  },
  {
    id: "checks",
    sourcePaths: [
      "src/checks/services/run-checks.service.ts",
      "src/checks/constants/check-registry.constants.ts",
    ],
  },
  {
    id: "security",
    sourcePaths: [
      "src/app/config/deployment.config.ts",
      "src/app/trusted-types.ts",
      "public/_headers",
    ],
  },
];
