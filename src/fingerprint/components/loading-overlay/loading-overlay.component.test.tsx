import { act, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { INITIAL_LOADING_MIN_MS, LOADING_OVERLAY_FADE_MS } from "@/app/config/ui.config";
import { LoadingOverlay } from "@/fingerprint/components/loading-overlay/loading-overlay.component";
import { createFingerprintStore } from "@/fingerprint/store/fingerprint.store";
import { installMatchMedia } from "@/test/match-media.utils";
import { renderWithProviders } from "@/test/render.utils";

/** Renders the overlay around some page content while the first reading runs. */
function renderOverlay(language: "en" | "de" | "es" = "en") {
  const fingerprintStore = createFingerprintStore([]);
  fingerprintStore.getState().startReading();
  const rendered = renderWithProviders(
    <LoadingOverlay>
      <button type="button">Page content</button>
    </LoadingOverlay>,
    { fingerprintStore, language },
  );
  const finish = () =>
    act(() =>
      fingerprintStore
        .getState()
        .finishReading({ results: [], fingerprintId: "a3f91c07e2b4", serverInfo: null }),
    );
  return { ...rendered, finish };
}

/** The element the overlay marks `inert` around the page content. */
const pageContent = () => screen.getByText("Page content").parentElement;

beforeEach(() => {
  vi.useFakeTimers();
  installMatchMedia(false);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("LoadingOverlay", () => {
  it("announces that the browser is being read and shows the drawing being built", () => {
    renderOverlay();

    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Reading your browser…");
    expect(status).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("img", { name: "drawn from your ID" })).toHaveClass(
      "fpm-fingerprint-drawing--animated",
    );
  });

  it.each([
    ["de", "Dein Browser wird gelesen…"],
    ["es", "Leyendo tu navegador…"],
  ] as const)("speaks the visitor's language (%s)", (language, text) => {
    renderOverlay(language);

    expect(screen.getByRole("status")).toHaveTextContent(text);
  });

  it("keeps the page behind it out of reach while covering", () => {
    renderOverlay();

    expect(pageContent()).toHaveAttribute("inert");
  });

  it("fades out, then removes itself and frees the page", () => {
    const { finish } = renderOverlay();
    finish();

    act(() => vi.advanceTimersByTime(INITIAL_LOADING_MIN_MS));
    expect(screen.getByRole("status")).toHaveClass("fpm-loading-overlay--leaving");
    expect(pageContent()).not.toHaveAttribute("inert");

    act(() => vi.advanceTimersByTime(LOADING_OVERLAY_FADE_MS));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Page content" })).toBeInTheDocument();
  });
});
