import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "@/app/app.component";
import { createSettingsStore } from "@/settings/store/settings.store";

/** Renders the app the way `main.tsx` does on a page load, with settings loaded from storage. */
function loadPage() {
  return render(<App settingsStore={createSettingsStore()} />);
}

describe("App", () => {
  it("explains what the app is for and hides raw values on a first visit", () => {
    loadPage();

    expect(screen.getByRole("heading", { level: 1, name: "fingerprint-me" })).toBeInTheDocument();
    expect(screen.getByText(/without cookies, logins or permission prompts/)).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Show raw values" })).not.toBeChecked();
  });

  it("keeps the show raw values choice after a reload", async () => {
    const user = userEvent.setup();
    const firstVisit = loadPage();

    await user.click(screen.getByRole("switch", { name: "Show raw values" }));
    expect(screen.getByRole("switch", { name: "Show raw values" })).toBeChecked();
    firstVisit.unmount();

    loadPage();
    expect(screen.getByRole("switch", { name: "Show raw values" })).toBeChecked();
  });
});
