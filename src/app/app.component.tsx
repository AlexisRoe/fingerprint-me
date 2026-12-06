import type { i18n } from "i18next";
import { I18nextProvider } from "react-i18next";
import type { BehaviourStore } from "@/behaviour/store/behaviour.store";
import { BehaviourStoreContext } from "@/behaviour/store/behaviour-store.context";
import { LoadingOverlay } from "@/fingerprint/components/loading-overlay/loading-overlay.component";
import type { FingerprintStore } from "@/fingerprint/store/fingerprint.store";
import { FingerprintStoreContext } from "@/fingerprint/store/fingerprint-store.context";
import { HomeView } from "@/home/home.view";
import { SiteFooter } from "@/layout/components/site-footer/site-footer.component";
import { SiteHeader } from "@/layout/components/site-header/site-header.component";
import type { SettingsStore } from "@/settings/store/settings.store";
import { SettingsStoreContext } from "@/settings/store/settings-store.context";
import { MAIN_CONTENT_ID } from "@/shared/constants/sections.constants";
import "@fontsource-variable/overpass/wght.css";
import "@fontsource/overpass-mono/400.css";
import "@fontsource/overpass-mono/600.css";
import "@/app/tokens.css";
import "@/app/app.component.css";

/** Props accepted by {@link App}. */
export interface AppProps {
  /** The visitor's settings, already loaded from storage. */
  settingsStore: SettingsStore;
  /** The page's reading of the browser, in memory only (see `createFingerprintStore`). */
  fingerprintStore: FingerprintStore;
  /** The opt-in behaviour demo's input, in memory only (see `createBehaviourStore`). */
  behaviourStore: BehaviourStore;
  /** The translations, already set to the visitor's language (see `createI18n`). */
  i18n: i18n;
}

/**
 * The app: provides translations and the stores to every screen and lays out header, page and footer,
 * covered by the loading overlay until the first reading of the browser is shown.
 *
 * @example
 * const settingsStore = createSettingsStore();
 * const i18n = createI18n(resolveLanguage(settingsStore.getState().settings.language, navigator.languages));
 * const fingerprintStore = createFingerprintStore(SIGNAL_DEFINITIONS);
 * const behaviourStore = createBehaviourStore();
 * createRoot(element).render(
 *   <App
 *     settingsStore={settingsStore}
 *     fingerprintStore={fingerprintStore}
 *     behaviourStore={behaviourStore}
 *     i18n={i18n}
 *   />,
 * );
 */
export function App({ settingsStore, fingerprintStore, behaviourStore, i18n }: AppProps) {
  return (
    <I18nextProvider i18n={i18n}>
      <SettingsStoreContext value={settingsStore}>
        <FingerprintStoreContext value={fingerprintStore}>
          <BehaviourStoreContext value={behaviourStore}>
            <LoadingOverlay>
              <div className="fpm-app">
                <SiteHeader />
                <main id={MAIN_CONTENT_ID} className="fpm-app__main" tabIndex={-1}>
                  <HomeView />
                </main>
                <SiteFooter />
              </div>
            </LoadingOverlay>
          </BehaviourStoreContext>
        </FingerprintStoreContext>
      </SettingsStoreContext>
    </I18nextProvider>
  );
}
