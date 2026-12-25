import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UnderTheHood } from "@/technical/components/under-the-hood/under-the-hood.component";
import { renderWithProviders } from "@/test/render.utils";

describe("UnderTheHood", () => {
  it("explains the pipeline, worker, probe, checks and security model under one heading", () => {
    renderWithProviders(<UnderTheHood />);

    expect(screen.getByRole("heading", { level: 2, name: "Under the hood" })).toBeInTheDocument();
    expect(
      screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent),
    ).toEqual([
      "Reading the signals",
      "From readings to an ID",
      "Estimating how unique you are",
      "The edge worker",
      "Reverse DNS",
      "The CSS-only probe",
      "Consistency checks",
      "Security model",
    ]);
  });

  it("shows the visitor's own reading in the first four topics", () => {
    renderWithProviders(<UnderTheHood />);

    const withView = screen
      .getAllByTestId("technical-item")
      .filter((card) => within(card).queryByTestId("live-view"))
      .map((card) => within(card).getByRole("heading").textContent);
    expect(withView).toEqual([
      "Reading the signals",
      "From readings to an ID",
      "Estimating how unique you are",
      "The edge worker",
    ]);
  });

  it("is the target of the 'Under the hood' navigation link", () => {
    renderWithProviders(<UnderTheHood />);

    expect(screen.getByRole("region", { name: "Under the hood" })).toHaveAttribute(
      "id",
      "technical",
    );
  });

  it("links no source code", () => {
    renderWithProviders(<UnderTheHood />);

    expect(screen.queryAllByRole("link")).toEqual([]);
    expect(screen.queryByText("Source code")).not.toBeInTheDocument();
  });

  it("mentions no secrets, tokens or environment values beyond saying there are none", () => {
    const { container } = renderWithProviders(<UnderTheHood />);
    const text = container.textContent ?? "";

    expect(text).not.toMatch(/WORKERS_CI|GITHUB_|CLOUDFLARE_API|api_token|\.dev\.vars|password/i);
  });

  it("is translated", () => {
    renderWithProviders(<UnderTheHood />, { language: "de" });

    expect(screen.getByRole("heading", { level: 2, name: "Unter der Haube" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Sicherheitsmodell" })).toBeInTheDocument();
  });
});
