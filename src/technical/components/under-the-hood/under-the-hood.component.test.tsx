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

  it("is the target of the 'Under the hood' navigation link", () => {
    renderWithProviders(<UnderTheHood />);

    expect(screen.getByRole("region", { name: "Under the hood" })).toHaveAttribute(
      "id",
      "technical",
    );
  });

  it("links each topic's source files on GitHub, opened safely in a new tab", () => {
    renderWithProviders(<UnderTheHood />);
    const security = screen.getByRole("heading", { level: 3, name: "Security model" })
      .parentElement as HTMLElement;
    const link = within(security).getByRole("link", { name: "src/app/trusted-types.ts" });

    expect(link).toHaveAttribute(
      "href",
      "https://github.com/AlexisRoe/fingerprint-me/blob/0000000/src/app/trusted-types.ts",
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("links only to the public repository over https", () => {
    renderWithProviders(<UnderTheHood />);

    for (const link of screen.getAllByRole("link")) {
      expect(link.getAttribute("href")).toMatch(
        /^https:\/\/github\.com\/AlexisRoe\/fingerprint-me\/blob\/0000000\//,
      );
    }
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
