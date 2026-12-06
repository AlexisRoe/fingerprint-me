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

  it("discloses the STUN request to Cloudflare and the request to its own server", () => {
    renderWithProviders(<SiteFooter />);

    expect(screen.getByText(/stun\.cloudflare\.com/)).toBeInTheDocument();
    expect(screen.getByText(/asks its own server once/)).toBeInTheDocument();
  });

  it("discloses that the CSS-only probe keeps its answers in memory for two minutes at most", () => {
    renderWithProviders(<SiteFooter />);

    expect(screen.getByText(/at most two minutes and forgets them once read/)).toBeInTheDocument();
  });

  it("is translated", () => {
    renderWithProviders(<SiteFooter />, { language: "de" });

    expect(screen.getByRole("contentinfo")).toHaveTextContent("Nichts über dich wird gespeichert");
  });
});
