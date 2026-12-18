import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createRpcTransport, checkRpcUrl, MAX_RESPONSE_BYTES } from "../src/rpc";

let server: Server;
let url = "";
let inflight = 0;
let maxInflight = 0;
let mode: "ok" | "slow" | "big" | "html" = "ok";
const stamps: number[] = [];

beforeAll(async () => {
  server = createServer((req, res) => {
    inflight++;
    maxInflight = Math.max(maxInflight, inflight);
    stamps.push(Date.now());
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const j = JSON.parse(body);
      const done = (s: string, code = 200) => {
        inflight--;
        res.writeHead(code, { "content-type": "application/json" });
        res.end(s);
      };
      if (mode === "slow") return void setTimeout(() => done("{}"), 1500);
      if (mode === "big") return done(JSON.stringify({ jsonrpc: "2.0", id: j.id, result: "0x" + "ab".repeat(MAX_RESPONSE_BYTES) }));
      if (mode === "html") return done("<html>", 200);
      done(JSON.stringify({ jsonrpc: "2.0", id: j.id, result: j.method }));
    });
  }).listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/SECRETKEY`;
});
afterAll(() => new Promise((r) => server.close(r)));

const call = async (t: ReturnType<typeof createRpcTransport>, method: string) => {
  const tr = t.transport({ retryCount: 0 } as never);
  return tr.request({ method }) as Promise<unknown>;
};

describe("rpc transport", () => {
  it("sends one request at a time with a pause between them", async () => {
    mode = "ok";
    maxInflight = 0;
    stamps.length = 0;
    const t = createRpcTransport({ url, delayMs: 60 });
    const r = await Promise.all(["a", "b", "c", "d"].map((m) => call(t, m)));
    expect(r).toEqual(["a", "b", "c", "d"]);
    expect(maxInflight).toBe(1);
    for (let i = 1; i < stamps.length; i++) expect(stamps[i]! - stamps[i - 1]!).toBeGreaterThanOrEqual(55);
    expect(t.count()).toBe(4);
  });

  it("times out, and the error does not contain the endpoint", async () => {
    mode = "slow";
    const t = createRpcTransport({ url, timeoutMs: 200, delayMs: 0 });
    const e = await call(t, "x").then(() => null, (x) => x as Error);
    expect(e).not.toBeNull();
    expect(String((e as Error).message) + String((e as Error).stack)).not.toContain("SECRETKEY");
    expect((e as Error).name).toMatch(/Timeout/);
  });

  it("refuses an oversized answer and a non-JSON answer", async () => {
    mode = "big";
    const t = createRpcTransport({ url, delayMs: 0 });
    const e = await call(t, "x").then(() => null, (x) => x as Error);
    expect(e).not.toBeNull();
    expect(String((e as Error).message)).not.toContain("SECRETKEY");
    mode = "html";
    const e2 = await call(t, "x").then(() => null, (x) => x as Error);
    expect(e2).not.toBeNull();
  });

  it("a failed request does not block the next one", async () => {
    mode = "html";
    const t = createRpcTransport({ url, delayMs: 0 });
    await call(t, "x").catch(() => {});
    mode = "ok";
    expect(await call(t, "y")).toBe("y");
  });

  it("endpoint rules: https, or http on the loopback only", () => {
    expect(() => checkRpcUrl("https://node.example/x")).not.toThrow();
    expect(() => checkRpcUrl("http://127.0.0.1:8545")).not.toThrow();
    expect(() => checkRpcUrl("http://localhost:8545")).not.toThrow();
    expect(() => checkRpcUrl("http://node.example")).toThrow(/https/);
    expect(() => checkRpcUrl("http://127.0.0.1.evil.example")).toThrow(/https/);
    expect(() => checkRpcUrl("https://a:b@node.example")).toThrow(/user name/);
  });
});
