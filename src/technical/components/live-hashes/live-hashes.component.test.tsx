import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createFingerprintStore } from "@/fingerprint/store/fingerprint.store";
import { LiveHashes } from "@/technical/components/live-hashes/live-hashes.component";
import { BLOCKED_DEFINITIONS, LIVE_DEFINITIONS } from "@/technical/fixtures/live-reading.fixtures";
import { renderWithProviders } from "@/test/render.utils";

describe("LiveHashes", () => {
  it("shows the start of the strongest signals' hashes, counts the rest and ends with the ID", async () => {
    renderWithProviders(<LiveHashes />, {
      fingerprintStore: createFingerprintStore(LIVE_DEFINITIONS),
    });

    expect(await screen.findByTestId("live-id")).toHaveTextContent(
      /^[0-9a-f]{4} [0-9a-f]{4} [0-9a-f]{4}$/,
    );
    const rows = screen.getAllByRole("listitem").map((row) => row.textContent);
    expect(rows).toHaveLength(5);
    expect(rows[0]).toMatch(/^Installed fonts[0-9a-f]{12}…$/);
    expect(rows[4]).toBe("and 1 more signal");
  });

  it("says so when no ID could be made", async () => {
    renderWithProviders(<LiveHashes />, {
      fingerprintStore: createFingerprintStore(BLOCKED_DEFINITIONS),
    });

    expect(await screen.findByText("No ID could be made")).toBeInTheDocument();
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
  });
});
