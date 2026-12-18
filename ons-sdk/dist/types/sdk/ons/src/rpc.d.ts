/**
 * JSON-RPC transport for viem: ONE request at a time, a small pause between requests, a timeout
 * per request, a bounded answer, and no error text that contains the endpoint (it often carries
 * an API key). `https` only, except for the loopback address (a local node, the tests).
 */
import { type Transport } from "viem";
export declare const DEFAULT_RPC_URL = "https://ons.works/rpc";
export declare const DEFAULT_DELAY_MS = 150;
export declare const DEFAULT_TIMEOUT_MS = 20000;
export declare const MAX_RESPONSE_BYTES: number;
export interface RpcOptions {
    url: string;
    /** Pause between two requests, default 150. */
    delayMs?: number;
    /** Per request, default 20 000. */
    timeoutMs?: number;
    fetch?: typeof fetch;
    sleep?: (ms: number) => Promise<void>;
}
export declare function checkRpcUrl(url: string): URL;
export interface RpcTransport {
    transport: Transport;
    /** Requests sent so far (tests, `--verbose`). */
    readonly count: () => number;
}
export declare function createRpcTransport(o: RpcOptions): RpcTransport;
