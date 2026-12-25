import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createFingerprintStore } from "@/fingerprint/store/fingerprint.store";
import { LiveBits } from "@/technical/components/live-bits/live-bits.component";
import { BLOCKED_DEFINITIONS, LIVE_DEFINITIONS } from "@/technical/fixtures/live-reading.fixtures";
import { renderWithProviders } from "@/test/render.utils";

describe("LiveBits", () => {
  it("shows the strongest signals as bars against the longest, and the total", async () => {
    renderWithProviders(<LiveBits />, {
      fingerprintStore: createFingerprintStore(LIVE_DEFINITIONS),
    });

    const strongest = await screen.findByRole("meter", { name: "Installed fonts" });
    expect(strongest).toHaveAttribute("aria-valuetext", "8 bits");
    const meters = screen.getAllByRole("meter");
    expect(meters.map((meter) => meter.getAttribute("aria-valuenow"))).toEqual([
      "8",
      "7",
      "3",
      "2",
    ]);
    for (const meter of meters) expect(meter).toHaveAttribute("aria-valuemax", "8");
    expect(screen.getByText("and 1 more signal")).toBeInTheDocument();
    expect(screen.getByText("≈ 21 bits in total")).toBeInTheDocument();
  });

  it("says so when no signal could be read", async () => {
    renderWithProviders(<LiveBits />, {
      fingerprintStore: createFingerprintStore(BLOCKED_DEFINITIONS),
      language: "de",
    });

    expect(await screen.findByText("Es ließ sich kein Signal lesen.")).toBeInTheDocument();
    expect(screen.queryByRole("meter")).not.toBeInTheDocument();
  });
});
