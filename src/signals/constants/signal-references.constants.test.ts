import { describe, expect, it } from "vitest";
import {
  SIGNAL_REFERENCES,
  SPEC_REFERENCE_HOSTS,
} from "@/signals/constants/signal-references.constants";
import { SIGNAL_DEFINITIONS } from "@/signals/constants/signal-registry.constants";

/** Every reference of every signal, with its signal. */
const ALL_REFERENCES = Object.entries(SIGNAL_REFERENCES).flatMap(([id, references]) =>
  references.map((reference) => ({ id, ...reference })),
);

function isAllowedHost(host: string): boolean {
  return SPEC_REFERENCE_HOSTS.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
}

describe("SIGNAL_REFERENCES", () => {
  it.each(SIGNAL_DEFINITIONS.map((definition) => definition.id))(
    "links signal %s to at least one official specification",
    (id) => {
      expect(SIGNAL_REFERENCES[id].length).toBeGreaterThanOrEqual(1);
    },
  );

  it("covers exactly the signals the page reads", () => {
    expect(Object.keys(SIGNAL_REFERENCES).sort()).toEqual(
      SIGNAL_DEFINITIONS.map((definition) => definition.id).sort(),
    );
  });

  it.each(ALL_REFERENCES)(
    "links $id to $url over https on a standards body's host",
    (reference) => {
      const url = new URL(reference.url);
      expect(url.protocol).toBe("https:");
      expect(url.username).toBe("");
      expect(url.password).toBe("");
      expect(isAllowedHost(url.hostname)).toBe(true);
    },
  );

  it("gives every reference a title and a publisher", () => {
    for (const reference of ALL_REFERENCES) {
      expect(reference.title.trim()).not.toBe("");
      expect(reference.publisher.trim()).not.toBe("");
    }
  });

  it("does not list the same document twice for one signal", () => {
    for (const references of Object.values(SIGNAL_REFERENCES)) {
      const urls = references.map((reference) => reference.url);
      expect(new Set(urls).size).toBe(urls.length);
    }
  });

  it.each([
    ["the allowlisted host itself", "w3.org", true],
    ["a subdomain", "www.w3.org", true],
    ["a look-alike suffix", "evilw3.org", false],
    ["an unrelated host", "example.com", false],
    ["a host embedding an allowlisted name", "w3.org.evil.example", false],
  ])("host allowlist: %s", (_name, host, allowed) => {
    expect(isAllowedHost(host)).toBe(allowed);
  });
});
