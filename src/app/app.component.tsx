import { HomeView } from "@/home/home.view";
import type { SettingsStore } from "@/settings/store/settings.store";
import { SettingsStoreContext } from "@/settings/store/settings-store.context";
import "@/app/tokens.css";
import "@/app/app.component.css";

/** Props accepted by {@link App}. */
export interface AppProps {
  /** The visitor's settings, already loaded from storage. */
  settingsStore: SettingsStore;
}

/**
 * The app: provides the stores to every screen and shows the home screen.
 *
 * @example
 * createRoot(element).render(<App settingsStore={createSettingsStore()} />);
 */
export function App({ settingsStore }: AppProps) {
  return (
    <SettingsStoreContext value={settingsStore}>
      <main className="fpm-app">
        <HomeView />
      </main>
    </SettingsStoreContext>
  );
}
