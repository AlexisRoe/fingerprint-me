import { render } from "@testing-library/react";
import type { i18n } from "i18next";
import { MinervaProviders } from "minerva-ui-lib/app";
import type { ReactElement, ReactNode } from "react";
import { type BehaviourStore, createBehaviourStore } from "@/behaviour/store/behaviour.store";
import { BehaviourStoreContext } from "@/behaviour/store/behaviour-store.context";
import {
  createFingerprintStore,
  type FingerprintStore,
} from "@/fingerprint/store/fingerprint.store";
import { FingerprintStoreContext } from "@/fingerprint/store/fingerprint-store.context";
import type { Language } from "@/i18n/types/language.types";
import { createI18n } from "@/i18n/utils/create-i18n.utils";
import { createSettingsStore, type SettingsStore } from "@/settings/store/settings.store";
import { SettingsStoreContext } from "@/settings/store/settings-store.context";

/** Options of {@link renderWithProviders} and {@link createTestProviders}. */
export interface RenderWithProvidersOptions {
  /** Interface language of the render; English by default. */
  language?: Language;
  /** Settings store to provide; a fresh one loaded from localStorage by default. */
  settingsStore?: SettingsStore;
  /** Fingerprint store to provide; by default one without signals, so nothing is read. */
  fingerprintStore?: FingerprintStore;
  /** Behaviour demo store to provide; a fresh, empty one by default. */
  behaviourStore?: BehaviourStore;
}

/** Props of {@link TestProviders}. */
interface TestProvidersProps {
  /** Translations to provide. */
  i18n: i18n;
  /** Settings store to provide. */
  settingsStore: SettingsStore;
  /** Fingerprint store to provide. */
  fingerprintStore: FingerprintStore;
  /** Behaviour demo store to provide. */
  behaviourStore: BehaviourStore;
  /** The tree under test. */
  children: ReactNode;
}

/** The providers the app sets up around every screen (design library with i18n and toasts, settings, fingerprint, behaviour). */
function TestProviders({
  i18n,
  settingsStore,
  fingerprintStore,
  behaviourStore,
  children,
}: TestProvidersProps) {
  return (
    <MinervaProviders i18n={i18n}>
      <SettingsStoreContext value={settingsStore}>
        <FingerprintStoreContext value={fingerprintStore}>
          <BehaviourStoreContext value={behaviourStore}>{children}</BehaviourStoreContext>
        </FingerprintStoreContext>
      </SettingsStoreContext>
    </MinervaProviders>
  );
}

/**
 * Creates the app's providers for a test: a `wrapper` for `render` or `renderHook`, plus the i18n
 * instance and stores it provides.
 *
 * @example
 * const { wrapper, fingerprintStore } = createTestProviders({ fingerprintStore: store });
 * renderHook(() => useFingerprint(), { wrapper });
 */
export function createTestProviders(options: RenderWithProvidersOptions = {}) {
  const i18n = createI18n(options.language ?? "en");
  const settingsStore = options.settingsStore ?? createSettingsStore();
  const fingerprintStore = options.fingerprintStore ?? createFingerprintStore([]);
  const behaviourStore = options.behaviourStore ?? createBehaviourStore();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <TestProviders
      i18n={i18n}
      settingsStore={settingsStore}
      fingerprintStore={fingerprintStore}
      behaviourStore={behaviourStore}
    >
      {children}
    </TestProviders>
  );
  return { wrapper, i18n, settingsStore, fingerprintStore, behaviourStore };
}

/**
 * Renders a component inside the same providers the app sets up (i18n, settings, fingerprint,
 * behaviour), so
 * components and hooks can be tested on their own. Returns Testing Library's render result (its
 * `rerender` keeps the providers) plus the i18n instance and stores used.
 */
export function renderWithProviders(ui: ReactElement, options: RenderWithProvidersOptions = {}) {
  const providers = createTestProviders(options);
  const result = render(ui, { wrapper: providers.wrapper });
  return { ...result, ...providers };
}
