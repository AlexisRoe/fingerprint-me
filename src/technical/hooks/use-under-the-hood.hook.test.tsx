import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useUnderTheHood } from "@/technical/hooks/use-under-the-hood.hook";
import { createTestProviders } from "@/test/render.utils";

function renderUnderTheHood(language: "en" | "de" | "es" = "en") {
  const { wrapper } = createTestProviders({ language });
  return renderHook(() => useUnderTheHood(), { wrapper });
}

describe("useUnderTheHood", () => {
  it("explains the pipeline first and the security model last", () => {
    const { items } = renderUnderTheHood().result.current;

    expect(items[0]).toMatchObject({ id: "pipeline", title: "Reading the signals" });
    expect(items.at(-1)).toMatchObject({ id: "security", title: "Security model" });
    for (const item of items) expect(item.text).not.toBe("");
  });

  it("is translated", () => {
    const { items } = renderUnderTheHood("es").result.current;

    expect(items[0]?.title).toBe("Leer las señales");
  });
});
