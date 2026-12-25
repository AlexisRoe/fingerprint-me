import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProtectLadder } from "@/home/components/protect-ladder/protect-ladder.component";
import { renderWithProviders } from "@/test/render.utils";

describe("ProtectLadder", () => {
  it("ranks the defences from the strongest to the lightest", () => {
    renderWithProviders(<ProtectLadder />);

    const rungs = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(
      rungs.map((rung) => within(rung).getByRole("heading", { level: 3 }).textContent),
    ).toEqual([
      "Tor Browser",
      "Mullvad Browser with a VPN",
      "Brave",
      "Safari, or Firefox set to Strict",
      "A content blocker",
      "Everyday habits",
    ]);
  });

  it("shows each defence's strength as a meter that decreases down the ladder", () => {
    renderWithProviders(<ProtectLadder />);

    const meters = screen.getAllByRole("meter");
    const values = meters.map((meter) => Number(meter.getAttribute("aria-valuenow")));
    expect(values).toEqual([98, 86, 70, 55, 35, 15]);
    expect(screen.getByRole("meter", { name: "Protection: 98 %" })).toBeInTheDocument();
  });

  it("names the cost of each defence", () => {
    renderWithProviders(<ProtectLadder />);

    expect(screen.getByText("Slow; many sites ask for puzzles or block you.")).toBeInTheDocument();
  });

  it("is the target of the 'Protect yourself' navigation link", () => {
    renderWithProviders(<ProtectLadder />);

    expect(
      screen.getByRole("region", { name: "Ways to avoid it, from extreme to light" }),
    ).toHaveAttribute("id", "protect");
  });

  it("is translated", () => {
    renderWithProviders(<ProtectLadder />, { language: "de" });

    expect(screen.getByRole("heading", { name: "Alltagsgewohnheiten" })).toBeInTheDocument();
    expect(screen.getByRole("meter", { name: "Schutz: 15 %" })).toBeInTheDocument();
  });
});
