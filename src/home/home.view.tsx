import { useSettings } from "@/settings/hooks/use-settings.hook";
import "@/home/home.view.css";

/**
 * The start screen: says what the app is for and lets the visitor choose whether raw values are
 * shown. The choice is remembered on this device.
 */
export function HomeView() {
  const { settings, setSetting } = useSettings();

  return (
    <section className="fpm-home" aria-labelledby="fpm-home-title">
      <h1 id="fpm-home-title" className="fpm-home__title">
        fingerprint-me
      </h1>
      <p className="fpm-home__intro">
        See what a website can learn about your browser without cookies, logins or permission
        prompts.
      </p>
      <label className="fpm-home__setting">
        <input
          className="fpm-home__switch"
          type="checkbox"
          role="switch"
          checked={settings.showRawValues}
          aria-checked={settings.showRawValues}
          onChange={(event) => setSetting("showRawValues", event.target.checked)}
        />
        Show raw values
      </label>
    </section>
  );
}
