import { readFileSync } from "node:fs";
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { readGitCommit, resolveBuildInfo } from "./scripts/build/build-info.ts";
import { createEdgeProxyErrorHandler } from "./scripts/dev/edge-proxy.ts";
import { CONTENT_SECURITY_POLICY_DIRECTIVES } from "./src/app/config/deployment.config.ts";

/** Content Security Policy of the production build; see `src/app/config/deployment.config.ts`. */
const CONTENT_SECURITY_POLICY = CONTENT_SECURITY_POLICY_DIRECTIVES.join("; ");

/** Adds the CSP meta tag to `index.html` in production builds only. */
function contentSecurityPolicy(): Plugin {
  return {
    name: "minerva-fingerprint-me:content-security-policy",
    apply: "build",
    transformIndexHtml: () => [
      {
        tag: "meta",
        attrs: { "http-equiv": "Content-Security-Policy", content: CONTENT_SECURITY_POLICY },
        injectTo: "head-prepend",
      },
    ],
  };
}

/**
 * Where `npm run dev:edge` serves the worker locally; the dev server forwards `/api` to it. Without
 * the worker, `/api` answers a clean 503 and the terminal says how to start it.
 */
const EDGE_DEV_ORIGIN = "http://localhost:8787";

/** Which build this is (version, commit, time), shown in the footer; see `scripts/build/build-info.ts`. */
const BUILD_INFO = resolveBuildInfo({
  environment: process.env,
  packageJson: readFileSync(new URL("./package.json", import.meta.url), "utf8"),
  now: new Date(),
  readGitCommit,
});

export default defineConfig({
  define: { __BUILD_INFO__: JSON.stringify(BUILD_INFO) },
  server: {
    proxy: {
      "/api": {
        target: EDGE_DEV_ORIGIN,
        configure: (proxy) => {
          proxy.on("error", createEdgeProxyErrorHandler());
        },
      },
    },
  },
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  plugins: [react(), tailwindcss(), contentSecurityPolicy()],
});
