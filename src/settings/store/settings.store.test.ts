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
    createSettingsStore().getState().setSetting("language", "de");

    expect(JSON.parse(localStorage.getItem(SETTINGS_STORAGE_NAME) ?? "null")).toEqual({
      state: { settings: { language: "de" } },
      version: SETTINGS_SCHEMA_VERSION,
    });
  });

  it("loads saved settings when it is created", () => {
    createSettingsStore().getState().setSetting("language", "es");

    expect(createSettingsStore().getState().settings).toEqual({ language: "es" });
  });

  it("migrates version 1 settings to the defaults, dropping the retired raw values flag", () => {
    localStorage.setItem(
      SETTINGS_STORAGE_NAME,
      JSON.stringify({ state: { settings: { showRawValues: true } }, version: 1 }),
    );

    expect(createSettingsStore().getState().settings).toEqual({ language: null });
  });

  it.each([
    ["tampered values", JSON.stringify({ state: { settings: { language: "fr" } }, version: 2 })],
    ["a missing settings object", JSON.stringify({ state: {}, version: 2 })],
    ["malformed JSON", "{not json"],
    [
      "an unknown schema version",
      JSON.stringify({ state: { settings: { language: "de" } }, version: 99 }),
    ],
  ])("falls back to the defaults for %s", (_, saved) => {
    localStorage.setItem(SETTINGS_STORAGE_NAME, saved);

    expect(createSettingsStore().getState().settings).toEqual(DEFAULT_SETTINGS);
  });
});
