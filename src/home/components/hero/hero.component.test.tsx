import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createFingerprintStore } from "@/fingerprint/store/fingerprint.store";
import { Hero } from "@/home/components/hero/hero.component";
import { SIGNAL_DEFINITIONS } from "@/signals/constants/signal-registry.constants";
import { renderWithProviders } from "@/test/render.utils";

describe("Hero", () => {
  it("says what the page shows as the page's main heading", () => {
    renderWithProviders(<Hero />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "This is what your browser tells every website you visit",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Without a cookie, without asking/)).toBeInTheDocument();
  });

  it("links to the ways to avoid fingerprinting", () => {
    renderWithProviders(<Hero />);

    expect(screen.getByRole("link", { name: "How to avoid it" })).toHaveAttribute(
      "href",
      "#protect",
    );
  });

  it("links to the signal explorer, naming how many signals it reads", () => {
    renderWithProviders(<Hero />, {
      fingerprintStore: createFingerprintStore(SIGNAL_DEFINITIONS.slice(0, 7)),
    });

    expect(screen.getByRole("link", { name: "Inspect all 7 signals" })).toHaveAttribute(
      "href",
      "#signals",
    );
  });

  it("shows the visitor's ID card", () => {
    renderWithProviders(<Hero />);

    expect(screen.getByText("Your browser ID")).toBeInTheDocument();
  });

  it("shows one large drawing of the visitor's ID, without a visible caption", () => {
    renderWithProviders(<Hero />, {
      fingerprintStore: createFingerprintStore(SIGNAL_DEFINITIONS.slice(0, 1)),
    });

    const drawing = screen.getByRole("img", { name: "drawn from your ID" });
    expect(drawing).toHaveClass("fpm-fingerprint-drawing--large");
    expect(screen.queryByText("drawn from your ID")).not.toBeInTheDocument();
  });

  it("fades the drawing until the browser has been read", async () => {
    renderWithProviders(<Hero />, {
      fingerprintStore: createFingerprintStore([]),
    });

    const drawing = screen.getByRole("img", { name: "drawn from your ID" });
    expect(drawing).toHaveClass("fpm-fingerprint-drawing--pending");
    await waitFor(() => expect(drawing).not.toHaveClass("fpm-fingerprint-drawing--pending"));
  });

  it("is the target of the 'Your fingerprint' navigation link", () => {
    renderWithProviders(<Hero />);

    expect(screen.getByRole("region", { name: /This is what your browser/ })).toHaveAttribute(
      "id",
      "fingerprint",
    );
  });

  it.each([
    ["de", "Das verrät dein Browser jeder Website, die du besuchst"],
    ["es", "Esto es lo que tu navegador cuenta a cada web que visitas"],
  ] as const)("is translated into %s", (language, title) => {
    renderWithProviders(<Hero />, { language });

    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
  });
});
