/**
 * What keeps this package in step with the web app and the browser: nothing here is a copy.
 * The name rules, the read layer and the `url` record rule are imported by relative path; these
 * tests fail if a copy appears, and run the browser's shared vectors through the bundled rule.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { normalizeName as webNormalize } from "../../../web/src/lib/names";
import { MAINNET as webMainnet } from "../../../web/src/config/chains";
import { MAINNET, normalizeName, validateUrlRecord } from "../src";
import { OnsClient } from "../src";

const ROOT = join(__dirname, "..", "..", "..");
const SRC = join(__dirname, "..", "src");

describe("one definition each", () => {
  it("src/ never imports the normaliser or hashes a name itself", () => {
    for (const f of readdirSync(SRC)) {
      const s = readFileSync(join(SRC, f), "utf8");
      expect(s, f).not.toMatch(/ens-normalize|ens_normalize/);
      expect(s, f).not.toMatch(/keccak256\(|namehash\s*=|function namehash/);
    }
  });

  it("every import outside the package goes to web/src or browser/core by relative path (lib.ts only)", () => {
    for (const f of readdirSync(SRC)) {
      const s = readFileSync(join(SRC, f), "utf8");
      const rel = [...s.matchAll(/from "(\.\.\/[^"]+)"/g)].map((m) => m[1] as string);
      if (f === "lib.ts") {
        expect(rel.length).toBeGreaterThan(5);
        for (const r of rel) expect(r, r).toMatch(/^\.\.\/\.\.\/\.\.\/(web\/src|browser\/core)\//);
      } else expect(rel, f).toEqual([]);
    }
  });

  it("re-exports are the web app's own objects", () => {
    expect(normalizeName).toBe(webNormalize);
    expect(MAINNET).toBe(webMainnet);
  });

  it("is read-only: no wallet, signing or send in the source", () => {
    for (const f of readdirSync(SRC)) {
      const s = readFileSync(join(SRC, f), "utf8");
      expect(s, f).not.toMatch(/privateKey|signMessage|signTransaction|sendTransaction|sendRawTransaction|writeContract|createWalletClient|mnemonic/i);
    }
  });

  it("runtime dependencies are exactly viem and the normaliser, pinned like the web app", () => {
    const mine = JSON.parse(readFileSync(join(SRC, "..", "package.json"), "utf8"));
    const web = JSON.parse(readFileSync(join(ROOT, "web", "package.json"), "utf8"));
    expect(Object.keys(mine.dependencies).sort()).toEqual(["@adraffy/ens-normalize", "viem"]);
    for (const [k, v] of Object.entries(mine.dependencies)) expect(web.dependencies[k], k).toBe(v);
    for (const [k, v] of Object.entries(mine.devDependencies)) expect(web.devDependencies[k] ?? web.dependencies[k], k).toBe(v);
  });
});

describe("the `url` record rule: the browser's shared vectors", () => {
  const suite = JSON.parse(readFileSync(join(ROOT, "browser", "core", "vectors", "urlRecord.json"), "utf8")) as { cases: Array<{ name: string; input: string; expect: string | null }> };
  it("has cases", () => expect(suite.cases.length).toBeGreaterThan(20));
  for (const c of suite.cases) {
    it(c.name, () => expect(validateUrlRecord(c.input)?.href ?? null).toBe(c.expect));
  }
});

describe("name vectors", () => {
  const cases: Array<[string, string | null]> = [
    ["alice.one", "alice.one"],
    ["ALICE.One", "alice.one"],
    [" bob.one ", "bob.one"],
    ["café.one", "café.one"],
    ["café.one", "café.one"],
    ["ＡＢ.one", "ab.one"],
    ["a..one", null],
    ["", null],
    ["a b.one", null],
    ["a​b.one", "ab.one"],
  ];
  const client = new OnsClient({ rpcUrl: "http://127.0.0.1:1" });
  for (const [input, want] of cases) {
    it(JSON.stringify(input), () => {
      if (want === null) expect(() => client.normalize(input)).toThrow();
      else expect(client.normalize(input).name).toBe(want);
      const w = webNormalize(input);
      expect(w.ok ? w.name : null).toBe(want);
    });
  }
});
