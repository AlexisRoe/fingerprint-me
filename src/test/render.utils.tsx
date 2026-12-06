import { render } from "@testing-library/react";
import type { i18n } from "i18next";
import type { ReactElement, ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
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
}

/** Props of {@link TestProviders}. */
interface TestProvidersProps {
  /** Translations to provide. */
  i18n: i18n;
  /** Settings store to provide. */
  settingsStore: SettingsStore;
  /** Fingerprint store to provide. */
  fingerprintStore: FingerprintStore;
  /** The tree under test. */
  children: ReactNode;
}

/** The providers the app sets up around every screen (i18n, settings, fingerprint). */
function TestProviders({ i18n, settingsStore, fingerprintStore, children }: TestProvidersProps) {
  return (
    <I18nextProvider i18n={i18n}>
      <SettingsStoreContext value={settingsStore}>
        <FingerprintStoreContext value={fingerprintStore}>{children}</FingerprintStoreContext>
      </SettingsStoreContext>
    </I18nextProvider>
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
  const wrapper = ({ children }: { children: ReactNode }) => (
    <TestProviders i18n={i18n} settingsStore={settingsStore} fingerprintStore={fingerprintStore}>
      {children}
    </TestProviders>
  );
  return { wrapper, i18n, settingsStore, fingerprintStore };
}

/**
 * Renders a component inside the same providers the app sets up (i18n, settings, fingerprint), so
 * components and hooks can be tested on their own. Returns Testing Library's render result (its
 * `rerender` keeps the providers) plus the i18n instance and stores used.
 */
export function renderWithProviders(ui: ReactElement, options: RenderWithProvidersOptions = {}) {
  const providers = createTestProviders(options);
  const result = render(ui, { wrapper: providers.wrapper });
  return { ...result, ...providers };
}
