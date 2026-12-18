/**
 * Against a local plain anvil (chain 31337, no fork) with the repo's own deployment, started by
 * `npm run test:chain` (which starts and stops it). Never a real network: the endpoint is
 * 127.0.0.1 and the tests make no other request.
 *
 * Sets up with the web app's own write layer (the same helpers `web/tests/integration` uses):
 * bob.one (address, primary name, url record), sub.bob.one (no records), bad.one (insecure url),
 * and an oMail key for BOB.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { createTestClient, createWalletClient, http, type Address, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { localChainFromFile, type ChainConfig, type LocalChainFile } from "../../../web/src/config/chains";
import { makePublicClient, viemChain, ZERO_ADDRESS } from "../../../web/src/lib/client";
import { oneKeyRegistryAbi } from "../../../web/src/lib/abi";
import {
  executeCommit,
  executeReveal,
  executeStep,
  prepareNameCommit,
  prepareNameRegister,
  prepareSetRecords,
  prepareSetSubname,
  type WriteContext,
} from "../../../web/src/lib/write";
import { MemoryCommitStore } from "../../../web/src/lib/commitStore";
import { OnsClient } from "../src";
import { run } from "./support/io";

const ROOT = resolve(__dirname, "..", "..", "..");
const RPC = "http://127.0.0.1:8545";
const KEYS: Hex[] = [
  "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80",
  "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d",
  "0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a",
  "0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6",
];
const accounts = KEYS.map((k) => privateKeyToAccount(k));
const [, OWNER, ALICE, BOB] = accounts.map((a) => a.address) as [Address, Address, Address, Address];
const YEAR = 365n * 86400n;
const CHAIN_FILE = resolve(ROOT, "web/src/config/local.generated.json");

let chain: ChainConfig;
const methods = new Set<string>();
const seenUrls = new Set<string>();

/** The only way out of this test: to 127.0.0.1, and every method recorded. */
const guardedFetch = (async (url: string, init: { body?: string } & RequestInit) => {
  seenUrls.add(String(url));
  if (!String(url).startsWith("http://127.0.0.1:8545")) throw new Error(`test made a request to ${url}`);
  try {
    const b = JSON.parse(init.body ?? "{}");
    for (const x of Array.isArray(b) ? b : [b]) methods.add(x.method);
  } catch {
    /* not JSON */
  }
  return fetch(url, init);
}) as typeof fetch;

const cli = (...argv: string[]) => run(["--rpc", RPC, "--chain-file", CHAIN_FILE, "--delay-ms", "0", ...argv], { fetch: guardedFetch });

/** Time-dependent and block-dependent numbers masked, so a golden file is stable across runs. */
function mask(text: string): string {
  return text
    .replace(/"(block|timestamp|expires|graceEndsAt|keysBlock)":\d+/g, '"$1":0')
    .replace(/"expiresAt":"[^"]+"/g, '"expiresAt":"T"')
    .replace(/^(block|expires|keys block)(\s+)\S+$/gm, "$1$2#");
}

beforeAll(async () => {
  chain = localChainFromFile(JSON.parse(readFileSync(CHAIN_FILE, "utf8")) as LocalChainFile);
  const pc = makePublicClient(chain, RPC);
  const test = createTestClient({ mode: "anvil", chain: viemChain(chain, RPC), transport: http(RPC) });
  const ctx = (i: number): WriteContext => ({ publicClient: pc, chain, walletClient: createWalletClient({ account: accounts[i]!, chain: viemChain(chain, RPC), transport: http(RPC) }) });
  const store = new MemoryCommitStore();
  const register = async (c: WriteContext, input: Parameters<typeof prepareNameCommit>[1]) => {
    const { pending, step } = await prepareNameCommit(c, input);
    const committed = await executeCommit(c, pending, step, store);
    await test.increaseTime({ seconds: 61 });
    await test.mine({ blocks: 1 });
    const reveal = await prepareNameRegister(c, committed);
    await executeReveal(c, committed, reveal.step, store);
  };
  const bob = ctx(3);
  await register(bob, { name: "bob.one", owner: BOB, durationSeconds: YEAR, addr: BOB, reverseRecord: true, texts: { url: "https://bob.example/home", description: "Bob" } });
  await register(bob, { name: "bad.one", owner: BOB, durationSeconds: YEAR, addr: BOB, texts: { url: "http://insecure.example" } });
  await executeStep(bob, await prepareSetSubname(bob, { parent: "bob.one", label: "sub", owner: BOB }));
  await executeStep(bob, await prepareSetRecords(bob, "sub.bob.one", { addr: ALICE }));
  const hash = await bob.walletClient!.writeContract({
    address: chain.mail!.registry,
    abi: oneKeyRegistryAbi,
    functionName: "setKeys",
    args: [`0x${"11".repeat(32)}`, `0x${"22".repeat(32)}`, "0x"],
    chain: viemChain(chain, RPC),
    account: accounts[3]!,
  } as never);
  await pc.waitForTransactionReceipt({ hash });
  // a short-lived name for the expiry cases
  await register(ctx(2), { name: "short.one", owner: ALICE, durationSeconds: 30n * 86400n, addr: ALICE });
  void OWNER;
});

describe("library against the local chain", () => {
  const c = () => new OnsClient({ rpcUrl: RPC, chain, delayMs: 0, fetch: guardedFetch });

  it("resolve", async () => {
    const r = await c().resolve("Bob.ONE");
    expect(r).toMatchObject({ input: "Bob.ONE", name: "bob.one", address: BOB, expired: false, inGrace: false, warnings: [] });
    expect("input" in (await c().resolve("bob.one"))).toBe(false);
    expect((await c().records("BOB.one", ["url"])).input).toBe("BOB.one");
    expect((await c().owner("BOB.one")).input).toBe("BOB.one");
    expect((await c().expiry("BOB.one")).input).toBe("BOB.one");
    expect((await c().available("BOB.one")).input).toBe("BOB.one");
    expect((await c().site("BOB.one")).input).toBe("BOB.one");
    const none = await c().resolve("nobody.one");
    expect(none.address).toBeNull();
    const sub = await c().resolve("sub.bob.one");
    expect(sub.address).toBe(ALICE);
  });

  it("records, with the url rule", async () => {
    const r = await c().records("bob.one");
    expect(r.records).toEqual({ url: "https://bob.example/home", description: "Bob", avatar: "", email: "" });
    expect(r.url).toEqual({ value: "https://bob.example/home", valid: true, href: "https://bob.example/home" });
    const bad = await c().records("bad.one", ["url"]);
    expect(bad.url).toEqual({ value: "http://insecure.example", valid: false, href: null });
    const empty = await c().records("nobody.one", ["description"]);
    expect(empty.records).toEqual({ description: "" });
    expect(empty.url.valid).toBe(false);
  });

  it("reverse", async () => {
    const r = await c().reverse(BOB.toLowerCase());
    expect(r).toMatchObject({ address: BOB, name: "bob.one", forwardConfirmed: true });
    expect((await c().reverse(ALICE)).name).toBeNull();
  });

  it("owner, expiry, available", async () => {
    const o = await c().owner("bob.one");
    expect(o).toMatchObject({ registered: true, tokenOwner: BOB, registryOwner: BOB, level: 2 });
    expect((await c().owner("nobody.one")).registered).toBe(false);
    const e = await c().expiry("bob.one");
    expect(e.applies).toBe(true);
    expect(e.expires! - e.timestamp).toBeGreaterThan(300 * 86400);
    expect(e.expired).toBe(false);
    expect((await c().expiry("one")).applies).toBe(false);
    expect((await c().available("nobody.one")).available).toBe(true);
    expect((await c().available("bob.one")).available).toBe(false);
    expect((await c().available("sub.bob.one")).available).toBeNull();
    expect((await c().available("x.nosuchtld")).available).toBe(false);
  });

  it("expired names are labelled everywhere an address comes out", async () => {
    const test = createTestClient({ mode: "anvil", chain: viemChain(chain, RPC), transport: http(RPC) });
    await test.increaseTime({ seconds: 31 * 86400 });
    await test.mine({ blocks: 1 });
    const r = await c().resolve("short.one");
    expect(r.expired).toBe(true);
    expect(r.inGrace).toBe(true);
    expect(r.warnings.join(" ")).toMatch(/expired/);
    expect((await c().expiry("short.one")).inGrace).toBe(true);
    await test.increaseTime({ seconds: 100 * 86400 });
    await test.mine({ blocks: 1 });
    const past = await c().resolve("short.one");
    expect(past.expired).toBe(true);
    expect(past.inGrace).toBe(false);
    expect((await c().available("short.one")).available).toBe(true);
    expect((await c().site("short.one")).state).toBe("none");
  });

  it("mailbox: by address and by name, never a key", async () => {
    const a = await c().mailbox(BOB);
    expect(a).toMatchObject({ hasMailbox: true, address: BOB, keysVersion: 1, name: null });
    const n = await c().mailbox("bob.one");
    expect(n).toMatchObject({ hasMailbox: true, name: "bob.one", address: BOB });
    expect(JSON.stringify(n)).not.toMatch(/1111111111|2222222222|identityKey|signedPrekey/);
    expect((await c().mailbox(ALICE)).hasMailbox).toBe(false);
    expect((await c().mailbox("nobody.one"))).toMatchObject({ hasMailbox: false, address: null });
  });

  it("site: own record, parent's record, invalid record", async () => {
    const own = await c().site("bob.one", "/x?y=1");
    expect(own).toMatchObject({ state: "site", recordName: "bob.one", url: "https://bob.example/home/x?y=1" });
    const sub = await c().site("sub.bob.one");
    expect(sub).toMatchObject({ state: "site", recordName: "bob.one", url: "https://bob.example/home" });
    expect((await c().site("bad.one")).state).toBe("none");
    expect((await c().site("nobody.one"))).toMatchObject({ state: "none", registered: false });
  });

  it("serialises requests and only uses relay-allowed methods", () => {
    const relay = readFileSync(resolve(ROOT, "relay/server.mjs"), "utf8");
    const allowed = new Set([...relay.matchAll(/^ {4}((?:eth|net)_\w+):/gm)].map((m) => m[1] as string));
    expect(allowed.has("eth_call")).toBe(true);
    for (const m of methods) expect(allowed.has(m), m).toBe(true);
    expect(methods.has("eth_sendRawTransaction")).toBe(false);
    // what the README says it sends
    for (const m of methods) expect(["eth_chainId", "eth_blockNumber", "eth_call", "eth_getCode", "eth_getBlockByNumber"], m).toContain(m);
    expect([...seenUrls]).toEqual([RPC + "/"]);
  });

  it("refuses an endpoint of another chain", async () => {
    const wrong = new OnsClient({ rpcUrl: RPC, delayMs: 0, fetch: guardedFetch }); // mainnet config, local node
    await expect(wrong.resolve("bob.one")).rejects.toMatchObject({ code: "WRONG_CHAIN" });
  });
});

describe("command line against the local chain (golden)", () => {
  const goldens: Array<[string, string[]]> = [
    ["resolve", ["resolve", "bob.one"]],
    ["resolve-input", ["resolve", "Bob.ONE"]],
    ["records", ["records", "bob.one", "url", "description", "missing"]],
    ["reverse", ["reverse", BOB]],
    ["owner", ["owner", "bob.one"]],
    ["expiry", ["expiry", "bob.one"]],
    ["available", ["available", "nobody.one"]],
    ["mailbox", ["mailbox", "bob.one"]],
    ["site", ["site", "sub.bob.one", "/p"]],
  ];
  for (const [name, argv] of goldens) {
    it(`${name}: human and --json`, async () => {
      const human = await cli(...argv);
      const js = await cli("--json", ...argv);
      expect(human.code).toBe(0);
      expect(js.code).toBe(0);
      expect(JSON.parse(js.out).ok).toBe(true);
      await expect(mask(human.out)).toMatchFileSnapshot(`golden/${name}.txt`);
      await expect(mask(js.out)).toMatchFileSnapshot(`golden/${name}.json`);
    });
  }

  it("exit code 1 for the answered no", async () => {
    expect((await cli("resolve", "nobody.one")).code).toBe(1);
    expect((await cli("reverse", ALICE)).code).toBe(1);
    expect((await cli("mailbox", ALICE)).code).toBe(1);
    expect((await cli("available", "bob.one")).code).toBe(1);
    expect((await cli("owner", "nobody.one")).code).toBe(1);
    expect((await cli("site", "bad.one")).code).toBe(1);
    expect((await cli("normalize", "x.one")).code).toBe(0);
  });

  it("a down endpoint is exit code 3 and does not hang", async () => {
    const r = await run(["--json", "--rpc", "http://127.0.0.1:1", "--delay-ms", "0", "--timeout-ms", "1000", "resolve", "bob.one"]);
    expect(r.code).toBe(3);
    expect(JSON.parse(r.out).error.code).toBe("RPC_UNAVAILABLE");
  });
});

void ZERO_ADDRESS;
