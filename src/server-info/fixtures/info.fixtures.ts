import type { InfoResponse } from "@/shared/types/api.types";

/** What `/api/info` returns for a Chrome visitor on a German home line (Free plan, no Bot Management). */
export const INFO_GERMAN_HOME_LINE: InfoResponse = {
  ip: {
    address: "2003:e1:5f2a:1200::1",
    version: 6,
    prefix64: "2003:e1:5f2a:1200::/64",
    reverseDns: "p200300e15f2a1200.dip0.t-ipconnect.de",
  },
  location: {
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
  },
  network: {
    asn: 3320,
    asOrganization: "Deutsche Telekom AG",
    isHostingAsn: false,
    colo: "FRA",
    clientTcpRtt: null,
    clientQuicRtt: 18,
  },
  connection: {
    httpProtocol: "HTTP/3",
    tlsVersion: "TLSv1.3",
    tlsCipher: "AEAD-AES128-GCM-SHA256",
    tlsClientHelloLength: 1793,
    tlsClientCiphersSha1: "kXrN3VEKDdzz2cPKTQaKzpxVTxQ=",
    tlsClientExtensionsSha1: "1eY97BUYYO8vDaTfHQywB1pcNdM=",
    tlsClientExtensionsSha1Le: "u4wtEMFQBY18l3BzHAvORm+KGRw=",
  },
  clientHints: {
    brands: '"Google Chrome";v="143", "Chromium";v="143", "Not A(Brand";v="24"',
    mobile: "?0",
    platform: '"macOS"',
    platformVersion: null,
    fullVersionList: null,
    architecture: null,
    bitness: null,
    model: null,
    formFactors: null,
  },
  headers: [
    ["accept-language", "de-DE,de;q=0.9,en;q=0.8"],
    [
      "user-agent",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/143.0.0.0 Safari/537.36",
    ],
  ],
  botManagement: null,
};
