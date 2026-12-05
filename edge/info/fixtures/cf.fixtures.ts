import type { CfProperties } from "@edge/info/services/request-info.service";

/**
 * A realistic `request.cf` of a Chrome visitor on a German home line (Free plan: no Bot Management),
 * with field types as Cloudflare sends them (some numbers as strings, `isEUCountry` as `"1"`).
 */
export const CF_GERMAN_HOME_LINE: CfProperties = {
  asn: 3320,
  asOrganization: "Deutsche Telekom AG",
  colo: "FRA",
  continent: "EU",
  country: "DE",
  isEUCountry: "1",
  region: "Berlin",
  regionCode: "BE",
  city: "Berlin",
  postalCode: "10115",
  latitude: "52.52000",
  longitude: "13.40500",
  timezone: "Europe/Berlin",
  httpProtocol: "HTTP/3",
  clientTcpRtt: 0,
  clientQuicRtt: 18,
  tlsVersion: "TLSv1.3",
  tlsCipher: "AEAD-AES128-GCM-SHA256",
  tlsClientHelloLength: "1793",
  tlsClientCiphersSha1: "kXrN3VEKDdzz2cPKTQaKzpxVTxQ=",
  tlsClientExtensionsSha1: "1eY97BUYYO8vDaTfHQywB1pcNdM=",
  tlsClientExtensionsSha1Le: "u4wtEMFQBY18l3BzHAvORm+KGRw=",
  tlsClientRandom: "Hm4yVZ6kXbTKyFybV7yqYOEzrX1iuN5uIu8ofHeVzX4=",
};

/** Bot Management fields as an Enterprise zone receives them. */
export const CF_BOT_MANAGEMENT: CfProperties = {
  score: 87,
  verifiedBot: false,
  ja3Hash: "773906b0efdefa24a7f2b8eb6985bf37",
  ja4: "t13d1516h2_8daaf6152771_02713d6af862",
};
