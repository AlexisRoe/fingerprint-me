import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  SETTINGS_SCHEMA_VERSION,
  SETTINGS_STORAGE_NAME,
} from "@/settings/constants/settings.constants";
import { createSettingsStore } from "@/settings/store/settings.store";

describe("settings store", () => {
  it("starts with the defaults on a first visit", () => {
    expect(createSettingsStore().getState().settings).toEqual(DEFAULT_SETTINGS);
  });

  it("saves a changed setting with its schema version", () => {
    createSettingsStore().getState().setSetting("showRawValues", true);

    expect(JSON.parse(localStorage.getItem(SETTINGS_STORAGE_NAME) ?? "null")).toEqual({
      state: { settings: { showRawValues: true } },
      version: SETTINGS_SCHEMA_VERSION,
    });
  });

  it("loads saved settings when it is created", () => {
    createSettingsStore().getState().setSetting("showRawValues", true);

    expect(createSettingsStore().getState().settings).toEqual({ showRawValues: true });
  });

  it.each([
    [
      "tampered values",
      JSON.stringify({ state: { settings: { showRawValues: "yes" } }, version: 1 }),
    ],
    ["a missing settings object", JSON.stringify({ state: {}, version: 1 })],
    ["malformed JSON", "{not json"],
    [
      "an unknown schema version",
      JSON.stringify({ state: { settings: { showRawValues: true } }, version: 99 }),
    ],
  ])("falls back to the defaults for %s", (_, saved) => {
    localStorage.setItem(SETTINGS_STORAGE_NAME, saved);

    expect(createSettingsStore().getState().settings).toEqual(DEFAULT_SETTINGS);
  });
});
