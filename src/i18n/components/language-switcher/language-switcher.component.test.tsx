import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LanguageSwitcher } from "@/i18n/components/language-switcher/language-switcher.component";
import { installMatchMedia } from "@/test/match-media.utils";
import { renderWithProviders } from "@/test/render.utils";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("LanguageSwitcher on wide screens", () => {
  it("offers EN, DE and ES as toggle buttons with the shown language pressed", () => {
    installMatchMedia(false);
    renderWithProviders(<LanguageSwitcher />, { language: "de" });

    const group = screen.getByRole("group", { name: "Sprache" });
    expect(group).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "DE" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "EN" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "ES" })).toHaveAttribute("aria-pressed", "false");
  });

  it("switches the language and remembers it", async () => {
    installMatchMedia(false);
    const user = userEvent.setup();
    const { i18n, settingsStore } = renderWithProviders(<LanguageSwitcher />);

    await user.click(screen.getByRole("button", { name: "ES" }));

    expect(i18n.language).toBe("es");
    expect(settingsStore.getState().settings.language).toBe("es");
    expect(screen.getByRole("group", { name: "Idioma" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ES" })).toHaveAttribute("aria-pressed", "true");
  });
});

describe("LanguageSwitcher on phones", () => {
  it("collapses into a flag button naming the current language", () => {
    installMatchMedia(true);
    renderWithProviders(<LanguageSwitcher />);

    const trigger = screen.getByRole("button", { name: "Language: English" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "DE" })).not.toBeInTheDocument();
  });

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

  it("switches the language, closes the menu and returns focus to the flag", async () => {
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

  it("switches layout when the window crosses the phone breakpoint", () => {
    const media = installMatchMedia(false);
    const { rerender } = renderWithProviders(<LanguageSwitcher />);
    expect(screen.getByRole("button", { name: "EN" })).toBeInTheDocument();

    act(() => media.setMatches(true));
    rerender(<LanguageSwitcher />);

    expect(screen.getByRole("button", { name: "Language: English" })).toBeInTheDocument();
  });
});
