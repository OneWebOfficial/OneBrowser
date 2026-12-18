/**
 * JSON-RPC transport for viem: ONE request at a time, a small pause between requests, a timeout
 * per request, a bounded answer, and no error text that contains the endpoint (it often carries
 * an API key). `https` only, except for the loopback address (a local node, the tests).
 */
import { custom, HttpRequestError, RpcRequestError, TimeoutError, type Transport } from "viem";
import { OnsError } from "./errors";

export const DEFAULT_RPC_URL = "https://ons.works/rpc";
export const DEFAULT_DELAY_MS = 150;
export const DEFAULT_TIMEOUT_MS = 20_000;
export const MAX_RESPONSE_BYTES = 4 * 1024 * 1024;
/** What errors say instead of the endpoint. */
const REDACTED = "the RPC endpoint";

export interface RpcOptions {
  url: string;
  /** Pause between two requests, default 150. */
  delayMs?: number;
  /** Per request, default 20 000. */
  timeoutMs?: number;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}

export function checkRpcUrl(url: string): URL {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    throw new OnsError("INVALID_RPC_URL", "The RPC endpoint is not a valid address.");
  }
  const loopback = u.hostname === "127.0.0.1" || u.hostname === "localhost" || u.hostname === "[::1]";
  if (u.protocol !== "https:" && !(u.protocol === "http:" && loopback)) {
    throw new OnsError("INVALID_RPC_URL", "The RPC endpoint must be https (http only for 127.0.0.1, localhost or [::1]).");
  }
  if (u.username !== "" || u.password !== "") throw new OnsError("INVALID_RPC_URL", "The RPC endpoint must not carry a user name or password.");
  return u;
}

async function readBounded(res: Response, max: number): Promise<string> {
  const len = Number(res.headers.get("content-length") ?? "0");
  if (len > max) throw new Error("answer too large");
  if (!res.body) return await res.text();
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel().catch(() => {});
      throw new Error("answer too large");
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

export interface RpcTransport {
  transport: Transport;
  /** Requests sent so far (tests, `--verbose`). */
  readonly count: () => number;
}

export function createRpcTransport(o: RpcOptions): RpcTransport {
  const url = checkRpcUrl(o.url).toString();
  const delayMs = o.delayMs ?? DEFAULT_DELAY_MS;
  const timeoutMs = o.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const doFetch = o.fetch ?? globalThis.fetch;
  const sleep = o.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  let tail: Promise<unknown> = Promise.resolve();
  let lastEnd = 0;
  let id = 0;
  let sent = 0;

  async function one(method: string, params: unknown): Promise<unknown> {
    const wait = lastEnd + delayMs - Date.now();
    if (lastEnd !== 0 && wait > 0) await sleep(wait);
    const body = { jsonrpc: "2.0", id: ++id, method, params };
    sent++;
    try {
      let res: Response;
      try {
        res = await doFetch(url, {
          method: "POST",
          headers: { "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(timeoutMs),
          redirect: "error",
        });
      } catch (e) {
        if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) throw new TimeoutError({ body, url: REDACTED });
        throw new HttpRequestError({ body, url: REDACTED, details: "the request could not be made" });
      }
      let text: string;
      try {
        text = await readBounded(res, MAX_RESPONSE_BYTES);
      } catch (e) {
        if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) throw new TimeoutError({ body, url: REDACTED });
        throw new HttpRequestError({ body, url: REDACTED, status: res.status, details: "the answer could not be read" });
      }
      let json: { result?: unknown; error?: { code: number; message: string; data?: unknown } } | null = null;
      try {
        json = JSON.parse(text);
      } catch {
        /* handled below */
      }
      if (!res.ok && !(json && json.error)) {
        throw new HttpRequestError({ body, url: REDACTED, status: res.status, details: `HTTP ${res.status}` });
      }
      if (json === null || typeof json !== "object") throw new HttpRequestError({ body, url: REDACTED, status: res.status, details: "the answer is not JSON" });
      if (json.error) throw new RpcRequestError({ body, url: REDACTED, error: json.error });
      return json.result;
    } finally {
      lastEnd = Date.now();
    }
  }

  const request = ({ method, params }: { method: string; params?: unknown }): Promise<unknown> => {
    const run = tail.then(
      () => one(method, params ?? []),
      () => one(method, params ?? []),
    );
    tail = run.catch(() => {});
    return run;
  };

  return {
    transport: custom({ request } as never, { retryCount: 1, retryDelay: 500 }),
    count: () => sent,
  };
}
