import { screen } from "@testing-library/react";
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
  ])("shows one white flag button naming the current language on %s", (_label, isPhone) => {
    installMatchMedia(isPhone);
    renderWithProviders(<LanguageSwitcher />);

    const trigger = screen.getByRole("button", { name: "Language: English" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger.querySelector(".fpm-language-icon")).toBeInTheDocument();
    expect(trigger.querySelector(".fpm-flag-icon")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "ES" })).not.toBeInTheDocument();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("keeps the same flag icon whichever language is shown", () => {
    installMatchMedia(false);
    renderWithProviders(<LanguageSwitcher />, { language: "de" });

    const trigger = screen.getByRole("button", { name: "Sprache: Deutsch" });
    expect(trigger.querySelector(".fpm-language-icon")).toBeInTheDocument();
    expect(trigger.querySelector(".fpm-flag-icon")).not.toBeInTheDocument();
  });

  it("saves the picked language in localStorage", async () => {
    installMatchMedia(false);
    localStorage.clear();
    const user = userEvent.setup();
    renderWithProviders(<LanguageSwitcher />);

    await user.click(screen.getByRole("button", { name: "Language: English" }));
    await user.click(screen.getByRole("menuitemradio", { name: "Deutsch" }));

    const saved = JSON.parse(localStorage.getItem("fpm-settings") ?? "null");
    expect(saved?.state?.settings?.language).toBe("de");
  });
});

describe("LanguageSwitcher menu", () => {
  it("opens a menu with every language, the current one checked and focused", async () => {
    installMatchMedia(true);
    const user = userEvent.setup();
    renderWithProviders(<LanguageSwitcher />, { language: "de" });

    await user.click(screen.getByRole("button", { name: "Sprache: Deutsch" }));

    expect(screen.getByRole("menu", { name: "Sprache wählen" })).toBeInTheDocument();
    const items = screen.getAllByRole("menuitemradio");
    expect(items.map((item) => item.textContent)).toEqual(["English", "Deutsch", "Español"]);
    expect(screen.getByRole("menuitemradio", { name: "Deutsch" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByRole("menuitemradio", { name: "Deutsch" })).toHaveFocus();
  });

  it("switches the language, closes the menu and returns focus to the flag button", async () => {
    installMatchMedia(true);
    const user = userEvent.setup();
    const { i18n, settingsStore } = renderWithProviders(<LanguageSwitcher />);

    await user.click(screen.getByRole("button", { name: "Language: English" }));
    await user.click(screen.getByRole("menuitemradio", { name: "Español" }));

    expect(i18n.language).toBe("es");
    expect(settingsStore.getState().settings.language).toBe("es");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Idioma: Español" })).toHaveFocus();
  });

  it("is operable with the keyboard alone", async () => {
    installMatchMedia(true);
    const user = userEvent.setup();
    const { i18n } = renderWithProviders(<LanguageSwitcher />);

    await user.tab();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("menuitemradio", { name: "English" })).toHaveFocus();

    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitemradio", { name: "Deutsch" })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("menuitemradio", { name: "Español" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitemradio", { name: "English" })).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("menuitemradio", { name: "Español" })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("menuitemradio", { name: "English" })).toHaveFocus();

    await user.keyboard("{ArrowDown}{Enter}");
    expect(i18n.language).toBe("de");
  });

  it("closes on Escape without changing the language", async () => {
    installMatchMedia(true);
    const user = userEvent.setup();
    const { i18n } = renderWithProviders(<LanguageSwitcher />);

    await user.click(screen.getByRole("button", { name: "Language: English" }));
    await user.keyboard("{ArrowDown}{Escape}");

    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Language: English" })).toHaveFocus();
    expect(i18n.language).toBe("en");
  });

  it("closes when the visitor taps outside or presses the flag again", async () => {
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
    await user.click(screen.getByText("Outside"));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    await user.click(trigger);
    await user.click(trigger);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("closes when focus leaves with Tab", async () => {
    installMatchMedia(true);
    const user = userEvent.setup();
    renderWithProviders(<LanguageSwitcher />);

    await user.click(screen.getByRole("button", { name: "Language: English" }));
    await user.tab();

    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
});
