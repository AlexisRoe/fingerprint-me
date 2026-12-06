import { WEBRTC_GATHER_TIMEOUT_MS } from "@/app/config/fingerprint.config";
import type { SignalReading } from "@/signals/types/signal.types";
import { STUN_SERVER_URL, WEBRTC_CHANNEL_LABEL } from "@/signals/webrtc/constants/webrtc.constants";

/** One gathered ICE candidate. */
export interface IceCandidateLike {
  /** The candidate line, e.g. `"candidate:3 1 udp 1686052607 203.0.113.7 54321 typ srflx …"`. */
  candidate: string;
}

/** An ICE candidate event: a candidate, or `null` once gathering is complete. */
export interface IceCandidateEventLike {
  /** The candidate; `null` marks the end of gathering. */
  candidate: IceCandidateLike | null;
}

/** The parts of an `RTCPeerConnection` the signal uses. */
export interface PeerConnectionLike {
  /** Called for every gathered candidate. */
  onicecandidate: ((event: IceCandidateEventLike) => void) | null;
  /** Creates a data channel, which makes the browser gather candidates. */
  createDataChannel: (label: string) => unknown;
  /** Creates the connection offer. */
  createOffer: () => Promise<RTCSessionDescriptionInit>;
  /** Starts gathering. */
  setLocalDescription: (description: RTCSessionDescriptionInit) => Promise<void>;
  /** Ends the connection attempt. */
  close: () => void;
}

/** A peer connection constructor. */
export type PeerConnectionConstructor = new (configuration: RTCConfiguration) => PeerConnectionLike;

/** The browser globals the WebRTC signal uses. */
export interface WebRtcSource {
  /** Missing where WebRTC is switched off. */
  RTCPeerConnection?: PeerConnectionConstructor;
}

/** Address and type of a candidate line (`candidate:… <address> <port> typ <type> …`). */
function parseCandidate(line: string): { address: string; type: string } | null {
  const parts = line.split(" ");
  const typeIndex = parts.indexOf("typ");
  const address = parts[4];
  const type = typeIndex > 0 ? parts[typeIndex + 1] : undefined;
  return address && type ? { address, type } : null;
}

/** Gathers candidate lines until gathering completes or `timeoutMs` passes. */
async function gather(Connection: PeerConnectionConstructor, timeoutMs: number): Promise<string[]> {
  const connection = new Connection({ iceServers: [{ urls: STUN_SERVER_URL }] });
  const lines: string[] = [];
  try {
    const done = new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, timeoutMs);
      connection.onicecandidate = (event) => {
        if (event.candidate) {
          lines.push(event.candidate.candidate);
        } else {
          clearTimeout(timer);
          resolve();
        }
      };
    });
    connection.createDataChannel(WEBRTC_CHANNEL_LABEL);
    await connection.setLocalDescription(await connection.createOffer());
    await done;
    return lines;
  } finally {
    connection.close();
  }
}

/**
 * Asks Cloudflare's public STUN server, as a video call would, which address the connection has, and
 * collects the addresses the browser offers. Behind a badly set up VPN this reveals the real public
 * address; a local network address (instead of a random `.local` name) is a leak too. No call is made
 * and nothing is sent besides the STUN request. The card shows the public address or "no address
 * revealed". `unsupported` without WebRTC, `failed` when it throws.
 *
 * @param timeoutMs Longest to wait for candidates, in milliseconds.
 * @example
 * await collectWebRtc(); // summary "203.0.113.7 seen via STUN"
 */
export async function collectWebRtc(
  source: WebRtcSource = globalThis as unknown as WebRtcSource,
  timeoutMs = WEBRTC_GATHER_TIMEOUT_MS,
): Promise<SignalReading> {
  const Connection = source.RTCPeerConnection;
  if (!Connection) return { status: "unsupported" };

  let lines: string[];
  try {
    lines = await gather(Connection, timeoutMs);
  } catch {
    return { status: "failed" };
  }
  const candidates = lines.flatMap((line) => parseCandidate(line) ?? []);
  const unique = (values: string[]) => [...new Set(values)].sort();
  const publicAddresses = unique(
    candidates.filter((c) => c.type === "srflx" || c.type === "prflx").map((c) => c.address),
  );
  const hosts = candidates.filter((c) => c.type === "host");
  const localAddresses = unique(
    hosts.filter((c) => !c.address.endsWith(".local")).map((c) => c.address),
  );
  const [first] = publicAddresses;

  return {
    status: "ok",
    value: {
      publicAddresses,
      localAddresses,
      mdnsHidden: hosts.some((c) => c.address.endsWith(".local")),
    },
    summary: first ? { key: "webrtcPublic", params: { address: first } } : { key: "webrtcNone" },
  };
}
