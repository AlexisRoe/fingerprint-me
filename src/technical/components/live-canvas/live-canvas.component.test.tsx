import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createFingerprintStore } from "@/fingerprint/store/fingerprint.store";
import { LiveCanvas } from "@/technical/components/live-canvas/live-canvas.component";
import { LIVE_DEFINITIONS } from "@/technical/fixtures/live-reading.fixtures";
import { renderWithProviders } from "@/test/render.utils";

describe("LiveCanvas", () => {
  it("shows both test images, described, but only after the reading", async () => {
    renderWithProviders(<LiveCanvas />, {
      fingerprintStore: createFingerprintStore(LIVE_DEFINITIONS),
    });
    const names = [
      "The test text, drawn by your browser",
      "The test shapes, drawn by your browser",
    ];

    for (const name of names) expect(screen.queryByRole("img", { name })).toBeNull();
    for (const name of names) expect(await screen.findByRole("img", { name })).toBeVisible();
  });
});
