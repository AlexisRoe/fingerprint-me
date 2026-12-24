import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SiteFooter } from "@/layout/components/site-footer/site-footer.component";
import { renderWithProviders } from "@/test/render.utils";

describe("SiteFooter", () => {
  it("shows the report actions, then the build line and the disclaimer as its last lines", () => {
    renderWithProviders(<SiteFooter />);
    const footer = screen.getByRole("contentinfo");
    const bottom = footer.lastElementChild as HTMLElement;

    expect(within(footer).getByRole("button", { name: "Copy my report" })).toBeInTheDocument();
    expect(bottom).toHaveClass("fpm-site-footer__bottom");
    expect(bottom.firstElementChild).toHaveClass("fpm-site-footer__build");
    expect(within(bottom).getByRole("button", { name: "Disclaimer" })).toBeInTheDocument();
  });

  it("keeps the notes in the closed disclaimer, not on the page", () => {
    renderWithProviders(<SiteFooter />);

    expect(screen.getByText(/Nothing about you is stored/)).not.toBeVisible();
  });

  it("shows which build is served: build date, commit in parentheses and version, centred", () => {
    renderWithProviders(<SiteFooter />);

    const build = screen.getByText(
      (_content, element) =>
        element?.classList.contains("fpm-site-footer__build") === true &&
        element.textContent === "Built 2026-01-01 00:00 UTC (0000000) · v0.0.0-test",
    );
    expect(build).toBeInTheDocument();
  });

  it("links the build's commit to its page on GitHub, opened safely in a new tab", () => {
    renderWithProviders(<SiteFooter />);

    const link = screen.getByRole("link", { name: "0000000" });
    expect(link).toHaveAttribute(
      "href",
      "https://github.com/AlexisRoe/minerva-fingerprint-me/commit/0000000",
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("shows the build line in the visitor's language", () => {
    renderWithProviders(<SiteFooter />, { language: "de" });

    expect(screen.getByRole("contentinfo")).toHaveTextContent(
      "Gebaut am 2026-01-01 00:00 UTC (0000000) · v0.0.0-test",
    );
  });

  it("is translated", () => {
    renderWithProviders(<SiteFooter />, { language: "de" });

    expect(screen.getByRole("button", { name: "Bericht kopieren" })).toBeInTheDocument();
  });
});
