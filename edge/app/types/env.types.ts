/** Bindings the worker receives from `wrangler.jsonc`. */
export interface Env {
  /** The static app (`dist/`), for requests that are not API calls. */
  ASSETS: Fetcher;
}
