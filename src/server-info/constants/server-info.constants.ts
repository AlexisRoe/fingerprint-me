/** Path of the edge worker's endpoint that echoes what the server sees about a request. */
export const INFO_ENDPOINT = "/api/info";

/** Largest `/api/info` body the page accepts, in characters; anything bigger is rejected unread. */
export const MAX_INFO_BODY_LENGTH = 256 * 1024;

/** Longest text field accepted from `/api/info` (header values are capped at 2048 by the worker). */
export const MAX_INFO_TEXT_LENGTH = 2048;

/** Most request headers accepted from `/api/info` (the worker echoes at most 100). */
export const MAX_INFO_HEADERS = 100;

/** An IPv6 /64 prefix as the worker writes it, e.g. `"2003:e1:5f2a:9b00::/64"`. */
export const PREFIX_64_PATTERN = /^[0-9a-f]{1,4}(?::[0-9a-f]{1,4}){3}::\/64$/;

/** Name of the worker's `Server-Timing` entry on `/api/info`: how long the worker itself took. */
export const EDGE_SERVER_TIMING_NAME = "edge";
