#!/usr/bin/env node
// npm run test:chain — starts the web app's local chain (plain anvil on 127.0.0.1:8545, no fork,
// the repo's own deployment), runs test/chain.test.ts against it, and ALWAYS stops it again.
// Needs web/node_modules. Check `one-machine-free` first: two chains cannot share port 8545.
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const pkg = resolve(here, "..");
const web = resolve(pkg, "../../web");
const run = (cwd, cmd, args) => spawnSync(cmd, args, { cwd, stdio: "inherit" }).status ?? 1;

let code = run(web, "node", ["scripts/chain.mjs", "up"]);
if (code === 0) {
  code = run(pkg, "npx", ["vitest", "run", "--config", "vitest.chain.config.ts", ...process.argv.slice(2)]);
}
const down = run(web, "node", ["scripts/chain.mjs", "down"]);
process.exit(code === 0 ? down : code);
