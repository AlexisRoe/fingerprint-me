import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FurtherReading } from "@/technical/components/further-reading/further-reading.component";
import { renderWithProviders } from "@/test/render.utils";

describe("FurtherReading", () => {
  it("lists studies and guides with publisher, description and the day each was added", () => {
    renderWithProviders(<FurtherReading />);
    const section = screen.getByRole("region", { name: "Further reading" });
    const items = within(section).getAllByRole("listitem");
    const first = items[0] as HTMLElement;

    expect(items.length).toBeGreaterThanOrEqual(10);
    expect(
      within(first).getByRole("link", { name: "How Unique Is Your Web Browser?" }),
    ).toBeVisible();
    expect(within(first).getByText("Electronic Frontier Foundation · PETS 2010")).toBeVisible();
    expect(within(first).getByText(/of about 470,000 browsers/)).toBeVisible();
    expect(within(first).getByText("Added December 6, 2026")).toHaveAttribute(
      "datetime",
      "2026-12-06",
    );
  });

  it("opens every link over https in a new tab without opener or referrer", () => {
    renderWithProviders(<FurtherReading />);

    for (const link of screen.getAllByRole("link")) {
      expect(link.getAttribute("href")).toMatch(/^https:\/\//);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
  });

  it("has its own section id for in-page links", () => {
    renderWithProviders(<FurtherReading />);

    expect(screen.getByRole("region", { name: "Further reading" })).toHaveAttribute(
      "id",
      "further-reading",
    );
  });

  it("writes texts and dates in the visitor's language", () => {
    renderWithProviders(<FurtherReading />, { language: "es" });

    expect(screen.getByRole("heading", { level: 2, name: "Para saber más" })).toBeInTheDocument();
    expect(screen.getAllByText("Añadido el 6 de diciembre de 2026").length).toBeGreaterThan(0);
  });
});
