import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Disclaimer } from "@/layout/components/disclaimer/disclaimer.component";
import { renderWithProviders } from "@/test/render.utils";

describe("Disclaimer", () => {
  it("shows only a closed 'Disclaimer' button at first", () => {
    renderWithProviders(<Disclaimer />);
    const trigger = screen.getByRole("button", { name: "Disclaimer" });

    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById(trigger.getAttribute("aria-controls") ?? "")).not.toBeVisible();
  });

  it("opens a titled popover with what is stored and which requests the page makes", async () => {
    renderWithProviders(<Disclaimer />);
    const trigger = screen.getByRole("button", { name: "Disclaimer" });

    await userEvent.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const popover = screen.getByRole("region", { name: "Disclaimer" });
    expect(popover).toBeVisible();
    expect(popover).toHaveTextContent(
      "Nothing about you is stored: no database, no logs, no cookies. Based on public research by Mozilla, Apple, Brave, CISPA and UC San Diego.",
    );
    expect(popover).toHaveTextContent(/stun\.cloudflare\.com.*Neither answer is stored\./);
    expect(popover).toHaveTextContent(
      /Cloudflare delivers them, this page reads which ones loaded in your browser, and nothing is recorded\./,
    );
  });

  it("closes when pressed again", async () => {
    renderWithProviders(<Disclaimer />);
    const trigger = screen.getByRole("button", { name: "Disclaimer" });

    await userEvent.click(trigger);
    await userEvent.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("closes with the × in its corner and returns focus to the button", async () => {
    renderWithProviders(<Disclaimer />);
    const trigger = screen.getByRole("button", { name: "Disclaimer" });

    await userEvent.click(trigger);
    const popover = screen.getByRole("region", { name: "Disclaimer" });
    await userEvent.click(within(popover).getByRole("button", { name: "Close disclaimer" }));

    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(popover).not.toBeVisible();
    expect(trigger).toHaveFocus();
  });

  it("closes on Escape and returns focus to the button", async () => {
    renderWithProviders(<Disclaimer />);
    const trigger = screen.getByRole("button", { name: "Disclaimer" });

    await userEvent.click(trigger);
    await userEvent.keyboard("{Escape}");

    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
  });

  it("closes on a click elsewhere on the page", async () => {
    renderWithProviders(
      <>
        <p>elsewhere</p>
        <Disclaimer />
      </>,
    );
    const trigger = screen.getByRole("button", { name: "Disclaimer" });

    await userEvent.click(trigger);
    await userEvent.click(screen.getByText("elsewhere"));

    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("is translated", async () => {
    renderWithProviders(<Disclaimer />, { language: "de" });

    await userEvent.click(screen.getByRole("button", { name: "Hinweis" }));

    expect(screen.getByRole("region", { name: "Hinweis" })).toHaveTextContent(
      "Nichts über dich wird gespeichert",
    );
  });
});
