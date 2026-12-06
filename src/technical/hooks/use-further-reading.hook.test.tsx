import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useFurtherReading } from "@/technical/hooks/use-further-reading.hook";
import { createTestProviders } from "@/test/render.utils";

function renderFurtherReading(language: "en" | "de" | "es" = "en") {
  const { wrapper } = createTestProviders({ language });
  return renderHook(() => useFurtherReading(), { wrapper });
}

describe("useFurtherReading", () => {
  it("gives each entry its title, publisher, description, link and the day it was added", () => {
    const first = renderFurtherReading().result.current.items[0];

    expect(first).toEqual({
      id: "eckersley2010",
      title: "How Unique Is Your Web Browser?",
      publisher: "Electronic Frontier Foundation · PETS 2010",
      description:
        "The study that started it all: of about 470,000 browsers, 83.6 % had a unique fingerprint.",
      url: "https://coveryourtracks.eff.org/static/browser-uniqueness.pdf",
      addedOnIso: "2026-12-06",
      addedOn: "December 6, 2026",
    });
  });

  it("writes descriptions and dates in the visitor's language", () => {
    const first = renderFurtherReading("de").result.current.items[0];

    expect(first?.addedOn).toBe("6. Dezember 2026");
    expect(first?.description).toMatch(/^Die Studie, mit der alles begann/);
  });
});
