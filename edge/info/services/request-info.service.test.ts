import { CF_BOT_MANAGEMENT, CF_GERMAN_HOME_LINE } from "@edge/info/fixtures/cf.fixtures";
import { buildRequestInfo } from "@edge/info/services/request-info.service";
import { describe, expect, it } from "vitest";

/** A request to `/api/info` carrying `headers`. */
function requestWith(headers: Record<string, string>): Request {
  return new Request("https://fingerprint-me.mnrv.cc/api/info", { headers });
}

const CHROME_HEADERS = {
  "cf-connecting-ip": "2003:e1:5f2a:9b00::1",
  "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/143.0.0.0 Safari/537.36",
  "accept-language": "de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7",
  "sec-ch-ua": '"Chromium";v="143", "Google Chrome";v="143", "Not.A/Brand";v="99"',
  "sec-ch-ua-mobile": "?0",
  "sec-ch-ua-platform": '"macOS"',
  "sec-ch-ua-platform-version": '"15.2.0"',
  "sec-ch-ua-arch": '"arm"',
  "sec-ch-ua-bitness": '"64"',
  "sec-ch-ua-model": '""',
  "sec-ch-ua-full-version-list": '"Google Chrome";v="143.0.7499.40"',
  "sec-ch-ua-form-factors": '"Desktop"',
  "sec-gpc": "1",
};

describe("buildRequestInfo", () => {
  it("reports the IP address, its version and reverse DNS", () => {
    const info = buildRequestInfo(
      requestWith(CHROME_HEADERS),
      CF_GERMAN_HOME_LINE,
      "p5b.dip0.t-ipconnect.de",
    );

    expect(info.ip).toEqual({
      address: "2003:e1:5f2a:9b00::1",
      version: 6,
      prefix64: "2003:e1:5f2a:9b00::/64",
      reverseDns: "p5b.dip0.t-ipconnect.de",
    });
  });

  it("recognises an IPv4 visitor", () => {
    const info = buildRequestInfo(requestWith({ "cf-connecting-ip": "192.0.2.10" }), {}, null);

    expect(info.ip).toEqual({
      address: "192.0.2.10",
      version: 4,
      prefix64: null,
      reverseDns: null,
    });
  });

  it("reports the IP-based location with numbers and flags converted", () => {
    const info = buildRequestInfo(requestWith(CHROME_HEADERS), CF_GERMAN_HOME_LINE, null);

    expect(info.location).toEqual({
      continent: "EU",
      country: "DE",
      isEuCountry: true,
      region: "Berlin",
      regionCode: "BE",
      city: "Berlin",
      postalCode: "10115",
      metroCode: null,
      latitude: 52.52,
      longitude: 13.405,
      timezone: "Europe/Berlin",
    });
  });

  it("reports the network, data centre and round-trip times", () => {
    const info = buildRequestInfo(requestWith(CHROME_HEADERS), CF_GERMAN_HOME_LINE, null);

    expect(info.network).toEqual({
      asn: 3320,
      asOrganization: "Deutsche Telekom AG",
      isHostingAsn: false,
      colo: "FRA",
      clientTcpRtt: 0,
      clientQuicRtt: 18,
    });
  });

  it.each([
    [16509, true],
    [24940, true],
    [3320, false],
  ])("flags ASN %i as hosting: %s", (asn, expected) => {
    const info = buildRequestInfo(requestWith({}), { asn }, null);

    expect(info.network.isHostingAsn).toBe(expected);
  });

  it("reports the HTTP and TLS details but not the per-connection TLS random", () => {
    const info = buildRequestInfo(requestWith(CHROME_HEADERS), CF_GERMAN_HOME_LINE, null);

    expect(info.connection).toEqual({
      httpProtocol: "HTTP/3",
      tlsVersion: "TLSv1.3",
      tlsCipher: "AEAD-AES128-GCM-SHA256",
      tlsClientHelloLength: 1793,
      tlsClientCiphersSha1: "kXrN3VEKDdzz2cPKTQaKzpxVTxQ=",
      tlsClientExtensionsSha1: "1eY97BUYYO8vDaTfHQywB1pcNdM=",
      tlsClientExtensionsSha1Le: "u4wtEMFQBY18l3BzHAvORm+KGRw=",
    });
    expect(JSON.stringify(info)).not.toContain(String(CF_GERMAN_HOME_LINE.tlsClientRandom));
  });

  it("reports the client hints", () => {
    const info = buildRequestInfo(requestWith(CHROME_HEADERS), CF_GERMAN_HOME_LINE, null);

    expect(info.clientHints).toEqual({
      brands: CHROME_HEADERS["sec-ch-ua"],
      mobile: "?0",
      platform: '"macOS"',
      platformVersion: '"15.2.0"',
      fullVersionList: '"Google Chrome";v="143.0.7499.40"',
      architecture: '"arm"',
      bitness: '"64"',
      model: '""',
      formFactors: '"Desktop"',
    });
  });

  it("echoes the headers sorted by name", () => {
    const info = buildRequestInfo(
      requestWith({ "user-agent": "UA", accept: "*/*", "sec-gpc": "1" }),
      {},
      null,
    );

    expect(info.headers).toEqual([
      ["accept", "*/*"],
      ["sec-gpc", "1"],
      ["user-agent", "UA"],
    ]);
  });

  it("never echoes credentials or Cloudflare Access tokens", () => {
    const info = buildRequestInfo(
      requestWith({
        cookie: "session=secret",
        authorization: "Bearer secret",
        "proxy-authorization": "Basic secret",
        "cf-access-jwt-assertion": "secret",
        "cf-access-client-secret": "secret",
        accept: "*/*",
      }),
      {},
      null,
    );

    expect(info.headers).toEqual([["accept", "*/*"]]);
    expect(JSON.stringify(info)).not.toContain("secret");
  });

  it("caps the number of echoed headers and the length of each value", () => {
    const many = Object.fromEntries(
      Array.from({ length: 150 }, (_, index) => [`x-test-${String(index).padStart(3, "0")}`, "v"]),
    );
    const info = buildRequestInfo(
      requestWith({ ...many, "x-zz-long": "a".repeat(5000) }),
      {},
      null,
    );

    expect(info.headers).toHaveLength(100);
    const long = buildRequestInfo(requestWith({ "x-long": "a".repeat(5000) }), {}, null);
    expect(long.headers[0]?.[1]).toHaveLength(2049);
    expect(long.headers[0]?.[1].endsWith("…")).toBe(true);
  });

  it("reports Bot Management only where Cloudflare provides it", () => {
    const free = buildRequestInfo(requestWith({}), CF_GERMAN_HOME_LINE, null);
    const enterprise = buildRequestInfo(
      requestWith({}),
      { ...CF_GERMAN_HOME_LINE, botManagement: CF_BOT_MANAGEMENT },
      null,
    );

    expect(free.botManagement).toBeNull();
    expect(enterprise.botManagement).toEqual({
      score: 87,
      verifiedBot: false,
      ja3Hash: "773906b0efdefa24a7f2b8eb6985bf37",
      ja4: "t13d1516h2_8daaf6152771_02713d6af862",
    });
  });

  it("answers with nulls outside Cloudflare, where there is no cf object", () => {
    const info = buildRequestInfo(requestWith({}), undefined, null);

    expect(info.ip).toEqual({ address: null, version: null, prefix64: null, reverseDns: null });
    expect(Object.values(info.location).every((value) => value === null)).toBe(true);
    expect(Object.values(info.network).every((value) => value === null)).toBe(true);
    expect(Object.values(info.connection).every((value) => value === null)).toBe(true);
    expect(info.botManagement).toBeNull();
  });

  it.each([
    ["an object as text", { country: { evil: true } }],
    ["a number as text", { city: 42 }],
    ["an empty string", { city: "" }],
    ["NaN as a number", { latitude: "not a number", asn: Number.NaN }],
    ["Infinity", { clientTcpRtt: Number.POSITIVE_INFINITY }],
    ["an unknown flag value", { isEUCountry: "yes" }],
    ["Bot Management that is not an object", { botManagement: "on" }],
  ])("turns %s into null instead of failing", (_, cf) => {
    const info = buildRequestInfo(requestWith({}), cf, null);

    expect(JSON.stringify(info)).not.toMatch(/evil|NaN|Infinity|"yes"|"on"/);
  });

  it("does not trust a connecting IP header that is not an IP address", () => {
    const info = buildRequestInfo(requestWith({ "cf-connecting-ip": "<script>" }), {}, null);

    expect(info.ip).toEqual({ address: null, version: null, prefix64: null, reverseDns: null });
  });
});
