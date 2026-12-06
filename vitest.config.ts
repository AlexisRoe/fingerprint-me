import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  // Fixed build details, so tests of the footer's build line are deterministic.
  define: {
    __BUILD_INFO__: JSON.stringify({
      version: "0.0.0-test",
      commit: "0000000",
      builtAt: "2026-01-01T00:00:00.000Z",
    }),
  },
  resolve: {
    alias: {
      "@edge": fileURLToPath(new URL("./edge", import.meta.url)),
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    restoreMocks: true,
    testTimeout: 30_000,
    projects: [
      {
        extends: true,
        test: {
          name: "app",
          environment: "jsdom",
          include: ["src/**/*.test.{ts,tsx}"],
          setupFiles: ["./src/test/setup-tests.ts"],
        },
      },
      {
        // The Cloudflare Worker: web-standard Request/Response/fetch, no DOM.
        extends: true,
        test: {
          name: "edge",
          environment: "node",
          include: ["edge/**/*.test.ts"],
        },
      },
      {
        // Development tooling (`scripts/`): Node, no DOM.
        extends: true,
        test: {
          name: "tooling",
          environment: "node",
          include: ["scripts/**/*.test.ts"],
        },
      },
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "json-summary"],
      include: ["src/**/*.{ts,tsx}", "edge/**/*.ts"],
      exclude: [
        "**/*.test.{ts,tsx}",
        "src/test/**",
        "src/app/main.tsx",
        "edge/app/main.ts",
        "**/*.types.ts",
        "**/*.d.ts",
      ],
      thresholds: { lines: 80, statements: 80, functions: 80, branches: 70 },
    },
  },
});
