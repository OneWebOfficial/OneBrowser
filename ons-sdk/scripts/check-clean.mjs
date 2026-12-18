// The web app's chain config picks up `web/src/config/local.generated.json` (written while a local
// chain is up) with a glob import. A library build must never bundle it: refuse to build then.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const f = fileURLToPath(new URL("../../../web/src/config/local.generated.json", import.meta.url));
if (existsSync(f)) {
  console.error("refusing to build: web/src/config/local.generated.json exists (a local chain is up or left files). Run `cd web && npm run chain:down` first.");
  process.exit(1);
}
