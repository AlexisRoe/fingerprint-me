import { render } from "@testing-library/react";
import type { i18n } from "i18next";
import type { ReactElement, ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import type { Language } from "@/i18n/types/language.types";
import { createI18n } from "@/i18n/utils/create-i18n.utils";
import { createSettingsStore, type SettingsStore } from "@/settings/store/settings.store";
import { SettingsStoreContext } from "@/settings/store/settings-store.context";

/** Options of {@link renderWithProviders}. */
export interface RenderWithProvidersOptions {
  /** Interface language of the render; English by default. */
  language?: Language;
  /** Settings store to provide; a fresh one loaded from localStorage by default. */
  settingsStore?: SettingsStore;
}

/** Props of {@link TestProviders}. */
interface TestProvidersProps {
  /** Translations to provide. */
  i18n: i18n;
  /** Settings store to provide. */
  settingsStore: SettingsStore;
  /** The tree under test. */
  children: ReactNode;
}

/** The providers the app sets up around every screen (i18n, settings). */
function TestProviders({ i18n, settingsStore, children }: TestProvidersProps) {
  return (
    <I18nextProvider i18n={i18n}>
      <SettingsStoreContext value={settingsStore}>{children}</SettingsStoreContext>
    </I18nextProvider>
  );
}

/**
 * Renders a component inside the same providers the app sets up (i18n, settings), so components and
 * hooks can be tested on their own. Returns Testing Library's render result (its `rerender` keeps the
 * providers) plus the i18n instance and store used.
 */
export function renderWithProviders(ui: ReactElement, options: RenderWithProvidersOptions = {}) {
  const i18n = createI18n(options.language ?? "en");
  const settingsStore = options.settingsStore ?? createSettingsStore();
  const wrap = (node: ReactElement) => (
    <TestProviders i18n={i18n} settingsStore={settingsStore}>
      {node}
    </TestProviders>
  );
  const result = render(wrap(ui));

  return {
    ...result,
    rerender: (node: ReactElement) => result.rerender(wrap(node)),
    i18n,
    settingsStore,
  };
}
