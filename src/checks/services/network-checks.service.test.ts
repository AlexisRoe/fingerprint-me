import { describe, expect, it } from "vitest";
import { RTT_GAP_THRESHOLD_MS } from "@/checks/constants/checks.constants";
import { checkInput } from "@/checks/fixtures/check-input.fixtures";
import {
  checkCountryLanguage,
  checkHostingNetwork,
  checkRttGap,
  checkTimezone,
  checkWebRtcLeak,
} from "@/checks/services/network-checks.service";

const UNKNOWN = { outcome: "unknown", message: "notEnoughData" };

describe("checkWebRtcLeak", () => {
  it("is consistent when WebRTC shows the server's address, however it is written", () => {
    expect(checkWebRtcLeak(checkInput())).toEqual({
      outcome: "consistent",
      message: "webrtcSame",
      params: { address: "2003:e1:5f2a:1200::1" },
    });
  });

  it("finds a VPN leaking another address of the same IP version", () => {
    const input = checkInput({
      results: { webrtc: { publicAddresses: ["2a02:8070::5"] } },
      serverInfo: (info) => {
        info.ip.address = "2a0b:f4c0::1";
      },
    });

    expect(checkWebRtcLeak(input)).toEqual({
      outcome: "mismatch",
      message: "webrtcDifferent",
      params: { webrtc: "2a02:8070::5", address: "2a0b:f4c0::1" },
    });
  });

  it("does not compare an IPv4 STUN answer with an IPv6 connection", () => {
    const input = checkInput({ results: { webrtc: { publicAddresses: ["192.0.2.10"] } } });

    expect(checkWebRtcLeak(input)).toEqual({
      outcome: "info",
      message: "webrtcOtherVersion",
      params: { webrtcVersion: 4, httpVersion: 6 },
    });
  });

  it("is consistent when WebRTC reveals no public address", () => {
    const input = checkInput({ results: { webrtc: { publicAddresses: [] } } });

    expect(checkWebRtcLeak(input)).toMatchObject({
      outcome: "consistent",
      message: "webrtcHidden",
    });
  });

  it("ignores addresses that are not IP addresses", () => {
    const input = checkInput({
      results: { webrtc: { publicAddresses: ["<img src=x>", "abc.local"] } },
    });

    expect(checkWebRtcLeak(input)).toMatchObject({ message: "webrtcHidden" });
  });

  it.each([["::1"], ["127.0.0.1"], ["192.168.1.20"], ["10.0.0.5"], ["fd00::1"]])(
    "cannot compare when the server saw only the local address %s (local development)",
    (address) => {
      const input = checkInput({ serverInfo: (info) => (info.ip.address = address) });

      expect(checkWebRtcLeak(input)).toEqual(UNKNOWN);
    },
  );

  it.each([
    ["without a server answer", checkInput({ serverInfo: (info) => (info.ip.address = null) })],
    ["without a WebRTC reading", checkInput({ results: { webrtc: null } })],
    [
      "with a malformed WebRTC value",
      checkInput({ results: { webrtc: { publicAddresses: [1] } } }),
    ],
    ["when the server could not be asked", { ...checkInput(), serverInfo: null }],
  ])("cannot compare %s", (_, input) => {
    expect(checkWebRtcLeak(input)).toEqual(UNKNOWN);
  });
});

describe("checkTimezone", () => {
  it("is consistent when the clock and the address share a time zone", () => {
    expect(checkTimezone(checkInput())).toEqual({
      outcome: "consistent",
      message: "timezoneSame",
      params: { browser: "Europe/Berlin", ip: "Europe/Berlin" },
    });
  });

  it("treats different zones with the same offset as consistent", () => {
    const input = checkInput({ serverInfo: (info) => (info.location.timezone = "Europe/Paris") });

    expect(checkTimezone(input).outcome).toBe("consistent");
  });

  it("finds a clock in Berlin behind an address in New York", () => {
    const input = checkInput({
      serverInfo: (info) => (info.location.timezone = "America/New_York"),
    });

    expect(checkTimezone(input)).toEqual({
      outcome: "mismatch",
      message: "timezoneDifferent",
      params: {
        browser: "Europe/Berlin",
        browserOffset: "+01:00",
        ip: "America/New_York",
        ipOffset: "-05:00",
      },
    });
  });

  it.each([
    [
      "without the address's zone",
      checkInput({ serverInfo: (info) => (info.location.timezone = null) }),
    ],
    ["without the clock's zone", checkInput({ results: { timezone: { timeZone: null } } })],
    [
      "with an unknown zone name",
      checkInput({ serverInfo: (info) => (info.location.timezone = "Mars/Base") }),
    ],
  ])("cannot compare %s", (_, input) => {
    expect(checkTimezone(input)).toEqual(UNKNOWN);
  });
});

describe("checkHostingNetwork", () => {
  it("is consistent on a home network", () => {
    expect(checkHostingNetwork(checkInput())).toEqual({
      outcome: "consistent",
      message: "hostingNo",
      params: { organisation: "Deutsche Telekom AG" },
    });
  });

  it("flags a data-centre network", () => {
    const input = checkInput({
      serverInfo: (info) => {
        info.network.isHostingAsn = true;
        info.network.asOrganization = null;
        info.network.asn = 9009;
      },
    });

    expect(checkHostingNetwork(input)).toEqual({
      outcome: "mismatch",
      message: "hostingYes",
      params: { organisation: "AS9009" },
    });
  });

  it("cannot judge an unknown network", () => {
    const input = checkInput({ serverInfo: (info) => (info.network.isHostingAsn = null) });

    expect(checkHostingNetwork(input)).toEqual(UNKNOWN);
  });
});

describe("checkCountryLanguage", () => {
  it("is consistent when a language names the address's country", () => {
    expect(checkCountryLanguage(checkInput())).toEqual({
      outcome: "consistent",
      message: "countrySame",
      params: { country: "DE" },
    });
  });

  it("gives only a hint for a traveller", () => {
    const input = checkInput({
      results: { languages: ["en-US", "es-419", "en-GB", "zh-Hant-TW"] },
    });

    expect(checkCountryLanguage(input)).toEqual({
      outcome: "info",
      message: "countryDifferent",
      params: { country: "DE", regions: "US, GB, TW" },
    });
  });

  it("gives only a hint when no language names a region", () => {
    const input = checkInput({ results: { languages: ["de", "en"] } });

    expect(checkCountryLanguage(input)).toMatchObject({
      outcome: "info",
      message: "countryNoRegion",
    });
  });

  it.each([
    ["without a country", checkInput({ serverInfo: (info) => (info.location.country = null) })],
    ["without languages", checkInput({ results: { languages: [] } })],
    ["with malformed languages", checkInput({ results: { languages: "de-DE" } })],
  ])("cannot compare %s", (_, input) => {
    expect(checkCountryLanguage(input)).toEqual(UNKNOWN);
  });
});

describe("checkRttGap", () => {
  it("is consistent when the page waits about as long as Cloudflare's round trip", () => {
    expect(checkRttGap(checkInput())).toEqual({
      outcome: "consistent",
      message: "rttClose",
      params: { edge: 24, browser: 31 },
    });
  });

  it.each([
    ["at the threshold", 24 + RTT_GAP_THRESHOLD_MS, "consistent"],
    ["one millisecond above it", 24 + RTT_GAP_THRESHOLD_MS + 1, "info"],
    ["far above it (a proxy far away)", 400, "info"],
    ["below Cloudflare's own round trip", 10, "consistent"],
  ])("rates a page wait %s", (_, browserRtt, outcome) => {
    const input = checkInput({
      results: { rtt: { rtt: 24, colo: "FRA", transport: "tcp", browserRtt } },
    });

    expect(checkRttGap(input)).toMatchObject({ outcome });
  });

  it("names both round trips when there is a gap", () => {
    const input = checkInput({
      results: { rtt: { rtt: 24, colo: "FRA", transport: "tcp", browserRtt: 180 } },
    });

    expect(checkRttGap(input)).toEqual({
      outcome: "info",
      message: "rttGap",
      params: { edge: 24, browser: 180 },
    });
  });

  it.each([
    ["the page could not time the request", { rtt: 24, browserRtt: null }],
    ["Cloudflare measured no round trip", { rtt: null, browserRtt: 31 }],
    ["the values are not numbers", { rtt: "24", browserRtt: "31" }],
    ["a value is negative", { rtt: 24, browserRtt: -5 }],
  ])("cannot tell when %s", (_, rtt) => {
    expect(checkRttGap(checkInput({ results: { rtt } as never }))).toEqual({
      outcome: "unknown",
      message: "notEnoughData",
    });
  });
});
