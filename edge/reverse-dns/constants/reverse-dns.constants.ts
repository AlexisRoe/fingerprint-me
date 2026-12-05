/**
 * Cloudflare's DNS-over-HTTPS JSON endpoint, the only host the worker ever sends a request to.
 * @see https://developers.cloudflare.com/1.1.1.1/encryption/dns-over-https/make-api-requests/dns-json/
 */
export const DOH_ENDPOINT = "https://cloudflare-dns.com/dns-query";

/** How long a reverse lookup may take before the visitor's info is sent without it, in milliseconds. */
export const DOH_TIMEOUT_MS = 1500;

/** DNS record type number of a PTR (reverse lookup) record. */
export const DNS_TYPE_PTR = 12;

/** DNS response code for a successful query (`NOERROR`). */
export const DNS_STATUS_OK = 0;

/** Longest valid DNS host name, in characters (RFC 1035), without the trailing dot. */
export const MAX_HOSTNAME_LENGTH = 253;
