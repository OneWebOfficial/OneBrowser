import { OnsError } from "./errors.js";
import { type ChainConfig } from "./lib.js";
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
    url: {
        value: string;
        valid: boolean;
        href: string | null;
    };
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
/** Maps anything a read can throw to an OnsError. Never keeps text that could carry the endpoint. */
export declare function toOnsError(e: unknown): OnsError;
export declare class OnsClient {
    readonly chain: ChainConfig;
    private readonly client;
    private readonly rpc;
    private checked;
    constructor(opts?: OnsClientOptions);
    /** Requests sent to the endpoint so far. */
    get requests(): number;
    /** Refuses an endpoint that is not the chain asked for (once per client). */
    private ready;
    private run;
    /** Pure, no request. */
    normalize(input: string): NormalizeAnswer;
    resolve(input: string): Promise<ResolveAnswer>;
    records(input: string, keys?: readonly string[]): Promise<RecordsAnswer>;
    reverse(address: string): Promise<ReverseAnswer>;
    owner(input: string): Promise<OwnerAnswer>;
    expiry(input: string): Promise<ExpiryAnswer>;
    available(input: string): Promise<AvailableAnswer>;
    mailbox(input: string): Promise<MailboxAnswer>;
    /**
     * Where the name points as a site, by the One Browser rule (`browser/core/resolver.ts`, the
     * same code): its own `url` record, else a parent's down to the second level, only for live
     * names, https only. `rest` is what would follow the name (a path, "?q", "#x").
     */
    site(input: string, rest?: string): Promise<SiteAnswer>;
}
/** The keys `records` asks for when none are given. */
export declare const DEFAULT_RECORD_KEYS: readonly string[];
