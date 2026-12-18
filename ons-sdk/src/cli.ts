/**
 * The `ons` command line. `main(argv, io)` returns the exit code and never calls process.exit, so
 * the tests drive it directly. Output goes to `io.stdout`, diagnostics to `io.stderr`.
 *
 * Exit codes: 0 answered; 1 answered "no" (no address, no primary name, no mailbox, not
 * available, not registered, no site); 2 bad command line or input (also an invalid endpoint
 * address); 3 the endpoint failed or is the wrong chain; 4 anything else.
 */
import { readFileSync } from "node:fs";
import { OnsClient, toOnsError, DEFAULT_RECORD_KEYS } from "./client";
import { OnsError } from "./errors";
import { localChainFromFile, MAINNET, type ChainConfig } from "./lib";
import { DEFAULT_RPC_URL } from "./rpc";

export interface CliIo {
  stdout: { write(s: string): unknown };
  stderr: { write(s: string): unknown };
  env?: Record<string, string | undefined>;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}

export const EXIT = { ok: 0, no: 1, usage: 2, endpoint: 3, other: 4 } as const;

const VERSION = "0.1.0";

export const USAGE = `ons ${VERSION}: read-only One Name Service lookups

Usage: ons [options] <command> [arguments]

Commands:
  normalize <name>              the ENSIP-15 normalised name (no request)
  resolve <name>                the address a name points to
  records <name> [key...]       text records (default: ${DEFAULT_RECORD_KEYS.join(", ")}); "url" is also checked by the One Browser rule
  reverse <address>             the primary name of an address
  owner <name>                  registry owner and NFT holder
  expiry <name>                 when the registration ends
  available <name>              can this second-level name be registered now
  mailbox <name|address>        has this address published oMail keys (no key is shown)
  site <name> [rest]            where One Browser would open the name (the url record rule)

Options:
  --json                        one JSON document on stdout (stable shape, see README)
  --rpc <url>                   your own Ethereum JSON-RPC endpoint (default ${DEFAULT_RPC_URL};
                                also read from ONS_RPC_URL, which keeps a key out of the process list)
  --delay-ms <n>                pause between requests (default 150)
  --timeout-ms <n>              per request (default 20000)
  --chain-file <path>           a local test chain (web/src/config/local.generated.json); never for mainnet
  -h, --help   -v, --version

Exit codes: 0 answered, 1 answered "no", 2 bad input, 3 endpoint failed or wrong chain, 4 other.
Read only: no keys, no signing, no transactions.
`;

interface Parsed {
  json: boolean;
  rpc?: string;
  delayMs?: number;
  timeoutMs?: number;
  chainFile?: string;
  help: boolean;
  version: boolean;
  rest: string[];
}

function intOpt(name: string, v: string | undefined, min: number, max: number): number {
  if (v === undefined || !/^\d{1,9}$/.test(v) || Number(v) < min || Number(v) > max) throw new OnsError("USAGE", `${name} needs a whole number from ${min} to ${max}.`);
  return Number(v);
}

export function parseArgs(argv: readonly string[]): Parsed {
  const p: Parsed = { json: false, help: false, version: false, rest: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] as string;
    const need = (): string => {
      const v = argv[++i];
      if (v === undefined) throw new OnsError("USAGE", `${a} needs a value.`);
      return v;
    };
    if (a === "--") {
      p.rest.push(...argv.slice(i + 1));
      break;
    }
    if (a === "--json") p.json = true;
    else if (a === "-h" || a === "--help") p.help = true;
    else if (a === "-v" || a === "--version") p.version = true;
    else if (a === "--rpc") p.rpc = need();
    else if (a === "--chain-file") p.chainFile = need();
    else if (a === "--delay-ms") p.delayMs = intOpt(a, need(), 0, 60_000);
    else if (a === "--timeout-ms") p.timeoutMs = intOpt(a, need(), 100, 120_000);
    else if (a.startsWith("--rpc=") || a.startsWith("--chain-file=") || a.startsWith("--delay-ms=") || a.startsWith("--timeout-ms=")) {
      const eq = a.indexOf("=");
      argv = [...argv.slice(0, i), a.slice(0, eq), a.slice(eq + 1), ...argv.slice(i + 1)];
      i--;
    } else if (a.startsWith("-") && a !== "-") throw new OnsError("USAGE", `Unknown option ${a}.`);
    else p.rest.push(a);
  }
  return p;
}

function exitFor(e: OnsError): number {
  switch (e.code) {
    case "USAGE":
    case "INVALID_NAME":
    case "INVALID_ADDRESS":
    case "INVALID_RPC_URL":
      return EXIT.usage;
    case "RPC_UNAVAILABLE":
    case "WRONG_CHAIN":
      return EXIT.endpoint;
    default:
      return EXIT.other;
  }
}

type Row = [string, string | number | boolean | null];
function lines(rows: Row[], warnings: readonly string[] = []): string {
  const w = Math.max(...rows.map(([k]) => k.length));
  const out = rows.map(([k, v]) => `${k.padEnd(w)}  ${v === null ? "-" : String(v)}`);
  for (const x of warnings) out.push(`warning: ${x}`);
  return out.join("\n");
}

export async function main(argv: readonly string[], io: CliIo): Promise<number> {
  let command = "";
  let json = argv.includes("--json");
  const emitError = (e: OnsError): number => {
    if (json) io.stdout.write(`${JSON.stringify({ ok: false, command, error: { code: e.code, message: e.message } })}\n`);
    else io.stderr.write(`ons: ${e.message}\n`);
    return exitFor(e);
  };
  try {
    const p = parseArgs(argv);
    json = p.json;
    if (p.version) {
      io.stdout.write(`${VERSION}\n`);
      return EXIT.ok;
    }
    if (p.help || p.rest.length === 0) {
      (p.help ? io.stdout : io.stderr).write(USAGE);
      return p.help ? EXIT.ok : EXIT.usage;
    }
    command = p.rest[0] as string;
    const args = p.rest.slice(1);
    const arity: Record<string, [number, number]> = {
      normalize: [1, 1], resolve: [1, 1], records: [1, 21], reverse: [1, 1], owner: [1, 1], expiry: [1, 1], available: [1, 1], mailbox: [1, 1], site: [1, 2],
    };
    const a = arity[command];
    if (!a) throw new OnsError("USAGE", `Unknown command ${command}. Run ons --help.`);
    if (args.length < a[0] || args.length > a[1]) throw new OnsError("USAGE", `${command} takes ${a[0] === a[1] ? a[0] : `${a[0]} to ${a[1]}`} argument(s).`);

    let chain: ChainConfig = MAINNET;
    if (p.chainFile !== undefined) {
      try {
        chain = localChainFromFile(JSON.parse(readFileSync(p.chainFile, "utf8")));
      } catch {
        throw new OnsError("USAGE", "--chain-file is not a readable local chain file.");
      }
    }
    const env = io.env ?? {};
    const rpcUrl = p.rpc ?? (env.ONS_RPC_URL ? env.ONS_RPC_URL : undefined);
    const client = new OnsClient({ rpcUrl, chain, delayMs: p.delayMs, timeoutMs: p.timeoutMs, fetch: io.fetch, sleep: io.sleep });
    const arg = args[0] as string;

    let result: object;
    let no = false;
    let text: string;
    switch (command) {
      case "normalize": {
        const r = client.normalize(arg);
        result = r;
        text = r.name;
        break;
      }
      case "resolve": {
        const r = await client.resolve(arg);
        result = r;
        no = r.address === null;
        text = lines([["name", r.name], ["address", r.address], ["expired", r.expired], ["in grace", r.inGrace], ["block", r.block]], r.warnings);
        break;
      }
      case "records": {
        const r = await client.records(arg, args.length > 1 ? args.slice(1) : undefined);
        result = r;
        text = lines([["name", r.name], ...Object.entries(r.records).map(([k, v]): Row => [k, v === "" ? null : v]), ["url usable", r.url.value === "" ? null : r.url.valid]]);
        break;
      }
      case "reverse": {
        const r = await client.reverse(arg);
        result = r;
        no = r.name === null;
        text = lines([["address", r.address], ["name", r.name], ["confirmed", r.forwardConfirmed], ["expired", r.expired], ["block", r.block]], r.warnings);
        break;
      }
      case "owner": {
        const r = await client.owner(arg);
        result = r;
        no = !r.registered;
        text = lines([["name", r.name], ["registered", r.registered], ["registry owner", r.registryOwner], ["token owner", r.tokenOwner], ["tld holder", r.tldHolder], ["expired", r.expired]]);
        break;
      }
      case "expiry": {
        const r = await client.expiry(arg);
        result = r;
        text = lines([["name", r.name], ["applies", r.applies], ["registration", r.registration], ["expires", r.expiresAt], ["expired", r.expired], ["in grace", r.inGrace]]);
        break;
      }
      case "available": {
        const r = await client.available(arg);
        result = r;
        no = r.available !== true;
        text = lines([["name", r.name], ["available", r.available], ["reason", r.reason]]);
        break;
      }
      case "mailbox": {
        const r = await client.mailbox(arg);
        result = r;
        no = !r.hasMailbox;
        text = lines([["input", r.input], ["address", r.address], ["has mailbox", r.hasMailbox], ["keys version", r.keysVersion], ["keys block", r.keysBlock]], r.warnings);
        break;
      }
      default: {
        const r = await client.site(arg, args[1] ?? "");
        result = r;
        no = r.state !== "site";
        text = lines([["name", r.name], ["state", r.state], ["record from", r.recordName], ["url", r.url], ["registered", r.registered]]);
      }
    }
    io.stdout.write(json ? `${JSON.stringify({ ok: true, command, result })}\n` : `${text}\n`);
    return no ? EXIT.no : EXIT.ok;
  } catch (e) {
    return emitError(toOnsError(e));
  }
}
