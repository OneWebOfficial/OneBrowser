import { defineConfig } from "vitest/config";

/** Against a local anvil (plain, no fork) started by `npm run test:chain`; never a real network. */
export default defineConfig({
  test: {
    environment: "node",
    include: ["test/chain.test.ts"],
    testTimeout: 120_000,
    hookTimeout: 120_000,
    fileParallelism: false,
  },
});
