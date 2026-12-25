import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { IdCard } from "@/fingerprint/components/id-card/id-card.component";
import { createFingerprintStore } from "@/fingerprint/store/fingerprint.store";
import type { Language } from "@/i18n/types/language.types";
import type { SignalDefinition, SignalReading } from "@/signals/types/signal.types";
import { renderWithProviders } from "@/test/render.utils";

/** A signal of the given id whose reading is `reading`. */
const definition = (
  id: SignalDefinition["id"],
  reading: SignalReading,
  entropyBits = 20,
): SignalDefinition => ({
  id,
  category: "device",
  source: "script",
  identifies: 1,
  stability: 1,
  entropyBits,
  partOfId: true,
  collect: async () => reading,
});

/** A version reading for the given user agent and brands. */
const version = (userAgent: string, brands: { brand: string; version: string }[] | null = null) =>
  definition(
    "version",
    {
      status: "ok",
      value: {
        userAgent,
        platform: null,
        vendor: null,
        brands,
        mobile: null,
        uaPlatform: null,
        highEntropy: null,
      },
      summary: { key: "version" },
    },
    4,
  );

const CPU = definition("cpu", { status: "ok", value: 8, summary: { key: "cpuCores" } }, 34);
/** A location reading for `city` in Germany. */
const LOCATION = (city: string) =>
  definition(
    "location",
    { status: "ok", value: null, summary: { key: "location", params: { city, country: "DE" } } },
    0,
  );
const TIMEZONE = definition(
  "timezone",
  {
    status: "ok",
    value: null,
    summary: { key: "timezone", params: { zone: "Europe/Berlin", offset: "+01:00" } },
  },
  0,
);
const FIREFOX_UA = "Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0";

/** Renders the card over the given signals. */
function renderCard(definitions: SignalDefinition[], language: Language = "en") {
  return renderWithProviders(<IdCard />, {
    language,
    fingerprintStore: createFingerprintStore(definitions),
  });
}

describe("IdCard", () => {
  it("says it is reading until the browser has been read", async () => {
    renderCard([CPU]);

    expect(screen.getByText("Reading your browser…")).toBeInTheDocument();
    await screen.findByText(/^[0-9a-f]{4} [0-9a-f]{4} [0-9a-f]{4}$/);
  });

  it("shows the ID, the signals read, the bits, the browser and an unknown location", async () => {
    renderCard([CPU, version(FIREFOX_UA), definition("battery", { status: "unsupported" })]);

    await screen.findByText(/^[0-9a-f]{4} [0-9a-f]{4} [0-9a-f]{4}$/);
    expect(screen.getByText("2 / 3")).toBeInTheDocument();
    expect(screen.getByText("≈ 38 bits")).toBeInTheDocument();
    expect(screen.getByText("Firefox 146 on Linux")).toBeInTheDocument();
    expect(screen.getByText("Location")).toBeInTheDocument();
    expect(screen.getByText("Unknown")).toBeInTheDocument();
    expect(screen.getByText(/Your browser gives away 38 bits/)).toBeInTheDocument();
  });

  it("fills the power bar up to its maximum", async () => {
    renderCard([CPU, version(FIREFOX_UA)]);

    const meter = await screen.findByRole("meter", { name: "Identifying power: 38 of 44 bits" });
    await waitFor(() => expect(meter).toHaveAttribute("aria-valuenow", "38"));
    expect(meter).toHaveAttribute("aria-valuemax", "44");
  });

  it("shows the location seen by the server", async () => {
    renderCard([CPU, LOCATION("Berlin"), TIMEZONE]);

    expect(await screen.findByText("Berlin, DE")).toBeInTheDocument();
    expect(screen.getByText("Location")).toBeInTheDocument();
    expect(screen.queryByText("Time zone")).not.toBeInTheDocument();
  });

  it("falls back to the time zone when no location is known", async () => {
    renderCard([CPU, definition("location", { status: "failed" }), TIMEZONE]);

    expect(await screen.findByText("Europe/Berlin (UTC+01:00)")).toBeInTheDocument();
    expect(screen.getByText("Time zone")).toBeInTheDocument();
    expect(screen.queryByText("Location")).not.toBeInTheDocument();
  });

  it("shows a hostile city name as plain text", async () => {
    const { container } = renderCard([CPU, LOCATION("<img src=x onerror=alert(1)>")]);

    expect(await screen.findByText("<img src=x onerror=alert(1)>, DE")).toBeInTheDocument();
    expect(container.querySelector("img[src='x']")).toBeNull();
  });

  it("names the location in the visitor's language", async () => {
    renderCard([CPU, TIMEZONE], "de");

    expect(await screen.findByText("Zeitzone")).toBeInTheDocument();
  });

  it("says when the browser is unknown and no ID could be made", async () => {
    renderCard([definition("cpu", { status: "blocked" })]);

    expect(await screen.findByText("Unknown browser")).toBeInTheDocument();
    expect(screen.getByText("–")).toBeInTheDocument();
  });

  it("is translated", async () => {
    renderCard([CPU], "es");

    expect(screen.getByText("ID de tu navegador")).toBeInTheDocument();
    expect(await screen.findByText("Navegador desconocido")).toBeInTheDocument();
  });

  it("shows a drawing of the ID without a visible caption", () => {
    renderCard([CPU]);

    expect(screen.getByRole("img", { name: "drawn from your ID" })).toBeInTheDocument();
    expect(screen.queryByText("drawn from your ID")).not.toBeInTheDocument();
  });
});
