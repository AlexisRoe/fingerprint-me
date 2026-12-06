import { afterEach, describe, expect, it, vi } from "vitest";
import {
  collectWebRtc,
  type PeerConnectionConstructor,
  type PeerConnectionLike,
} from "@/signals/webrtc/services/webrtc-signal.service";

/** Configurations the fake connections were created with, and whether they were closed. */
const created: Array<{ configuration: RTCConfiguration; closed: boolean }> = [];

/** A fake peer connection that emits `lines` (then the end, unless `endless`) once gathering starts. */
function fakeConnection(lines: string[], options: { endless?: boolean; fail?: boolean } = {}) {
  return class implements PeerConnectionLike {
    onicecandidate: PeerConnectionLike["onicecandidate"] = null;
    record: { configuration: RTCConfiguration; closed: boolean };
    constructor(configuration: RTCConfiguration) {
      this.record = { configuration, closed: false };
      created.push(this.record);
    }
    createDataChannel() {
      return {};
    }
    async createOffer() {
      if (options.fail) throw new DOMException("no", "OperationError");
      return { type: "offer" as const, sdp: "" };
    }
    async setLocalDescription() {
      queueMicrotask(() => {
        for (const candidate of lines) this.onicecandidate?.({ candidate: { candidate } });
        if (!options.endless) this.onicecandidate?.({ candidate: null });
      });
    }
    close() {
      this.record.closed = true;
    }
  } satisfies PeerConnectionConstructor;
}

const HOST_MDNS = "candidate:1 1 udp 2122260223 4b6f-1234.local 54321 typ host generation 0";
const HOST_LAN = "candidate:2 1 udp 2122260223 192.168.1.20 54322 typ host generation 0";
const SRFLX = "candidate:3 1 udp 1686052607 203.0.113.7 54321 typ srflx raddr 0.0.0.0 rport 0";

afterEach(() => {
  created.length = 0;
  vi.useRealTimers();
});

describe("collectWebRtc", () => {
  it("asks Cloudflare's STUN server and reports the public address, then closes", async () => {
    const reading = await collectWebRtc({
      RTCPeerConnection: fakeConnection([HOST_MDNS, SRFLX, SRFLX]),
    });

    expect(reading).toEqual({
      status: "ok",
      value: { publicAddresses: ["203.0.113.7"], localAddresses: [], mdnsHidden: true },
      summary: { key: "webrtcPublic", params: { address: "203.0.113.7" } },
    });
    expect(created[0]?.configuration).toEqual({
      iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }],
    });
    expect(created[0]?.closed).toBe(true);
  });

  it("reports local network addresses the browser does not hide", async () => {
    const reading = await collectWebRtc({ RTCPeerConnection: fakeConnection([HOST_LAN]) });

    expect(reading).toMatchObject({
      value: { publicAddresses: [], localAddresses: ["192.168.1.20"], mdnsHidden: false },
      summary: { key: "webrtcNone" },
    });
  });

  it("ignores malformed candidate lines", async () => {
    const reading = await collectWebRtc({
      RTCPeerConnection: fakeConnection(["", "candidate:x", "candidate:1 1 udp 1 <script> 1 typ"]),
    });

    expect(reading).toMatchObject({ value: { publicAddresses: [], localAddresses: [] } });
  });

  it("stops waiting after the timeout and closes the connection", async () => {
    vi.useFakeTimers();
    const pending = collectWebRtc(
      { RTCPeerConnection: fakeConnection([SRFLX], { endless: true }) },
      2000,
    );

    await vi.advanceTimersByTimeAsync(2000);

    expect(await pending).toMatchObject({
      status: "ok",
      value: { publicAddresses: ["203.0.113.7"] },
    });
    expect(created[0]?.closed).toBe(true);
  });

  it("fails, closing the connection, when the offer cannot be made", async () => {
    const reading = await collectWebRtc({ RTCPeerConnection: fakeConnection([], { fail: true }) });

    expect(reading).toEqual({ status: "failed" });
    expect(created[0]?.closed).toBe(true);
  });

  it("is unsupported without WebRTC", async () => {
    await expect(collectWebRtc({})).resolves.toEqual({ status: "unsupported" });
  });
});
