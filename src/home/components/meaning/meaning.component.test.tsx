import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Meaning } from "@/home/components/meaning/meaning.component";
import { renderWithProviders } from "@/test/render.utils";

describe("Meaning", () => {
  it("explains in four cards what fingerprinting means for the visitor", () => {
    renderWithProviders(<Meaning />);

    expect(
      screen.getByRole("heading", { level: 2, name: "What fingerprinting means for you" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent),
    ).toEqual([
      "It survives clearing cookies",
      "It links you across websites",
      "It happens silently",
      "It also protects you",
    ]);
  });

  it("compares what a visitor can do about a cookie and about a fingerprint", () => {
    renderWithProviders(<Meaning />);

    const table = screen.getByRole("table", { name: "Cookie and fingerprint compared" });
    const rows = within(table)
      .getAllByRole("row")
      .map((row) => [...row.children].map((cell) => cell.textContent));
    expect(rows).toEqual([
      ["What you do", "Cookie", "Fingerprint"],
      ["Clear your history", "Gone", "Stays"],
      ["Open a private window", "Not sent", "Stays"],
      ["Look at what is stored", "Visible", "Nothing to see"],
      ["Block it in the settings", "Works", "Only in part"],
    ]);
    expect(within(table).getByRole("rowheader", { name: "Clear your history" })).toBeVisible();
  });

  it("is the target of the 'What it means' navigation link", () => {
    renderWithProviders(<Meaning />);

    expect(
      screen.getByRole("region", { name: "What fingerprinting means for you" }),
    ).toHaveAttribute("id", "meaning");
  });

  it("is translated", () => {
    renderWithProviders(<Meaning />, { language: "es" });

    expect(screen.getByRole("heading", { name: "También te protege" })).toBeInTheDocument();
  });
});
