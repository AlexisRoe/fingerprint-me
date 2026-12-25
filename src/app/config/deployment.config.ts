/** Domain the production app is served on (Cloudflare custom domain, see `wrangler.jsonc`). */
export const PRODUCTION_DOMAIN = 'fingerprint-me.mnrv.cc'

/**
 * Which security headers the site sends. `minerva-ui-lib` owns their values (ADR 0016): the strictest profile, which
 * allows nothing from elsewhere, plus the one Trusted Types policy of `src/app/trusted-types.ts`. `vite.config.ts`
 * passes this on, and the build writes the headers to `dist/_headers` for Cloudflare.
 */
export const SECURITY_HEADER_OPTIONS = { profile: 'self-contained', trustedTypes: ['default'] } as const

/**
 * What single paths get on top of the security headers. Nothing under `/assets/` may be kept for long, because a missing
 * file answers with the index page.
 */
export const CLOUDFLARE_RULES = {
  // The client hints the server part shows. Chromium sends them only when asked.
  '/*': {
    'Accept-CH': 'Sec-CH-UA-Full-Version-List, Sec-CH-UA-Platform-Version, Sec-CH-UA-Arch, Sec-CH-UA-Bitness, Sec-CH-UA-Model, Sec-CH-UA-Form-Factors',
  },
  '/index.html': { 'Cache-Control': 'no-cache' },
  // Every reading has to load the hits again (ADR 0011).
  '/css-probe/*': { 'Cache-Control': 'no-store' },
} as const

/**
 * Browser features no script on the page may use, not even an injected one. The library sends the list; this copy is what
 * the app expects of it, so a library update that changes the list fails the tests.
 *
 * A feature whose block would change what a signal reads, such as `encrypted-media`, `midi`, `local-fonts` or `ch-ua-*`,
 * must never be on it: see ADR 0014. Browsers skip names they don't know.
 *
 * @see https://developer.mozilla.org/docs/Web/HTTP/Reference/Headers/Permissions-Policy
 */
export const BLOCKED_BROWSER_FEATURES = [
  'accelerometer',
  'aria-notify',
  'autoplay',
  'bluetooth',
  'camera',
  'captured-surface-control',
  'compute-pressure',
  'deferred-fetch',
  'deferred-fetch-minimal',
  'digital-credentials-create',
  'digital-credentials-get',
  'display-capture',
  'focus-without-user-activation',
  'fullscreen',
  'gamepad',
  'geolocation',
  'gyroscope',
  'hid',
  'identity-credentials-get',
  'idle-detection',
  'language-detector',
  'language-model',
  'local-network',
  'local-network-access',
  'loopback-network',
  'magnetometer',
  'media-playback-while-not-visible',
  'microphone',
  'on-device-speech-recognition',
  'otp-credentials',
  'payment',
  'picture-in-picture',
  'private-state-token-issuance',
  'private-state-token-redemption',
  'publickey-credentials-create',
  'publickey-credentials-get',
  'serial',
  'speaker-selection',
  'summarizer',
  'sync-xhr',
  'translator',
  'unload',
  'usb',
  'web-app-installation',
  'xr-spatial-tracking',
] as const
