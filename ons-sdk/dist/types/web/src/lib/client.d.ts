/**
 * Low-level read helpers shared by read.ts, write.ts and discover.ts.
 */
import { type Abi, type Address, type Chain, type PublicClient } from "viem";
import type { ChainConfig } from "../config/chains.js";
export type { PublicClient };
export declare const ZERO_ADDRESS: Address;
/** A contract read description. */
export interface ReadCall {
    address: Address;
    abi: Abi | readonly unknown[];
    functionName: string;
    args?: readonly unknown[];
}
/** Outcome of one read in a batch. */
export type ReadResult<T = unknown> = {
    ok: true;
    value: T;
} | {
    ok: false;
    error: unknown;
};
/**
 * True if Multicall3 is configured for the chain and has code there (checked once per client).
 * A failed check is not remembered: the next call asks again (a single network error must not
 * switch the whole session to single reads).
 */
export declare function hasMulticall3(client: PublicClient, chain: ChainConfig): Promise<boolean>;
/**
 * True when a direct read failed because the contract itself answered with a revert: decoded
 * revert data, an explicit "execution reverted" signal, or a call that returned nothing.
 * Anything else from viem — HTTP 429 / 5xx, timeouts, socket errors, JSON-RPC errors such as
 * -32603 "internal error" (which viem itself maps to a "revert" when it has no data) — is not.
 */
export declare function isGenuineRevert(e: unknown): boolean;
/**
 * True when a read failed for any reason other than a genuine contract revert (see
 * `isGenuineRevert`). Only viem errors are judged; anything else (e.g. a test double's plain
 * Error) counts as a contract failure.
 */
export declare function isTransportFailure(e: unknown): boolean;
export interface ReadManyOptions {
    /** Max calls per Multicall3 request (default 40; requests also stay under ~8 KB of calldata). */
    chunkSize?: number;
    /** Max reads in flight without Multicall3 (default 4). */
    concurrency?: number;
    /** Retries of a request that failed at the transport level (default 3), with backoff. */
    retries?: number;
    /** First backoff (default 600 ms, doubled per retry). */
    backoffMs?: number;
    /** Test hook. */
    sleep?: (ms: number) => Promise<void>;
}
/**
 * Reads several contract values. Uses Multicall3 when it exists on the chain (requests of at most
 * `chunkSize` calls, one after the other), otherwise single reads with at most `concurrency` in
 * flight, so a long list never bursts the relay's rate limit.
 *
 * A contract that reverts (or returns nothing) gives `{ ok: false }`: that is the chain's answer.
 * A transport failure (429, 5xx, timeout…) is retried with backoff and then THROWN as
 * OneError("RpcUnavailable"): it must never be read as chain state ("no owner", "0").
 */
export declare function readMany(client: PublicClient, chain: ChainConfig, calls: readonly ReadCall[], blockNumber?: bigint, opts?: ReadManyOptions): Promise<ReadResult[]>;
/** The value of a successful read, or throws its error. */
export declare function must<T>(r: ReadResult | undefined): T;
/** The value of a successful read, or `fallback` when it failed. */
export declare function orElse<T>(r: ReadResult | undefined, fallback: T): T;
/** Latest block number and timestamp, read together so a lookup is a consistent snapshot. */
export declare function latestBlock(client: PublicClient): Promise<{
    number: bigint;
    timestamp: bigint;
}>;
/** viem Chain object for a ChainConfig. */
export declare function viemChain(chain: ChainConfig, rpcUrl?: string): Chain;
/**
 * A PublicClient for reads. In the browser `rpcUrl` defaults to the chain's same-origin relay
 * path; pass an absolute URL in Node. Batching is off: requests are sent one call at a time
 * (Promise.all fan-out happens in readMany only where needed). CCIP-read is off: the app never
 * fetches a third-party gateway on behalf of a resolver (see lib/naming/ens.ts).
 */
export declare function makePublicClient(chain: ChainConfig, rpcUrl?: string): PublicClient;
