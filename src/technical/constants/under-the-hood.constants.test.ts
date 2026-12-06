import { describe, expect, it } from "vitest";
import en from "@/i18n/locales/en.json";
import { UNDER_THE_HOOD_TOPICS } from "@/technical/constants/under-the-hood.constants";

/**
 * Every file the source links may point to, keyed by its path from the repository root with a
 * leading `/`. Lazy: the files are listed, never loaded.
 */
const REPOSITORY_FILES = new Set(
  Object.keys(
    import.meta.glob(["/src/**/*", "/edge/**/*", "/docs/**/*.md", "/public/_headers"], {
      query: "?raw",
    }),
  ),
);

describe("UNDER_THE_HOOD_TOPICS", () => {
  it("finds the repository's files to check against", () => {
    expect(REPOSITORY_FILES.has("/src/app/trusted-types.ts")).toBe(true);
    expect(REPOSITORY_FILES.has("/public/_headers")).toBe(true);
  });

  it.each(UNDER_THE_HOOD_TOPICS.flatMap((topic) => topic.sourcePaths))(
    "links an existing file: %s",
    (path) => {
      expect(REPOSITORY_FILES.has(`/${path}`)).toBe(true);
    },
  );

  it("never links a test, a secret store or an environment file", () => {
    for (const path of UNDER_THE_HOOD_TOPICS.flatMap((topic) => topic.sourcePaths)) {
      expect(path).not.toMatch(/\.test\.tsx?$|\.env|\.dev\.vars|secret/i);
    }
  });

  it("covers every topic that has texts, each once and with at least one file", () => {
    const ids = UNDER_THE_HOOD_TOPICS.map((topic) => topic.id);
    expect([...ids].sort()).toEqual(Object.keys(en.technical.underTheHood.items).sort());
    expect(new Set(ids).size).toBe(ids.length);
    for (const topic of UNDER_THE_HOOD_TOPICS) {
      expect(topic.sourcePaths.length).toBeGreaterThanOrEqual(1);
    }
  });
});
