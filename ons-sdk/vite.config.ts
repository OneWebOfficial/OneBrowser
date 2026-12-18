import { defineConfig } from "vite";

/**
 * Library + CLI build: bundles src/ together with the web app's own read layer (web/src/lib/,
 * imported by relative path in src/lib.ts) and the browser's `url` record rule
 * (browser/core/urlRecord.ts) into one ESM file each. Only viem, the normaliser and Node's own
 * modules stay external.
 */
export default defineConfig({
  build: {
    lib: {
      entry: { index: "src/index.ts", cli: "src/cli.ts" },
      formats: ["es"],
      fileName: (_f, name) => `${name}.js`,
    },
    target: "node20",
    minify: false,
    sourcemap: false,
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      external: [/^node:/, /^viem(\/|$)/, /^@adraffy\//],
    },
  },
});
