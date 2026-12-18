/** Runs only after `npm run build`: the bundled package and the `ons` executable, not the sources. */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const bin = fileURLToPath(new URL("../bin/ons.mjs", import.meta.url));
const built = existsSync(`${dist}index.js`);

describe.skipIf(!built)("dist and bin/ons.mjs", () => {
  it("exports the public API", async () => {
    const entry = "../dist/index.js"; // a variable: the file exists only after a build
    const d = (await import(entry)) as Record<string, unknown>;
    expect(Object.keys(d).sort()).toEqual(
      ["DEFAULT_RECORD_KEYS", "DEFAULT_RPC_URL", "MAINNET", "OnsClient", "OnsError", "createRpcTransport", "exactName", "localChainFromFile", "namehash", "normalizeName", "toOnsError", "validateUrlRecord"].sort(),
    );
    expect((d.MAINNET as { chainId: number }).chainId).toBe(1);
  });

  it("never bundles a local chain's configuration", () => {
    for (const f of readdirSync(dist).filter((n) => n.endsWith(".js"))) {
      const s = readFileSync(`${dist}${f}`, "utf8");
      // the web app's glob import of local.generated.json must have compiled to an empty object
      expect(s, f).not.toMatch(/"\.\/local\.generated\.json"\s*:/);
      expect(s, f).not.toMatch(/chainId:\s*31337/);
    }
  });

  it("the executable normalises offline and sets exit codes", () => {
    const ok = spawnSync("node", [bin, "--json", "normalize", "Alice.ONE"], { encoding: "utf8" });
    expect(ok.status).toBe(0);
    expect(JSON.parse(ok.stdout).result.name).toBe("alice.one");
    const bad = spawnSync("node", [bin, "--json", "normalize", "a..one"], { encoding: "utf8" });
    expect(bad.status).toBe(2);
    expect(JSON.parse(bad.stdout).error.code).toBe("INVALID_NAME");
    const none = spawnSync("node", [bin], { encoding: "utf8" });
    expect(none.status).toBe(2);
  });

  it("a down local endpoint ends with exit code 3, not a hang", () => {
    const r = spawnSync("node", [bin, "--json", "--rpc", "http://127.0.0.1:1", "--timeout-ms", "1000", "--delay-ms", "0", "resolve", "a.one"], { encoding: "utf8", timeout: 30_000 });
    expect(r.status).toBe(3);
    expect(JSON.parse(r.stdout).error.code).toBe("RPC_UNAVAILABLE");
  });
});
