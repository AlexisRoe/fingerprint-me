import {
  DNS_STATUS_OK,
  DNS_TYPE_PTR,
  DOH_ENDPOINT,
  DOH_TIMEOUT_MS,
  MAX_HOSTNAME_LENGTH,
} from "@edge/reverse-dns/constants/reverse-dns.constants";

/** A `fetch` implementation; injected so tests never reach the network. */
export type FetchFunction = (input: Request) => Promise<Response>;

/** One DNS label: letters, digits and inner hyphens, 1-63 characters. */
const LABEL = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/;

/**
 * Normalises a PTR record's data to a lowercase host name without the trailing dot, or `null` when
 * it is not a syntactically valid host name. DNS answers are untrusted: anyone controlling the
 * reverse zone of an IP chooses this text.
 */
export function parseHostname(data: unknown): string | null {
  if (typeof data !== "string") return null;
  const hostname = data.toLowerCase().replace(/\.$/, "");

  if (hostname.length === 0 || hostname.length > MAX_HOSTNAME_LENGTH) return null;
  return hostname.split(".").every((label) => LABEL.test(label)) ? hostname : null;
}

/** The parts of a DNS JSON answer this client reads. */
interface DnsJsonAnswer {
  /** DNS record type number, e.g. 12 for PTR. */
  type?: unknown;
  /** Record data; for PTR the host name with a trailing dot. */
  data?: unknown;
}

/** The parts of a DNS JSON response this client reads. */
interface DnsJsonResponse {
  /** DNS response code; 0 means success. */
  Status?: unknown;
  /** The answer records. */
  Answer?: unknown;
}

/**
 * Looks up the host name of a reverse DNS (PTR) query name through Cloudflare's DNS-over-HTTPS
 * resolver. Returns the first valid host name, or `null` when there is none, the lookup fails, the
 * resolver answers with an error or something malformed, or it takes longer than `DOH_TIMEOUT_MS`.
 * Never throws: reverse DNS is a nice-to-have and must not break the response it is part of.
 *
 * @param ptrName A query name built by `toPtrName`, never raw user input.
 * @param fetchFunction `fetch` to use; the global one by default.
 * @example
 * await lookupPtr("1.1.1.1.in-addr.arpa"); // "one.one.one.one"
 */
export async function lookupPtr(
  ptrName: string,
  fetchFunction: FetchFunction = (request) => fetch(request),
): Promise<string | null> {
  const url = new URL(DOH_ENDPOINT);
  url.searchParams.set("name", ptrName);
  url.searchParams.set("type", "PTR");

  try {
    const response = await fetchFunction(
      new Request(url, {
        headers: { accept: "application/dns-json" },
        signal: AbortSignal.timeout(DOH_TIMEOUT_MS),
      }),
    );
    if (!response.ok) return null;

    const body = (await response.json()) as DnsJsonResponse | null;
    if (body?.Status !== DNS_STATUS_OK || !Array.isArray(body.Answer)) return null;

    for (const answer of body.Answer as DnsJsonAnswer[]) {
      const hostname = answer?.type === DNS_TYPE_PTR ? parseHostname(answer.data) : null;
      if (hostname) return hostname;
    }
    return null;
  } catch {
    return null;
  }
}
