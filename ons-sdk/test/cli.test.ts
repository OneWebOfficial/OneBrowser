import { describe, expect, it } from "vitest";
import { OnsClient } from "../src";
import { EXIT, USAGE, parseArgs } from "../src/cli";
import { fakeRpc, run } from "./support/io";

const SECRET_URL = "https://node.example/v2/SECRETKEY123";

describe("ons normalize (no request)", () => {
  it("prints the normalised name; --json has the stable shape", async () => {
    const a = await run(["normalize", "  Alice.ONE "]);
    expect(a).toEqual({ code: 0, out: "alice.one\n", err: "" });
    const b = await run(["--json", "normalize", "Alice.ONE"]);
    expect(b.code).toBe(0);
    expect(JSON.parse(b.out)).toEqual({ ok: true, command: "normalize", result: { input: "Alice.ONE", name: "alice.one", labels: ["alice", "one"] } });
  });

  it("normalises like the web app (ENSIP-15), including non-ASCII", async () => {
    const r = JSON.parse((await run(["normalize", "--json", "CAFÉ.one"])).out);
    expect(r.result.name).toBe("café.one");
    expect(JSON.parse((await run(["normalize", "--json", "ＡＢＣ.one"])).out).result.name).toBe("abc.one");
  });

  it("refuses names that do not normalise, with exit code 2", async () => {
    for (const bad of ["a..one", "", "   ", "a b.one", "x".repeat(300) + ".one"]) {
      const r = await run(["--json", "normalize", bad]);
      expect(r.code, bad).toBe(EXIT.usage);
      const j = JSON.parse(r.out);
      expect(j.ok).toBe(false);
      expect(j.error.code).toBe("INVALID_NAME");
    }
    const h = await run(["normalize", "a..one"]);
    expect(h.out).toBe("");
    expect(h.err).toMatch(/^ons: Not a valid name/);
  });
});

describe("command line handling", () => {
  it("help, version, unknown command, arity, bad options", async () => {
    expect((await run(["--help"])).out).toBe(USAGE);
    expect((await run(["-v"])).out).toBe("0.1.0\n");
    expect((await run([])).code).toBe(EXIT.usage);
    expect((await run(["frobnicate"])).code).toBe(EXIT.usage);
    expect((await run(["resolve"])).code).toBe(EXIT.usage);
    expect((await run(["resolve", "a.one", "b.one"])).code).toBe(EXIT.usage);
    expect((await run(["--nope", "resolve", "a.one"])).code).toBe(EXIT.usage);
    expect((await run(["--delay-ms", "x", "resolve", "a.one"])).code).toBe(EXIT.usage);
    expect((await run(["--rpc"])).code).toBe(EXIT.usage);
    expect((await run(["--chain-file", "/nonexistent", "resolve", "a.one"])).code).toBe(EXIT.usage);
  });

  it("parses --opt=value and -- and keeps option order free", () => {
    expect(parseArgs(["--rpc=http://127.0.0.1:1", "--json", "records", "a.one", "url"])).toMatchObject({ rpc: "http://127.0.0.1:1", json: true, rest: ["records", "a.one", "url"] });
    expect(parseArgs(["resolve", "--", "--weird.one"]).rest).toEqual(["resolve", "--weird.one"]);
  });

  it("refuses an invalid or insecure endpoint before any request", async () => {
    for (const rpc of ["not a url", "http://node.example/rpc", "https://user:pw@node.example/", "ftp://x"]) {
      const r = await run(["--json", "--rpc", rpc, "resolve", "a.one"]);
      expect(r.code, rpc).toBe(EXIT.usage);
      expect(JSON.parse(r.out).error.code).toBe("INVALID_RPC_URL");
      expect(r.out).not.toContain("pw@");
    }
  });

  it("refuses a bad address and bad record keys without a request", async () => {
    expect((await run(["--json", "--rpc", SECRET_URL, "reverse", "0x1234"])).code).toBe(EXIT.usage);
    expect(JSON.parse((await run(["--json", "--rpc", SECRET_URL, "reverse", "0x1234"])).out).error.code).toBe("INVALID_ADDRESS");
    expect((await run(["--rpc", SECRET_URL, "records", "a.one", "bad key"])).code).toBe(EXIT.usage);
  });
});

describe("pause floor on the shared public relay", () => {
  it("refuses a pause under 150 ms for the default endpoint, with exit 2", async () => {
    for (const d of ["0", "100", "149"]) {
      const r = await run(["--json", "--delay-ms", d, "resolve", "a.one"]);
      expect(r.code, d).toBe(2);
      expect(JSON.parse(r.out).error.code).toBe("USAGE");
      expect(JSON.parse(r.out).error.message).toMatch(/at least 150 ms/);
    }
  });
  it("allows 150 on the default, and any pause with --rpc or ONS_RPC_URL", async () => {
    const down = (async () => { throw new Error("down"); }) as unknown as typeof fetch;
    expect((await run(["--delay-ms", "150", "resolve", "a.one"], { fetch: down })).code).toBe(3);
    expect((await run(["--delay-ms", "0", "--rpc", "https://own.example/x", "resolve", "a.one"], { fetch: down })).code).toBe(3);
    expect((await run(["--delay-ms", "0", "resolve", "a.one"], { fetch: down, env: { ONS_RPC_URL: "https://own.example/x" } })).code).toBe(3);
  });
  it("the library's default client has the same floor", () => {
    expect(() => new OnsClient({ delayMs: 10 })).toThrow(/at least 150 ms/);
    expect(() => new OnsClient({ delayMs: 150 })).not.toThrow();
    expect(() => new OnsClient({ delayMs: 0, rpcUrl: "https://own.example/x" })).not.toThrow();
  });
});

describe("endpoint failures never show the endpoint", () => {
  const cases: Array<[string, (m: string) => unknown, number]> = [
    ["http 500", () => { throw { status: 500 }; }, EXIT.endpoint],
    ["http 429", () => { throw { status: 429 }; }, EXIT.endpoint],
    ["rpc error", () => { throw { code: -32005, message: "limit exceeded" }; }, EXIT.endpoint],
    ["wrong chain", (m) => (m === "eth_chainId" ? "0x5" : "0x"), EXIT.endpoint],
  ];
  for (const [name, handler, code] of cases) {
    it(name, async () => {
      const { fetch } = fakeRpc(handler);
      const r = await run(["--json", "--rpc", SECRET_URL, "--delay-ms", "0", "resolve", "a.one"], { fetch });
      expect(r.code).toBe(code);
      expect(r.out + r.err).not.toContain("SECRETKEY123");
      expect(r.out + r.err).not.toContain("node.example");
      expect(JSON.parse(r.out).ok).toBe(false);
    });
  }

  it("wrong chain is named", async () => {
    const { fetch } = fakeRpc((m) => (m === "eth_chainId" ? "0x5" : "0x"));
    const r = JSON.parse((await run(["--json", "--rpc", SECRET_URL, "resolve", "a.one"], { fetch })).out);
    expect(r.error).toEqual({ code: "WRONG_CHAIN", message: "The RPC endpoint is chain 5, not 1." });
  });

  it("takes the endpoint from ONS_RPC_URL, and --rpc wins", async () => {
    const seen: string[] = [];
    const fetch = (async (url: string) => {
      seen.push(String(url));
      throw new Error("down");
    }) as unknown as typeof globalThis.fetch;
    await run(["resolve", "a.one"], { fetch, env: { ONS_RPC_URL: "https://env.example/x" } });
    await run(["--rpc", "https://flag.example/y", "resolve", "a.one"], { fetch, env: { ONS_RPC_URL: "https://env.example/x" } });
    expect(seen[0]).toBe("https://env.example/x");
    expect(seen.at(-1)).toBe("https://flag.example/y");
  });

  it("uses the public relay by default", async () => {
    const seen: string[] = [];
    const fetch = (async (url: string) => {
      seen.push(String(url));
      throw new Error("down");
    }) as unknown as typeof globalThis.fetch;
    await run(["resolve", "a.one"], { fetch });
    expect(seen[0]).toBe("https://ons.works/rpc");
  });
});
