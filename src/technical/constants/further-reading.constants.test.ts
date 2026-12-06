import { describe, expect, it } from "vitest";
import en from "@/i18n/locales/en.json";
import { FURTHER_READING } from "@/technical/constants/further-reading.constants";

/** The ISO 8601 calendar date format `addedOn` must use. */
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

describe("FURTHER_READING", () => {
  it("lists studies, standards and guides", () => {
    expect(FURTHER_READING.length).toBeGreaterThanOrEqual(10);
  });

  it("has a description for every entry and an entry for every description, each once", () => {
    const ids = FURTHER_READING.map((resource) => resource.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(Object.keys(en.technical.furtherReading.items).sort());
  });

  it.each(FURTHER_READING)("links $id over https without credentials", (resource) => {
    const url = new URL(resource.url);
    expect(url.protocol).toBe("https:");
    expect(url.username).toBe("");
    expect(url.password).toBe("");
  });

  it.each(FURTHER_READING)("dates $id with a real calendar day, not in the future", (resource) => {
    expect(resource.addedOn).toMatch(ISO_DATE);
    const date = new Date(`${resource.addedOn}T00:00:00Z`);
    expect(date.toISOString().slice(0, 10)).toBe(resource.addedOn);
    expect(date.getTime()).toBeLessThanOrEqual(Date.now());
  });

  it("names a title and a publisher for every entry", () => {
    for (const resource of FURTHER_READING) {
      expect(resource.title.trim()).not.toBe("");
      expect(resource.publisher.trim()).not.toBe("");
    }
  });

  it("does not list the same link twice", () => {
    const urls = FURTHER_READING.map((resource) => resource.url);
    expect(new Set(urls).size).toBe(urls.length);
  });
});
