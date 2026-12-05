import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@/app/app.component";
import { installTrustedTypesPolicy } from "@/app/trusted-types";
import { createSettingsStore } from "@/settings/store/settings.store";

// Must exist before the first script URL reaches a DOM sink.
installTrustedTypesPolicy();

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App settingsStore={createSettingsStore()} />
    </StrictMode>,
  );
}
