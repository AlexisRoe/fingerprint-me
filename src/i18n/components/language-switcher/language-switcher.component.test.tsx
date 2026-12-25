import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LanguageSwitcher } from "@/i18n/components/language-switcher/language-switcher.component";
import { installMatchMedia } from "@/test/match-media.utils";
import { renderWithProviders } from "@/test/render.utils";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("LanguageSwitcher trigger", () => {
  it.each([
    ["a wide screen", false],
    ["a phone", true],
  ])("shows one globe button naming the current language on %s", (_label, isPhone) => {
    installMatchMedia(isPhone);
    renderWithProviders(<LanguageSwitcher />);

    const trigger = screen.getByRole("button", { name: "Language: English" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger.querySelector("svg.lucide-globe")).toBeInTheDocument();
    expect(trigger.querySelectorAll("svg")).toHaveLength(1);
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "ES" })).not.toBeInTheDocument();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("keeps the same globe icon whichever language is shown", () => {
    installMatchMedia(false);
    renderWithProviders(<LanguageSwitcher />, { language: "de" });

    const trigger = screen.getByRole("button", { name: "Sprache: Deutsch" });
    expect(trigger.querySelector("svg.lucide-globe")).toBeInTheDocument();
    expect(trigger.querySelectorAll("svg")).toHaveLength(1);
  });

  it("saves the picked language in localStorage", async () => {
    installMatchMedia(false);
    localStorage.clear();
    const user = userEvent.setup();
    renderWithProviders(<LanguageSwitcher />);

    await user.click(screen.getByRole("button", { name: "Language: English" }));
    await user.click(await screen.findByRole("menuitemradio", { name: "Deutsch" }));

    const saved = JSON.parse(localStorage.getItem("fpm-settings") ?? "null");
    expect(saved?.state?.settings?.language).toBe("de");
  });
});

describe("LanguageSwitcher menu", () => {
  it("lists the languages by name only, without flags", async () => {
    installMatchMedia(false);
    const user = userEvent.setup();
    renderWithProviders(<LanguageSwitcher />);

    await user.click(screen.getByRole("button", { name: "Language: English" }));

    for (const name of ["Deutsch", "Español"]) {
      const item = await screen.findByRole("menuitemradio", { name });
      expect(item.querySelector("svg, img")).not.toBeInTheDocument();
    }
  });

  it("opens a menu with every language, the current one checked, and moves focus into it", async () => {
    installMatchMedia(true);
    const user = userEvent.setup();
    renderWithProviders(<LanguageSwitcher />, { language: "de" });

    await user.click(screen.getByRole("button", { name: "Sprache: Deutsch" }));

    expect(await screen.findByRole("menu", { name: "Sprache wählen" })).toBeInTheDocument();
    const items = screen.getAllByRole("menuitemradio");
    expect(items.map((item) => item.textContent)).toEqual(["English", "Deutsch", "Español"]);
    expect(screen.getByRole("menuitemradio", { name: "Deutsch" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await waitFor(() => expect(screen.getByRole("menu")).toHaveFocus());
  });

  it("switches the language, closes the menu and returns focus to the button", async () => {
    installMatchMedia(true);
    const user = userEvent.setup();
    const { i18n, settingsStore } = renderWithProviders(<LanguageSwitcher />);

    await user.click(screen.getByRole("button", { name: "Language: English" }));
    await user.click(await screen.findByRole("menuitemradio", { name: "Español" }));

    expect(i18n.language).toBe("es");
    expect(settingsStore.getState().settings.language).toBe("es");
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Idioma: Español" })).toHaveFocus(),
    );
  });

  it("is operable with the keyboard alone", async () => {
    installMatchMedia(true);
    const user = userEvent.setup();
    const { i18n } = renderWithProviders(<LanguageSwitcher />);

    await user.tab();
    await user.keyboard("{Enter}");
    await waitFor(() =>
      expect(screen.getByRole("menuitemradio", { name: "English" })).toHaveFocus(),
    );

    await user.keyboard("{ArrowDown}");
    await waitFor(() =>
      expect(screen.getByRole("menuitemradio", { name: "Deutsch" })).toHaveFocus(),
    );
    await user.keyboard("{End}");
    await waitFor(() =>
      expect(screen.getByRole("menuitemradio", { name: "Español" })).toHaveFocus(),
    );
    await user.keyboard("{ArrowDown}");
    await waitFor(() =>
      expect(screen.getByRole("menuitemradio", { name: "English" })).toHaveFocus(),
    );
    await user.keyboard("{ArrowUp}");
    await waitFor(() =>
      expect(screen.getByRole("menuitemradio", { name: "Español" })).toHaveFocus(),
    );
    await user.keyboard("{Home}");
    await waitFor(() =>
      expect(screen.getByRole("menuitemradio", { name: "English" })).toHaveFocus(),
    );

    await user.keyboard("{ArrowDown}{Enter}");
    expect(i18n.language).toBe("de");
  });

  it("closes on Escape without changing the language", async () => {
    installMatchMedia(true);
    const user = userEvent.setup();
    const { i18n } = renderWithProviders(<LanguageSwitcher />);

    await user.click(screen.getByRole("button", { name: "Language: English" }));
    await screen.findByRole("menu");
    await user.keyboard("{ArrowDown}{Escape}");

    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Language: English" })).toHaveFocus(),
    );
    expect(i18n.language).toBe("en");
  });

  it("closes when the visitor taps outside or presses the button again", async () => {
    installMatchMedia(true);
    const user = userEvent.setup();
    renderWithProviders(
      <>
        <LanguageSwitcher />
        <p>Outside</p>
      </>,
    );
    const trigger = screen.getByRole("button", { name: "Language: English" });

    await user.click(trigger);
    await screen.findByRole("menu");
    await user.click(screen.getByText("Outside"));
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());

    await user.click(trigger);
    await screen.findByRole("menu");
    await user.click(trigger);
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("closes when focus leaves with Tab", async () => {
    installMatchMedia(true);
    const user = userEvent.setup();
    renderWithProviders(<LanguageSwitcher />);

    await user.click(screen.getByRole("button", { name: "Language: English" }));
    await screen.findByRole("menu");
    await user.tab();

    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
  });
});
