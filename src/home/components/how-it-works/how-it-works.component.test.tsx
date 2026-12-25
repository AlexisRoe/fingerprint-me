import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HowItWorks } from "@/home/components/how-it-works/how-it-works.component";
import { renderWithProviders } from "@/test/render.utils";

describe("HowItWorks", () => {
  it("tells what happens during a visit as three steps in order", () => {
    renderWithProviders(<HowItWorks />);

    expect(
      screen.getByRole("heading", { level: 2, name: "How this page works" }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("list"))
        .getAllByRole("listitem")
        .map((step) => within(step).getByRole("heading", { level: 3 }).textContent),
    ).toEqual([
      "Made like a real tracker, shown to you",
      "The small server part",
      "Nothing is logged or stored",
    ]);
  });

  it("is the target of the 'How this works' navigation link", () => {
    renderWithProviders(<HowItWorks />);

    expect(screen.getByRole("region", { name: "How this page works" })).toHaveAttribute(
      "id",
      "how",
    );
  });

  it.each([
    [
      "en",
      "If your browser cannot reach this page, it may report the failed connection to Cloudflare, which hosts it.",
    ],
    [
      "de",
      "Wenn dein Browser diese Seite nicht erreicht, meldet er die fehlgeschlagene Verbindung möglicherweise an Cloudflare, wo sie gehostet wird.",
    ],
    [
      "es",
      "Si tu navegador no puede acceder a esta página, es posible que informe de la conexión fallida a Cloudflare, que la aloja.",
    ],
  ] as const)(
    "tells in %s that a failed connection may be reported to Cloudflare",
    (language, notice) => {
      renderWithProviders(<HowItWorks />, { language });

      expect(screen.getByText(notice, { exact: false })).toBeInTheDocument();
    },
  );

  it("is translated", () => {
    renderWithProviders(<HowItWorks />, { language: "de" });

    expect(
      screen.getByRole("heading", { name: "Nichts wird protokolliert oder gespeichert" }),
    ).toBeInTheDocument();
  });
});
