import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SiteFooter } from "@/layout/components/site-footer/site-footer.component";
import { renderWithProviders } from "@/test/render.utils";

describe("SiteFooter", () => {
  it("promises that nothing about the visitor is stored", () => {
    renderWithProviders(<SiteFooter />);

    expect(screen.getByRole("contentinfo")).toHaveTextContent(
      "Nothing about you is stored: no database, no logs, no cookies.",
    );
  });

  it("is translated", () => {
    renderWithProviders(<SiteFooter />, { language: "de" });

    expect(screen.getByRole("contentinfo")).toHaveTextContent("Nichts über dich wird gespeichert");
  });
});
