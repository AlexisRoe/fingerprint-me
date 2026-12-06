import { describe, expect, it } from "vitest";
import { INFO_GERMAN_HOME_LINE } from "@/server-info/fixtures/info.fixtures";
import type { InfoResponse, LocationInfo } from "@/shared/types/api.types";
import { collectLocation } from "@/signals/location/services/location-signal.service";

/** A context whose server answered with the fixture and `location` changes. */
const context = (location: Partial<LocationInfo> = {}) => ({
  serverInfo: async (): Promise<InfoResponse> => ({
    ...INFO_GERMAN_HOME_LINE,
    location: { ...INFO_GERMAN_HOME_LINE.location, ...location },
  }),
});

describe("collectLocation", () => {
  it("reads the city-level location", async () => {
    await expect(collectLocation(context())).resolves.toEqual({
      status: "ok",
      value: {
        city: "Berlin",
        region: "Berlin",
        country: "DE",
        timezone: "Europe/Berlin",
        latitude: 52.52,
        longitude: 13.405,
      },
      summary: { key: "location", params: { city: "Berlin", country: "DE" } },
    });
  });

  it("shows the country alone when the city is unknown", async () => {
    const reading = await collectLocation(context({ city: null }));

    expect(reading.status === "ok" && reading.summary).toEqual({
      key: "locationCountry",
      params: { country: "DE" },
    });
  });

  it("is unsupported without a country", async () => {
    await expect(collectLocation(context({ country: null }))).resolves.toEqual({
      status: "unsupported",
    });
  });

  it("fails when the server could not be asked", async () => {
    await expect(collectLocation({ serverInfo: async () => null })).resolves.toEqual({
      status: "failed",
    });
  });
});
