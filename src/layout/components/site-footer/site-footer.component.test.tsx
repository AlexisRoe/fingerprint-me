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

  it("shows which build is served: build date, commit in parentheses and version, centred", () => {
    renderWithProviders(<SiteFooter />);

    const build = screen.getByText("Built 2026-01-01 00:00 UTC (0000000) · v0.0.0-test");
    expect(build).toHaveClass("fpm-site-footer__build");
  });

  it("shows the build line in the visitor's language", () => {
    renderWithProviders(<SiteFooter />, { language: "de" });

    expect(
      screen.getByText("Gebaut am 2026-01-01 00:00 UTC (0000000) · v0.0.0-test"),
    ).toBeInTheDocument();
  });

  it("is translated", () => {
    renderWithProviders(<SiteFooter />, { language: "de" });

    expect(screen.getByRole("contentinfo")).toHaveTextContent("Nichts über dich wird gespeichert");
  });
});
