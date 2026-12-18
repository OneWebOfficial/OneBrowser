import { main } from "../../src/cli";

export interface Run {
  code: number;
  out: string;
  err: string;
}

/** Runs the CLI in-process. `fetch` defaults to one that fails the test: no unit test may touch a network. */
export async function run(argv: string[], extra: { fetch?: typeof fetch; env?: Record<string, string> } = {}): Promise<Run> {
  let out = "";
  let err = "";
  const code = await main(argv, {
    stdout: { write: (s) => ((out += s), true) },
    stderr: { write: (s) => ((err += s), true) },
    env: extra.env ?? {},
    fetch:
      extra.fetch ??
      (async () => {
        throw new Error("a unit test must not make a request");
      }),
    sleep: async () => {},
  });
  return { code, out, err };
}

/** A fake JSON-RPC endpoint: `handler(method, params)` returns the result, or throws {code,message}. */
export function fakeRpc(handler: (method: string, params: unknown[]) => unknown): { fetch: typeof fetch; calls: string[] } {
  const calls: string[] = [];
  const f = (async (_url: unknown, init: { body: string }) => {
    const body = JSON.parse(init.body) as { id: number; method: string; params: unknown[] };
    calls.push(body.method);
    try {
      const result = handler(body.method, body.params);
      return new Response(JSON.stringify({ jsonrpc: "2.0", id: body.id, result }), { status: 200, headers: { "content-type": "application/json" } });
    } catch (e) {
      const x = e as { code?: number; message?: string; status?: number };
      if (x.status) return new Response("nope", { status: x.status });
      return new Response(JSON.stringify({ jsonrpc: "2.0", id: body.id, error: { code: x.code ?? -32000, message: x.message ?? "error" } }), { status: 200 });
    }
  }) as unknown as typeof fetch;
  return { fetch: f, calls };
}
