/**
 * The read-only ONS client. Every answer is plain JSON data (no bigint, no class). Names are
 * ENSIP-15 normalised first, exactly as the web app does (see "Names" in the README): the
 * contracts hash whatever bytes they are given, so `Alice.one` and `alice.one` would be two
 * different names there; the apps, and this package, only ever look up the normalised form.
 */
import { createPublicClient, getAddress, isAddress, type Address } from "viem";
import { OnsError } from "./errors";
import {
  MAINNET,
  OneError,
  OnsResolver,
  ZERO_ADDRESS,
  getTextRecords,
  lookupAddress,
  lookupName,
  normalizeName,
  oneKeyRegistryAbi,
  validateUrlRecord,
  viemChain,
  type ChainConfig,
  type PublicClient,
} from "./lib";
import { DEFAULT_DELAY_MS, DEFAULT_RPC_URL, createRpcTransport, type RpcOptions } from "./rpc";

export interface OnsClientOptions {
  /** Default: the public relay `https://ons.works/rpc` (read methods only, rate limited). */
  rpcUrl?: string;
  /** Default: Ethereum mainnet. Another chain only for a local test chain (`localChainFromFile`). */
  chain?: ChainConfig;
  delayMs?: number;
  timeoutMs?: number;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}

export interface NormalizeAnswer {
  input: string;
  name: string;
  labels: string[];
}

export interface Snap {
  /** Block the answer was read at. */
  block: number;
  /** Timestamp of that block (unix seconds). */
  timestamp: number;
}

export interface ResolveAnswer extends Snap {
  /** What was asked, present only when it differs from the normalised `name`. */
  input?: string;
  name: string;
  /** The address record, or null when there is none (or the resolver fails). */
  address: string | null;
  resolver: string | null;
  /** The (ancestor) registration has expired: the address must not be trusted. */
  expired: boolean;
  inGrace: boolean;
  warnings: string[];
}

export interface RecordsAnswer {
  /** What was asked, present only when it differs from the normalised `name`. */
  input?: string;
  name: string;
  resolver: string | null;
  /** Raw values, "" when unset. */
  records: Record<string, string>;
  /** The `url` record under the One Browser rule (https only, no credentials, no local targets). */
  url: { value: string; valid: boolean; href: string | null };
}

export interface ReverseAnswer extends Snap {
  address: string;
  /** The primary name; null when there is none or it is not confirmed both ways. */
  name: string | null;
  storedName: string;
  forwardConfirmed: boolean;
  expired: boolean;
  inGrace: boolean;
  warnings: string[];
}

export interface OwnerAnswer extends Snap {
  /** What was asked, present only when it differs from the normalised `name`. */
  input?: string;
  name: string;
  /** 1 = TLD, 2 = second-level name, 3+ = subname. */
  level: number;
  /** Owner in the ENS registry (null when none). */
  registryOwner: string | null;
  /** Holder of the name NFT (level >= 2; null when unregistered or expired). */
  tokenOwner: string | null;
  /** Holder of the TLD NFT. */
  tldHolder: string | null;
  registered: boolean;
  expired: boolean;
  inGrace: boolean;
}

export interface ExpiryAnswer extends Snap {
  /** What was asked, present only when it differs from the normalised `name`. */
  input?: string;
  name: string;
  /** False for a TLD (no expiry) or a name whose TLD does not exist. */
  applies: boolean;
  /** The second-level name whose registration governs this name (itself, or the parent of a subname). */
  registration: string | null;
  expires: number | null;
  expiresAt: string | null;
  expired: boolean;
  inGrace: boolean;
  graceEndsAt: number | null;
}

export interface AvailableAnswer extends Snap {
  /** What was asked, present only when it differs from the normalised `name`. */
  input?: string;
  name: string;
  /** True: can be registered now. False: not. Null: not a second-level name, no answer given. */
  available: boolean | null;
  reason: string | null;
}

export interface MailboxAnswer extends Snap {
  /** What was asked (a name, or an address). */
  input: string;
  name: string | null;
  address: string | null;
  /** The address has published oMail keys (OneKeyRegistry.keysOf). No key is returned. */
  hasMailbox: boolean;
  keysVersion: number | null;
  keysBlock: number | null;
  warnings: string[];
}

export interface SiteAnswer {
  /** What was asked, present only when it differs from the normalised `name`. */
  input?: string;
  name: string;
  /** "site": the name leads to an address of its own; "none": it does not. */
  state: "site" | "none";
  /** The name whose `url` record was used (the name itself or a parent). */
  recordName: string | null;
  url: string | null;
  registered: boolean;
}

const addr = (a: string | null | undefined): string | null => (a && a !== ZERO_ADDRESS ? getAddress(a) : null);
const iso = (s: bigint | number): string => new Date(Number(s) * 1000).toISOString();
const MAX_KEYS = 20;
/** `{ input }` when the typed text is not already the normalised name, else nothing. */
const asked = (input: string, name: string): { input?: string } => (input === name ? {} : { input });

/** Maps anything a read can throw to an OnsError. Never keeps text that could carry the endpoint. */
export function toOnsError(e: unknown): OnsError {
  if (e instanceof OnsError) return e;
  if (e instanceof OneError) {
    if (e.code === "InvalidInput") return new OnsError("INVALID_NAME", e.message);
    if (e.code === "RpcUnavailable") return new OnsError("RPC_UNAVAILABLE", e.message);
    return new OnsError("READ_FAILED", e.message);
  }
  const name = e instanceof Error ? e.name : "";
  if (/Http|Timeout|Rpc|Transport|UnknownRpc|LimitExceeded|InternalRpc/.test(name)) {
    return new OnsError("RPC_UNAVAILABLE", "The RPC endpoint did not answer (timeout, rate limit or error).");
  }
  return new OnsError("READ_FAILED", "The chain read failed.");
}

export class OnsClient {
  readonly chain: ChainConfig;
  private readonly client: PublicClient;
  private readonly rpc: ReturnType<typeof createRpcTransport>;
  private checked: Promise<void> | null = null;

  constructor(opts: OnsClientOptions = {}) {
    this.chain = opts.chain ?? MAINNET;
    const url = opts.rpcUrl ?? DEFAULT_RPC_URL;
    // The default endpoint is the shared public relay: never faster than the built-in pause.
    if (opts.rpcUrl === undefined && opts.delayMs !== undefined && opts.delayMs < DEFAULT_DELAY_MS) {
      throw new OnsError("USAGE", `The public relay is shared: the pause between requests must be at least ${DEFAULT_DELAY_MS} ms (use your own endpoint with --rpc or ONS_RPC_URL to go faster).`);
    }
    const ro: RpcOptions = { url, delayMs: opts.delayMs, timeoutMs: opts.timeoutMs, fetch: opts.fetch, sleep: opts.sleep };
    this.rpc = createRpcTransport(ro);
    this.client = createPublicClient({ chain: viemChain(this.chain, url), transport: this.rpc.transport, ccipRead: false }) as PublicClient;
  }

  /** Requests sent to the endpoint so far. */
  get requests(): number {
    return this.rpc.count();
  }

  /** Refuses an endpoint that is not the chain asked for (once per client). */
  private ready(): Promise<void> {
    this.checked ??= (async () => {
      let id: number;
      try {
        id = await this.client.getChainId();
      } catch (e) {
        throw toOnsError(e);
      }
      if (id !== this.chain.chainId) throw new OnsError("WRONG_CHAIN", `The RPC endpoint is chain ${id}, not ${this.chain.chainId}.`);
    })();
    const p = this.checked;
    p.catch(() => {
      if (this.checked === p) this.checked = null; // a failed check is asked again next time
    });
    return p;
  }

  private async run<T>(fn: () => Promise<T>): Promise<T> {
    try {
      await this.ready();
      return await fn();
    } catch (e) {
      throw toOnsError(e);
    }
  }

  /** Pure, no request. */
  normalize(input: string): NormalizeAnswer {
    const r = normalizeName(input);
    if (!r.ok) throw new OnsError("INVALID_NAME", r.reason);
    return { input, name: r.name, labels: r.labels };
  }

  resolve(input: string): Promise<ResolveAnswer> {
    return this.run(async () => {
      const r = await lookupName(this.client, this.chain, input);
      return {
        ...asked(input, r.name),
        name: r.name,
        address: addr(r.resolvedAddress),
        resolver: addr(r.resolver),
        expired: r.expired,
        inGrace: r.inGrace,
        warnings: r.warnings,
        block: Number(r.blockNumber),
        timestamp: Number(r.timestamp),
      };
    });
  }

  async records(input: string, keys: readonly string[] = DEFAULT_RECORD_KEYS): Promise<RecordsAnswer> {
    const list = [...new Set(keys)];
    if (list.length === 0 || list.length > MAX_KEYS) throw new OnsError("USAGE", `Ask for 1 to ${MAX_KEYS} record keys.`);
    for (const k of list) {
      if (k.length === 0 || k.length > 64 || !/^[\x21-\x7e]+$/.test(k)) throw new OnsError("USAGE", "A record key is 1 to 64 printable ASCII characters without spaces.");
    }
    return this.run(async () => {
      const withUrl = list.includes("url") ? list : [...list, "url"];
      const r = await getTextRecords(this.client, this.chain, input, withUrl);
      const records: Record<string, string> = {};
      for (const k of list) records[k] = r.records[k] ?? "";
      const value = r.records.url ?? "";
      const parsed = value === "" ? null : validateUrlRecord(value);
      return {
        ...asked(input, r.name),
        name: r.name,
        resolver: addr(r.resolver),
        records,
        url: { value, valid: parsed !== null, href: parsed?.href ?? null },
      };
    });
  }

  async reverse(address: string): Promise<ReverseAnswer> {
    if (!isAddress(address, { strict: false })) throw new OnsError("INVALID_ADDRESS", "Not a valid Ethereum address.");
    return this.run(async () => {
      const r = await lookupAddress(this.client, this.chain, address);
      return {
        address: r.address,
        name: r.name,
        storedName: r.storedName,
        forwardConfirmed: r.forwardConfirmed,
        expired: r.expired,
        inGrace: r.inGrace,
        warnings: r.warnings,
        block: Number(r.blockNumber),
        timestamp: Number(r.timestamp),
      };
    });
  }

  owner(input: string): Promise<OwnerAnswer> {
    return this.run(async () => {
      const r = await lookupName(this.client, this.chain, input);
      const reg = r.registration;
      const live = r.level >= 2 && reg !== null && reg.exists && (r.level === 2 || r.registryOwner !== ZERO_ADDRESS);
      return {
        ...asked(input, r.name),
        name: r.name,
        level: r.level,
        registryOwner: addr(r.registryOwner),
        tokenOwner: addr(reg?.tokenOwner),
        tldHolder: addr(r.tld.holder),
        registered: live,
        expired: r.expired,
        inGrace: r.inGrace,
        block: Number(r.blockNumber),
        timestamp: Number(r.timestamp),
      };
    });
  }

  expiry(input: string): Promise<ExpiryAnswer> {
    return this.run(async () => {
      const r = await lookupName(this.client, this.chain, input);
      const reg = r.registration;
      const snap = { ...asked(input, r.name), block: Number(r.blockNumber), timestamp: Number(r.timestamp) };
      if (!reg || reg.expires === 0n) {
        return { name: r.name, applies: false, registration: reg?.name ?? null, expires: null, expiresAt: null, expired: false, inGrace: false, graceEndsAt: null, ...snap };
      }
      return {
        name: r.name,
        applies: true,
        registration: reg.name,
        expires: Number(reg.expires),
        expiresAt: iso(reg.expires),
        expired: reg.expired,
        inGrace: reg.inGracePeriod,
        graceEndsAt: Number(reg.graceEndsAt),
        ...snap,
      };
    });
  }

  available(input: string): Promise<AvailableAnswer> {
    return this.run(async () => {
      const r = await lookupName(this.client, this.chain, input);
      const snap = { ...asked(input, r.name), block: Number(r.blockNumber), timestamp: Number(r.timestamp) };
      if (r.level !== 2) return { name: r.name, available: null, reason: "Only second-level names (label.tld) are answered here.", ...snap };
      if (!r.tld.exists) return { name: r.name, available: false, reason: `The TLD .${r.tld.label} does not exist.`, ...snap };
      const reg = r.registration;
      if (!reg) return { name: r.name, available: false, reason: "The TLD has no registrar or controller.", ...snap };
      return { name: r.name, available: reg.available, reason: reg.available ? null : reg.exists ? "Registered." : "Not open for registration (reserved or not available).", ...snap };
    });
  }

  async mailbox(input: string): Promise<MailboxAnswer> {
    const mail = this.chain.mail;
    if (!mail) throw new OnsError("NOT_DEPLOYED", "ONS Mail is not deployed on this chain.");
    const isAddr = isAddress(input.trim(), { strict: false });
    if (!isAddr) this.normalize(input); // fail on a bad name before any request
    return this.run(async () => {
      let name: string | null = null;
      let address: Address | null = null;
      const warnings: string[] = [];
      if (isAddr) address = getAddress(input.trim());
      else {
        const r = await lookupName(this.client, this.chain, input);
        name = r.name;
        warnings.push(...r.warnings);
        address = r.resolvedAddress;
      }
      const head = await this.client.getBlock({ blockTag: "latest" });
      const snap = { block: Number(head.number), timestamp: Number(head.timestamp) };
      if (!address) return { input, name, address: null, hasMailbox: false, keysVersion: null, keysBlock: null, warnings, ...snap };
      const k = (await this.client.readContract({
        address: mail.registry,
        abi: oneKeyRegistryAbi,
        functionName: "keysOf",
        args: [address],
        blockNumber: head.number,
      })) as { identityKey: string; version: number; keysBlock: bigint };
      const has = !/^0x0*$/.test(k.identityKey);
      return {
        input,
        name,
        address,
        hasMailbox: has,
        keysVersion: has ? Number(k.version) : null,
        keysBlock: has ? Number(k.keysBlock) : null,
        warnings,
        ...snap,
      };
    });
  }

  /**
   * Where the name points as a site, by the One Browser rule (`browser/core/resolver.ts`, the
   * same code): its own `url` record, else a parent's down to the second level, only for live
   * names, https only. `rest` is what would follow the name (a path, "?q", "#x").
   */
  async site(input: string, rest = ""): Promise<SiteAnswer> {
    const { name } = this.normalize(input);
    return this.run(async () => {
      let failed = false;
      const reader = {
        lookup: async (n: string) => {
          const r = await lookupName(this.client, this.chain, n).catch((e) => {
            failed = true;
            throw e;
          });
          const reg = r.registration;
          const live = reg !== null && reg.exists && !reg.expired;
          if (r.level < 2) return { registered: false };
          if (r.level === 2) return { registered: live };
          return { registered: live && r.registryOwner !== ZERO_ADDRESS };
        },
        urlRecord: async (n: string) => (await getTextRecords(this.client, this.chain, n, ["url"]).catch((e) => {
          failed = true;
          throw e;
        })).records.url ?? "",
        mintedTlds: async () => {
          throw new Error("not used");
        },
      };
      const resolver = new OnsResolver(reader, { onsBase: "https://ons.works", ttlMs: 0, timeoutMs: 120_000 });
      const res = await resolver.resolve(name, rest);
      if (res.state === "unreachable") throw new OnsError(failed ? "RPC_UNAVAILABLE" : "READ_FAILED", "The name could not be read.");
      if (res.state === "site") return { ...asked(input, name), name, state: "site", recordName: res.recordName, url: res.destination, registered: true };
      return { ...asked(input, name), name, state: "none", recordName: null, url: null, registered: res.registered };
    });
  }
}

/** The keys `records` asks for when none are given. */
export const DEFAULT_RECORD_KEYS: readonly string[] = ["url", "description", "avatar", "email"];
