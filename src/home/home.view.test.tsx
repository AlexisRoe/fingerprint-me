import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HomeView } from "@/home/home.view";
import { renderWithProviders } from "@/test/render.utils";

describe("HomeView", () => {
  it.each([
    ["How this page works", "Method"],
    ["What fingerprinting means for you", "Meaning"],
    ["Does your browser tell a consistent story?", "Checks"],
    ["Under the hood", "Technology"],
    ["Further reading", "Sources"],
  ])("names the section '%s' with the short label '%s'", (title, label) => {
    renderWithProviders(<HomeView />);

    const section = screen.getByRole("region", { name: title });
    expect(within(section).getByText(label)).toBeInTheDocument();
  });

  it("shows one main heading and the sections in page order", () => {
    renderWithProviders(<HomeView />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent),
    ).toEqual([
      "How this page works",
      "0 signals, and where each one comes from",
      "Experimental: how your graphics chip keeps time",
      "How you type and move",
      "Does your browser tell a consistent story?",
      "What fingerprinting means for you",
      "Ways to avoid it, from extreme to light",
      "Under the hood",
      "Further reading",
    ]);
  });

  it("has a target for every navigation and in-page link", () => {
    const { container } = renderWithProviders(<HomeView />);

    for (const id of [
      "fingerprint",
      "how",
      "signals",
      "checks",
      "meaning",
      "protect",
      "technical",
      "further-reading",
    ]) {
      expect(container.querySelector(`#${id}`), id).not.toBeNull();
    }
  });
});
