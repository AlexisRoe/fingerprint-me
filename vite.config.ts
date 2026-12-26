import { fileURLToPath, URL } from 'node:url'
import { contentSecurityPolicy } from 'minerva-ui-lib/headers'
import { defineMinervaConfig } from 'minerva-ui-lib/vite'
import type { Plugin } from 'vite'
import { createEdgeProxyErrorHandler } from './scripts/dev/edge-proxy.ts'
import { CLOUDFLARE_RULES, SECURITY_HEADER_OPTIONS } from './src/app/config/deployment.config.ts'
import { REPOSITORY_URL } from './src/shared/constants/repository.constants.ts'

/** The policy of the header, without `frame-ancestors`, which a meta tag cannot carry. */
const META_TAG_POLICY = contentSecurityPolicy(SECURITY_HEADER_OPTIONS)
  .split('; ')
  .filter((directive) => !directive.startsWith('frame-ancestors '))
  .join('; ')

/** Adds the policy as a meta tag to `index.html`, in builds only: the dev server's policy has a nonce for its own scripts. */
function policyMetaTag(): Plugin {
  return {
    name: 'minerva-fingerprint-me:content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: META_TAG_POLICY },
        injectTo: 'head-prepend',
      },
    ],
  }
}

/**
 * Where `npm run dev:edge` serves the worker locally; the dev server forwards `/api` to it. Without
 * the worker, `/api` answers a clean 503 and the terminal says how to start it.
 */
const EDGE_DEV_ORIGIN = 'http://localhost:8787'

export default defineMinervaConfig({
  ...SECURITY_HEADER_OPTIONS,
  cloudflare: { rules: CLOUDFLARE_RULES },
  // Version, commit and time of the build, which the footer shows on purpose.
  buildInfo: { repository: REPOSITORY_URL },
  overrides: {
    server: {
      proxy: {
        '/api': {
          target: EDGE_DEV_ORIGIN,
          configure: (proxy) => {
            proxy.on('error', createEdgeProxyErrorHandler())
          },
        },
      },
    },
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    plugins: [policyMetaTag()],
  },
})
