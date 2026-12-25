import { act, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createFingerprintStore } from "@/fingerprint/store/fingerprint.store";
import { INFO_GERMAN_HOME_LINE } from "@/server-info/fixtures/info.fixtures";
import type { InfoResponse } from "@/shared/types/api.types";
import { LiveServer } from "@/technical/components/live-server/live-server.component";
import { LIVE_DEFINITIONS } from "@/technical/fixtures/live-reading.fixtures";
import { renderWithProviders } from "@/test/render.utils";

/** Renders the view after a reading in which the server saw `serverInfo`. */
async function renderServer(serverInfo: InfoResponse | null) {
  const fingerprintStore = createFingerprintStore(LIVE_DEFINITIONS);
  const view = renderWithProviders(<LiveServer />, { fingerprintStore });
  await screen.findByText("The server could not be reached.");
  act(() =>
    fingerprintStore.getState().finishReading({ results: [], fingerprintId: null, serverInfo }),
  );
  return view;
}

describe("LiveServer", () => {
  it("shows what the server saw", async () => {
    await renderServer(INFO_GERMAN_HOME_LINE);

    expect(screen.getAllByRole("definition").map((value) => value.textContent)).toEqual([
      "Berlin, DE",
      "Deutsche Telekom AG",
      "HTTP/3 · TLSv1.3",
      "FRA",
    ]);
  });

  it("says that the server could not be reached", async () => {
    await renderServer(null);

    expect(screen.getByText("The server could not be reached.")).toBeInTheDocument();
    expect(screen.queryByRole("definition")).not.toBeInTheDocument();
  });

  it("calls a part it does not know unknown and shows a hostile provider name as text", async () => {
    const hostile = "<img src=x onerror=alert(1)>";
    const { container } = await renderServer({
      ...INFO_GERMAN_HOME_LINE,
      network: { ...INFO_GERMAN_HOME_LINE.network, asOrganization: hostile, colo: null },
    });

    expect(screen.getByText(hostile)).toBeInTheDocument();
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("Unknown")).toBeInTheDocument();
  });
});
