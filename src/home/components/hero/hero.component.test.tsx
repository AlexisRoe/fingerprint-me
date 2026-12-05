import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Hero } from "@/home/components/hero/hero.component";
import { renderWithProviders } from "@/test/render.utils";

describe("Hero", () => {
  it("says what the page shows as the page's main heading", () => {
    renderWithProviders(<Hero />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "This is what your browser tells every website you visit",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Without a cookie, without asking/)).toBeInTheDocument();
  });

  it("links to the ways to avoid fingerprinting", () => {
    renderWithProviders(<Hero />);

    expect(screen.getByRole("link", { name: "How to avoid it" })).toHaveAttribute(
      "href",
      "#protect",
    );
  });

  it("is the target of the 'Your fingerprint' navigation link", () => {
    renderWithProviders(<Hero />);

    expect(screen.getByRole("region", { name: /This is what your browser/ })).toHaveAttribute(
      "id",
      "fingerprint",
    );
  });

  it.each([
    ["de", "Das verrät dein Browser jeder Website, die du besuchst"],
    ["es", "Esto es lo que tu navegador cuenta a cada web que visitas"],
  ] as const)("is translated into %s", (language, title) => {
    renderWithProviders(<Hero />, { language });

    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
  });
});
