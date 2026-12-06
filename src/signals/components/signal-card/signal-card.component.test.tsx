import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SignalCard } from "@/signals/components/signal-card/signal-card.component";
import type { SignalCardModel } from "@/signals/types/signal-explorer.types";
import { renderWithProviders } from "@/test/render.utils";

const CARD: SignalCardModel = {
  id: "voices",
  name: "Speech voices",
  source: "script",
  sourceLabel: "Script",
  identifies: 4,
  stability: 3,
  status: "ok",
  valueText: "176 voices installed",
  where: "The list of text-to-speech voices.",
  reliability: "Surprisingly identifying.",
  block: ["Brave returns a limited list.", "Tor Browser offers no voices."],
  open: false,
};

describe("SignalCard", () => {
  it("shows name, source, reading and ratings on a closed toggle", () => {
    renderWithProviders(<SignalCard card={CARD} onToggle={() => {}} />);
    const toggle = screen.getByRole("button", { name: /Speech voices/ });

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveTextContent("Script");
    expect(toggle).toHaveTextContent("176 voices installed");
    expect(screen.getByRole("img", { name: "Identifies: 4 of 5" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Stable: 3 of 5" })).toBeInTheDocument();
    expect(screen.queryByText("Tor Browser offers no voices.")).not.toBeVisible();
  });

  it("is a heading, so screen reader users can jump between signals", () => {
    renderWithProviders(<SignalCard card={CARD} onToggle={() => {}} />);

    expect(screen.getByRole("heading", { level: 3, name: /Speech voices/ })).toBeInTheDocument();
  });

  it("shows where it comes from, its reliability and how to block it when open", () => {
    renderWithProviders(<SignalCard card={{ ...CARD, open: true }} onToggle={() => {}} />);
    const toggle = screen.getByRole("button", { name: /Speech voices/ });

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById(toggle.getAttribute("aria-controls") ?? "")).toBeVisible();
    expect(screen.getByRole("heading", { level: 4, name: "Where it comes from" })).toBeVisible();
    expect(screen.getByText("Surprisingly identifying.")).toBeVisible();
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(CARD.block);
  });

  it("asks to open or close when the toggle is pressed", async () => {
    const onToggle = vi.fn();
    renderWithProviders(<SignalCard card={CARD} onToggle={onToggle} />);

    await userEvent.click(screen.getByRole("button", { name: /Speech voices/ }));

    expect(onToggle).toHaveBeenCalledOnce();
  });

  it("shows a reading that browser values could abuse as plain text", () => {
    renderWithProviders(
      <SignalCard
        card={{ ...CARD, valueText: "<img src=x onerror=alert(1)>" }}
        onToggle={() => {}}
      />,
    );

    expect(screen.getByText("<img src=x onerror=alert(1)>")).toBeInTheDocument();
    expect(document.querySelector("img")).toBeNull();
  });

  it("marks a missing reading", () => {
    renderWithProviders(
      <SignalCard
        card={{ ...CARD, status: "blocked", valueText: "blocked" }}
        onToggle={() => {}}
      />,
    );

    expect(screen.getByText("blocked")).toHaveClass("fpm-signal-card__value--missing");
  });
});
