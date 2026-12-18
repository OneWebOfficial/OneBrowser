import type { OnsReader, Resolution } from "./types.js";
export interface ResolverOptions {
    onsBase: string;
    /** How long a successful answer is reused. Default 60,000. */
    ttlMs?: number;
    /** Limit for one resolve call as a whole (lookup, record read and subname walk). Default 5,000. */
    timeoutMs?: number;
    /** Tests only: also accept http://127.0.0.1 records. */
    allowLocalHttp?: boolean;
    now?: () => number;
}
/** The one rule for the lit chip ("Web3 Version"): the name has a site, or is registered. */
export declare function offersOnsVersion(r: Resolution): boolean;
/** Turns an ONS name into a destination. Never throws; only successful answers are cached. */
export declare class OnsResolver {
    private readonly reader;
    private readonly opts;
    private readonly ttlMs;
    private readonly timeoutMs;
    private readonly now;
    private readonly cache;
    private readonly inflight;
    constructor(reader: OnsReader, opts: ResolverOptions);
    /** Forgets every cached answer and every read in progress (the source of answers changed). */
    clear(): void;
    resolve(name: string, rest: string): Promise<Resolution>;
    /** For the lit tab: true only when the name is registered. */
    hasOnsVersion(name: string): Promise<boolean>;
    private find;
    private remember;
    /** The limit is per call; a stuck read is forgotten so the next call starts a fresh one. */
    private withTimeout;
    private read;
}
