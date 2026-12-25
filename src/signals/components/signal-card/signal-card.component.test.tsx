import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SignalCard } from "@/signals/components/signal-card/signal-card.component";
import type { SignalCardModel } from "@/signals/types/signal-explorer.types";
import { renderWithProviders } from "@/test/render.utils";

const CARD: SignalCardModel = {
  id: "voices",
  name: "Speech voices",
  category: "browser",
  categoryLabel: "Browser",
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
  technicalHow: "speechSynthesis.getVoices() lists the voices.",
  technicalValue: "One entry per voice.",
  references: [
    {
      title: "Web Speech API",
      publisher: "W3C Audio Community Group",
      url: "https://webaudio.github.io/web-speech-api/",
    },
  ],
  rawValue: { kind: "list", items: ["Anna", "Daniel"] },
  hash: "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
  partOfId: true,
  randomised: false,
  showAllData: false,
};

const OPEN: SignalCardModel = { ...CARD, open: true };

/** Renders an open card with the "All data received" panel open. */
function renderAllData(card: Partial<SignalCardModel> = {}) {
  return renderWithProviders(
    <SignalCard
      card={{ ...OPEN, showAllData: true, ...card }}
      onToggle={() => {}}
      onToggleAllData={() => {}}
    />,
  );
}

describe("SignalCard", () => {
  it("shows the icon of its category and names it after the signal", () => {
    renderWithProviders(<SignalCard card={CARD} onToggle={() => {}} onToggleAllData={() => {}} />);

    expect(screen.getByRole("img", { name: "Browser" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Speech voices\s*Browser\s*Script/ })).toBeVisible();
  });

  it("shows name, source, reading and ratings on a closed toggle", () => {
    renderWithProviders(<SignalCard card={CARD} onToggle={() => {}} onToggleAllData={() => {}} />);
    const toggle = screen.getByRole("button", { name: /Speech voices/ });

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveTextContent("Script");
    expect(toggle).toHaveTextContent("176 voices installed");
    // Inside a button only its words are read out, so the ratings are written into its name.
    expect(toggle).toHaveAccessibleName(/Identifies: 4 of 5.*Stable: 3 of 5/);
    expect(screen.queryByText("Tor Browser offers no voices.")).not.toBeInTheDocument();
  });

  it("is a heading, so screen reader users can jump between signals", () => {
    renderWithProviders(<SignalCard card={CARD} onToggle={() => {}} onToggleAllData={() => {}} />);

    expect(screen.getByRole("heading", { level: 3, name: /Speech voices/ })).toBeInTheDocument();
  });

  it("shows where it comes from, its reliability and how to block it when open", () => {
    renderWithProviders(
      <SignalCard card={{ ...CARD, open: true }} onToggle={() => {}} onToggleAllData={() => {}} />,
    );
    const toggle = screen.getByRole("button", { name: /Speech voices/ });

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById(toggle.getAttribute("aria-controls") ?? "")).toBeVisible();
    expect(screen.getByRole("heading", { level: 4, name: "Where it comes from" })).toBeVisible();
    expect(screen.getByText("Surprisingly identifying.")).toBeVisible();
    const block = screen.getByRole("heading", { level: 4, name: "How to block or avoid it" });
    const tips = within(block.parentElement as HTMLElement).getAllByRole("listitem");
    expect(tips.map((item) => item.textContent)).toEqual(CARD.block);
  });

  it("asks to open or close when the toggle is pressed", async () => {
    const onToggle = vi.fn();
    renderWithProviders(<SignalCard card={CARD} onToggle={onToggle} onToggleAllData={() => {}} />);

    await userEvent.click(screen.getByRole("button", { name: /Speech voices/ }));

    expect(onToggle).toHaveBeenCalledOnce();
  });

  it("shows a reading that browser values could abuse as plain text", () => {
    renderWithProviders(
      <SignalCard
        card={{ ...CARD, valueText: "<img src=x onerror=alert(1)>" }}
        onToggle={() => {}}
        onToggleAllData={() => {}}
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
        onToggleAllData={() => {}}
      />,
    );

    expect(screen.getByTestId("signal-value")).toHaveTextContent("blocked");
    expect(screen.getByTestId("signal-value")).toHaveAttribute("data-status", "blocked");
  });

  describe("technical details", () => {
    it("explains how the signal is read and what the value contains", () => {
      renderWithProviders(
        <SignalCard card={OPEN} onToggle={() => {}} onToggleAllData={() => {}} />,
      );
      const technical = screen.getByRole("region", { name: "Technical details" });

      expect(within(technical).getByText("How it is read")).toBeVisible();
      expect(within(technical).getByText(CARD.technicalHow)).toBeVisible();
      expect(within(technical).getByText("What the value contains")).toBeVisible();
      expect(within(technical).getByText(CARD.technicalValue)).toBeVisible();
    });

    it("links the official specification, opened in a new tab without opener or referrer", () => {
      renderWithProviders(
        <SignalCard card={OPEN} onToggle={() => {}} onToggleAllData={() => {}} />,
      );
      const link = screen.getByRole("link", { name: "Web Speech API" });

      expect(link).toHaveAttribute("href", "https://webaudio.github.io/web-speech-api/");
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
      expect(screen.getByText("(W3C Audio Community Group)")).toBeVisible();
    });

    it("is hidden while the card is closed", () => {
      renderWithProviders(
        <SignalCard card={CARD} onToggle={() => {}} onToggleAllData={() => {}} />,
      );

      expect(
        screen.queryByRole("link", { name: "Web Speech API", hidden: true }),
      ).not.toBeInTheDocument();
    });
  });

  describe("all data received", () => {
    it("offers a collapsed 'All data received' button and keeps the data out of the page", () => {
      renderWithProviders(
        <SignalCard card={OPEN} onToggle={() => {}} onToggleAllData={() => {}} />,
      );
      const button = screen.getByRole("button", { name: /All data received/ });

      expect(button).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByText("SHA-256 of the value")).not.toBeInTheDocument();
    });

    it("asks to open the panel when the button is pressed", async () => {
      const onToggleAllData = vi.fn();
      renderWithProviders(
        <SignalCard card={OPEN} onToggle={() => {}} onToggleAllData={onToggleAllData} />,
      );

      await userEvent.click(screen.getByRole("button", { name: /All data received/ }));

      expect(onToggleAllData).toHaveBeenCalledOnce();
    });

    it("lists every item of a list value with the item count", () => {
      renderAllData();
      const button = screen.getByRole("button", { name: /All data received/ });
      const panel = document.getElementById(button.getAttribute("aria-controls") ?? "");

      expect(button).toHaveAttribute("aria-expanded", "true");
      expect(panel).toBeVisible();
      expect(screen.getByText("2 items")).toBeVisible();
      const list = within(panel as HTMLElement)
        .getAllByRole("list")
        .at(-1) as HTMLElement;
      expect(
        within(list)
          .getAllByRole("listitem")
          .map((item) => item.textContent),
      ).toEqual(["Anna", "Daniel"]);
    });

    it("shows the value's SHA-256 and that it counts towards the ID", () => {
      renderAllData();

      expect(screen.getByText("SHA-256 of the value")).toBeVisible();
      expect(screen.getByText(CARD.hash ?? "")).toBeVisible();
      expect(screen.getByText("Counts towards your browser ID")).toBeVisible();
    });

    it("says when a randomised value is left out of the ID", () => {
      renderAllData({ partOfId: false, randomised: true });

      expect(screen.getByText("Not part of your browser ID")).toBeVisible();
      expect(
        screen.getByText("Your browser randomises this value, so it is left out of the ID."),
      ).toBeVisible();
    });

    it("shows an object value as key/value rows with the field count", () => {
      renderAllData({
        rawValue: {
          kind: "entries",
          entries: [
            { key: "cores", text: "12" },
            { key: "memory", text: "8" },
          ],
        },
      });

      expect(screen.getByText("2 fields")).toBeVisible();
      expect(screen.getByText("cores")).toBeVisible();
      expect(screen.getByText("12")).toBeVisible();
      expect(screen.getByText("memory")).toBeVisible();
    });

    it("shows a single value as text", () => {
      renderAllData({ rawValue: { kind: "text", text: "Europe/Berlin" } });

      expect(screen.getByText("Europe/Berlin")).toBeVisible();
    });

    it("says no data was received for a reading that is not ok", () => {
      renderAllData({ status: "blocked", rawValue: null, hash: null });

      expect(screen.getByText("No data was received for this signal.")).toBeVisible();
      expect(screen.queryByText("SHA-256 of the value")).not.toBeInTheDocument();
    });

    it("shows a long value in full, because the panel promises all data", () => {
      const long = "x".repeat(5000);
      renderAllData({ rawValue: { kind: "text", text: long } });

      expect(screen.getByText(long)).toBeVisible();
    });

    it("makes invisible characters in a value visible instead of letting them act", () => {
      const { container } = renderAllData({
        rawValue: { kind: "list", items: ["Arial\u202Etxt.exe"] },
      });

      expect(screen.getByText("U+202E")).toBeVisible();
      expect(container.textContent).not.toContain("\u202E");
    });

    it.each([
      "<script>window.__pwned = true</script>",
      '<img src=x onerror="window.__pwned = true">',
    ])("renders a hostile value as plain text, never as markup: %s", (payload) => {
      const { container } = renderAllData({
        rawValue: { kind: "entries", entries: [{ key: payload, text: payload }] },
      });

      expect(screen.getAllByText(payload)).toHaveLength(2);
      expect(container.querySelector("script")).toBeNull();
      expect(container.querySelector("img")).toBeNull();
      expect((window as { __pwned?: boolean }).__pwned).toBeUndefined();
    });

    it("is translated", () => {
      renderWithProviders(
        <SignalCard
          card={{ ...OPEN, showAllData: true }}
          onToggle={() => {}}
          onToggleAllData={() => {}}
        />,
        { language: "de" },
      );

      expect(screen.getByRole("button", { name: /Alle empfangenen Daten/ })).toBeInTheDocument();
      expect(screen.getByText("2 Einträge")).toBeVisible();
      expect(screen.getByRole("region", { name: "Technische Details" })).toBeInTheDocument();
    });
  });
});
