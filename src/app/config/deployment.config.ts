/** Domain the production app is served on (Cloudflare custom domain, see `wrangler.jsonc`). */
export const PRODUCTION_DOMAIN = "fingerprint-me.mnrv.cc";

/**
 * Content Security Policy of the production build. Nothing is allowed unless listed, and what is
 * listed is same-origin: the app loads no external scripts, fonts or assets, starts no worker, and every script URL handed to a DOM sink must pass the Trusted
 * Types policy in `src/app/trusted-types.ts`.
 * The build puts it into `index.html` as a meta tag (dev excluded: the dev server injects inline
 * scripts for hot reloading); Cloudflare sends it as a header too (`public/_headers`), where it
 * additionally gets `frame-ancestors 'none'`, which a meta tag cannot carry. Keep both in sync.
 */
export const CONTENT_SECURITY_POLICY_DIRECTIVES = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'none'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "require-trusted-types-for 'script'",
  "trusted-types default",
] as const;

/**
 * Browser features no script on the page may use, not even an injected one: `public/_headers` sends each
 * as `feature=()` in `Permissions-Policy`. Keep both in sync.
 *
 * Leave out every feature whose block would change what a signal reads, such as `encrypted-media`,
 * `midi`, `local-fonts` or `ch-ua-*`: see ADR 0014 before adding one. Browsers skip names they don't know.
 *
 * @see https://developer.mozilla.org/docs/Web/HTTP/Reference/Headers/Permissions-Policy
 */
export const BLOCKED_BROWSER_FEATURES = [
  "accelerometer",
  "aria-notify",
  "autoplay",
  "bluetooth",
  "camera",
  "captured-surface-control",
  "compute-pressure",
  "deferred-fetch",
  "deferred-fetch-minimal",
  "digital-credentials-create",
  "digital-credentials-get",
  "display-capture",
  "focus-without-user-activation",
  "fullscreen",
  "gamepad",
  "geolocation",
  "gyroscope",
  "hid",
  "identity-credentials-get",
  "idle-detection",
  "language-detector",
  "language-model",
  "local-network",
  "local-network-access",
  "loopback-network",
  "magnetometer",
  "media-playback-while-not-visible",
  "microphone",
  "on-device-speech-recognition",
  "otp-credentials",
  "payment",
  "picture-in-picture",
  "private-state-token-issuance",
  "private-state-token-redemption",
  "publickey-credentials-create",
  "publickey-credentials-get",
  "serial",
  "speaker-selection",
  "summarizer",
  "sync-xhr",
  "translator",
  "unload",
  "usb",
  "web-app-installation",
  "xr-spatial-tracking",
] as const;
