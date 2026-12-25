import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BitsScale } from "@/fingerprint/components/bits-scale/bits-scale.component";
import { createFingerprintStore } from "@/fingerprint/store/fingerprint.store";
import type { Language } from "@/i18n/types/language.types";
import type { SignalDefinition } from "@/signals/types/signal.types";
import { renderWithProviders } from "@/test/render.utils";

/** Renders the scale for a browser that gives away `entropyBits`. */
function renderScale(entropyBits: number, language: Language = "en") {
  const signal: SignalDefinition = {
    id: "cpu",
    category: "device",
    source: "script",
    identifies: 1,
    stability: 1,
    entropyBits,
    partOfId: true,
    collect: async () => ({ status: "ok", value: 8, summary: { key: "cpuCores" } }),
  };
  return renderWithProviders(<BitsScale />, {
    language,
    fingerprintStore: createFingerprintStore([signal]),
  });
}

/** Each landmark's text with the name of its icon. */
const landmarks = () =>
  screen
    .getAllByRole("listitem")
    .map((item) => [within(item).getByRole("img").getAttribute("aria-label"), item.textContent]);

describe("BitsScale", () => {
  it("shows where the visitor stands and which groups that is enough for", async () => {
    renderScale(25);

    expect(await screen.findByText("≈ 25 bits")).toBeInTheDocument();
    expect(
      screen.getByRole("meter", { name: "Identifying power: 25 of 110 bits" }),
    ).toHaveAttribute("aria-valuenow", "25");
    expect(landmarks()).toEqual([
      ["Reached", "10 bitsa village of 1,000 people"],
      ["Reached", "20 bitsa city of 1 million"],
      ["Not reached", "33 bitsthe whole world, 8 billion people"],
    ]);
  });

  it("stands at 0 and reaches nothing until the browser has been read", async () => {
    renderScale(110);

    expect(screen.getByText("…")).toBeInTheDocument();
    expect(landmarks().map(([state]) => state)).toEqual([
      "Not reached",
      "Not reached",
      "Not reached",
    ]);
    await waitFor(() => expect(landmarks().map(([state]) => state)).not.toContain("Not reached"));
    expect(screen.getByTestId("bits-you")).toHaveStyle({ inlineSize: "100%" });
  });

  it("is translated", async () => {
    renderScale(40, "de");

    expect(await screen.findByText("≈ 40 Bit")).toBeInTheDocument();
    expect(screen.getByText("Du")).toBeInTheDocument();
    expect(landmarks()[1]).toEqual(["Erreicht", "20 Biteiner Millionenstadt"]);
  });
});
