import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HowItWorks } from "@/home/components/how-it-works/how-it-works.component";
import { renderWithProviders } from "@/test/render.utils";

describe("HowItWorks", () => {
  it("explains the page's three promises under one heading", () => {
    renderWithProviders(<HowItWorks />);

    expect(
      screen.getByRole("heading", { level: 2, name: "How this page works" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent),
    ).toEqual([
      "Made like a real tracker, shown to you",
      "Nothing is logged or stored",
      "The small server part",
    ]);
  });

  it("is the target of the 'How this works' navigation link", () => {
    renderWithProviders(<HowItWorks />);

    expect(screen.getByRole("region", { name: "How this page works" })).toHaveAttribute(
      "id",
      "how",
    );
  });

  it("is translated", () => {
    renderWithProviders(<HowItWorks />, { language: "de" });

    expect(
      screen.getByRole("heading", { name: "Nichts wird protokolliert oder gespeichert" }),
    ).toBeInTheDocument();
  });
});
