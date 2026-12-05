import { lookupPtr, parseHostname } from "@edge/reverse-dns/clients/doh.client";
import { describe, expect, it, vi } from "vitest";

const PTR_NAME = "1.1.1.1.in-addr.arpa";

/** A fake `fetch` answering every request with `body` as JSON. */
function answering(body: unknown, init: ResponseInit = {}) {
  return vi.fn(async (_request: Request) => Response.json(body, init));
}

describe("lookupPtr", () => {
  it("returns the host name of a PTR answer", async () => {
    const fetchFunction = answering({
      Status: 0,
      Answer: [{ name: PTR_NAME, type: 12, TTL: 300, data: "one.one.one.one." }],
    });

    await expect(lookupPtr(PTR_NAME, fetchFunction)).resolves.toBe("one.one.one.one");
  });

  it("asks only Cloudflare's DoH endpoint, for a PTR record of the given name", async () => {
    const fetchFunction = answering({ Status: 0, Answer: [] });

    await lookupPtr(PTR_NAME, fetchFunction);

    const request = fetchFunction.mock.calls[0]?.[0];
    const url = new URL(request?.url ?? "");
    expect(url.origin + url.pathname).toBe("https://cloudflare-dns.com/dns-query");
    expect(url.searchParams.get("name")).toBe(PTR_NAME);
    expect(url.searchParams.get("type")).toBe("PTR");
    expect(request?.headers.get("accept")).toBe("application/dns-json");
    expect(request?.signal).toBeDefined();
  });

  it("skips records that are not PTR and invalid host names", async () => {
    const fetchFunction = answering({
      Status: 0,
      Answer: [
        { type: 5, data: "alias.example." },
        { type: 12, data: "<script>alert(1)</script>" },
        { type: 12, data: "host.example.net." },
      ],
    });

    await expect(lookupPtr(PTR_NAME, fetchFunction)).resolves.toBe("host.example.net");
  });

  it.each([
    ["no reverse entry (NXDOMAIN)", answering({ Status: 3 })],
    ["an empty answer", answering({ Status: 0, Answer: [] })],
    ["a missing answer list", answering({ Status: 0 })],
    ["an answer that is not a list", answering({ Status: 0, Answer: "one.one.one.one" })],
    ["only non-PTR records", answering({ Status: 0, Answer: [{ type: 1, data: "1.1.1.1" }] })],
    ["a JSON null body", answering(null)],
    ["a server error", answering({ Status: 0 }, { status: 502 })],
    [
      "malformed JSON",
      vi.fn(async () => new Response("{not json", { headers: { "content-type": "text/plain" } })),
    ],
    [
      "a network failure",
      vi.fn(async () => {
        throw new TypeError("network down");
      }),
    ],
    [
      "a timeout",
      vi.fn(async () => {
        throw new DOMException("The operation timed out.", "TimeoutError");
      }),
    ],
  ])("returns null for %s", async (_, fetchFunction) => {
    await expect(lookupPtr(PTR_NAME, fetchFunction)).resolves.toBeNull();
  });
});

describe("parseHostname", () => {
  it.each([
    ["one.one.one.one.", "one.one.one.one"],
    ["P5B0A1C2D.DIP0.T-IPCONNECT.DE.", "p5b0a1c2d.dip0.t-ipconnect.de"],
    ["localhost", "localhost"],
  ])("accepts %s as %s", (data, expected) => {
    expect(parseHostname(data)).toBe(expected);
  });

  it.each([
    ["a number", 42],
    ["null", null],
    ["an empty string", ""],
    ["a lone dot", "."],
    ["an empty label", "a..b"],
    ["a label starting with a hyphen", "-a.example"],
    ["a label ending with a hyphen", "a-.example"],
    ["a label over 63 characters", `${"a".repeat(64)}.example`],
    ["a name over 253 characters", `${"a".repeat(60)}.`.repeat(5)],
    ["markup", "<b>host</b>.example"],
    ["spaces", "host name.example"],
    ["an underscore", "_dmarc.example"],
    ["unicode", "bücher.example"],
  ])("rejects %s", (_, data) => {
    expect(parseHostname(data)).toBeNull();
  });
});
