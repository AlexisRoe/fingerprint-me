import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@/app/app.component";
import { installTrustedTypesPolicy } from "@/app/trusted-types";
import { createBehaviourStore } from "@/behaviour/store/behaviour.store";
import { createFingerprintStore } from "@/fingerprint/store/fingerprint.store";
import { resolveLanguage } from "@/i18n/services/language-detection.service";
import { createI18n } from "@/i18n/utils/create-i18n.utils";
import { createSettingsStore } from "@/settings/store/settings.store";
import { SIGNAL_DEFINITIONS } from "@/signals/constants/signal-registry.constants";

// Must exist before the first script URL reaches a DOM sink.
installTrustedTypesPolicy();

const settingsStore = createSettingsStore();
const language = resolveLanguage(settingsStore.getState().settings.language, navigator.languages);
document.documentElement.lang = language;
const i18n = createI18n(language);
const fingerprintStore = createFingerprintStore(SIGNAL_DEFINITIONS);
const behaviourStore = createBehaviourStore();

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App
        settingsStore={settingsStore}
        fingerprintStore={fingerprintStore}
        behaviourStore={behaviourStore}
        i18n={i18n}
      />
    </StrictMode>,
  );
}
