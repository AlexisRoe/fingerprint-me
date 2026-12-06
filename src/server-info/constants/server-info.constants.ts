/** Path of the edge worker's endpoint that echoes what the server sees about a request. */
export const INFO_ENDPOINT = "/api/info";

/** Largest `/api/info` body the page accepts, in characters; anything bigger is rejected unread. */
export const MAX_INFO_BODY_LENGTH = 256 * 1024;

/** Longest text field accepted from `/api/info` (header values are capped at 2048 by the worker). */
export const MAX_INFO_TEXT_LENGTH = 2048;

/** Most request headers accepted from `/api/info` (the worker echoes at most 100). */
export const MAX_INFO_HEADERS = 100;
