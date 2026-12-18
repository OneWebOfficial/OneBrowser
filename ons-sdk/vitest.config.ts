import { defineConfig } from "vitest/config";

/** Run from this directory: `npx vitest run` (uses the web app's installed vitest). */
export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
    exclude: ["test/chain.test.ts"],
    testTimeout: 60_000,
  },
});
