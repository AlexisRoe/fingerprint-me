import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SiteHeader } from "@/layout/components/site-header/site-header.component";
import { installMatchMedia } from "@/test/match-media.utils";
import { renderWithProviders } from "@/test/render.utils";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("SiteHeader", () => {
  it("names the app and links back to the top of the page", () => {
    installMatchMedia(false);
    renderWithProviders(<SiteHeader />);

    expect(screen.getByRole("link", { name: "Fingerprint Inspector" })).toHaveAttribute(
      "href",
      "#fingerprint",
    );
  });

  it("offers a skip link to the main content for keyboard users", () => {
    installMatchMedia(false);
    renderWithProviders(<SiteHeader />);

    expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute(
      "href",
      "#content",
    );
  });

  it("links every section in page order", () => {
    installMatchMedia(false);
    renderWithProviders(<SiteHeader />);

    const nav = screen.getByRole("navigation", { name: "Sections" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["Your fingerprint", "#fingerprint"],
      ["How this works", "#how"],
      ["What it means", "#meaning"],
      ["Protect yourself", "#protect"],
      ["Under the hood", "#technical"],
      ["Further reading", "#further-reading"],
    ]);
  });

  it("shows the navigation and the language switcher in the chosen language", () => {
    installMatchMedia(false);
    renderWithProviders(<SiteHeader />, { language: "es" });

    expect(screen.getByRole("navigation", { name: "Secciones" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Protégete" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Idioma: Español" })).toBeInTheDocument();
  });

  it("opens the section links from a menu, for screens without room for them", async () => {
    installMatchMedia(true);
    renderWithProviders(<SiteHeader />, { language: "de" });

    await userEvent.click(screen.getByRole("button", { name: "Menü" }));

    const menu = await screen.findByRole("dialog", { name: "Menü" });
    const links = within(menu).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "#fingerprint",
      "#how",
      "#meaning",
      "#protect",
      "#technical",
      "#further-reading",
    ]);
  });

  it("keeps the language menu on phones", () => {
    installMatchMedia(true);
    renderWithProviders(<SiteHeader />);

    expect(screen.getByRole("button", { name: "Language: English" })).toBeInTheDocument();
  });
});
