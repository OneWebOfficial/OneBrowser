/**
 * The single map from contract custom errors (and a few revert strings / wallet errors) to
 * human sentences, plus helpers that turn anything thrown by viem into a `OneError`.
 */
import { type Abi, type Hex } from "viem";
type AbiError = Extract<Abi[number], {
    type: "error";
}>;
/** Codes for errors raised by the library itself (not by a contract). */
export type ClientErrorCode = "InvalidInput" | "WrongNetwork" | "PriceIncreased" | "NotOwner" | "NotHolder" | "NotProtocolOwner" | "NoResolver" | "CommitmentNotReady" | "CommitmentExpired" | "UserRejected" | "DeploymentMismatch" | "TransactionReverted" | "ReceiptTimeout" | "InFlight" | "SendUncertain" | "CommitmentMismatch" | "RpcUnavailable" | "NoWallet" | "WalletNotAuthorized" | "Unknown";
/** Error type thrown by every library function. `message` is always a sentence fit for users. */
export declare class OneError extends Error {
    /** A contract error name (e.g. `Reserved`) or a ClientErrorCode. */
    readonly code: string;
    /** Decoded contract error arguments, when the error came from a contract. */
    readonly args: readonly unknown[];
    /** Extra structured details (e.g. the new price for `PriceIncreased`). */
    readonly details: Record<string, unknown>;
    constructor(code: string, message: string, opts?: {
        args?: readonly unknown[];
        details?: Record<string, unknown>;
        cause?: unknown;
    });
}
/**
 * Contract custom error name -> sentence. Arguments are the decoded error arguments.
 * Keep the sentences short, plain and actionable.
 */
export declare const CONTRACT_ERROR_SENTENCES: Readonly<Record<string, (args: readonly unknown[]) => string>>;
/** Plain revert strings (require messages) -> sentence. Matched by prefix. */
export declare const REVERT_STRING_SENTENCES: ReadonlyArray<[prefix: string, sentence: string]>;
/** Client error code -> default sentence. */
export declare const CLIENT_ERROR_SENTENCES: Readonly<Record<ClientErrorCode, string>>;
/** Every custom error of every contract the app talks to, deduplicated by signature. */
export declare const ALL_ERRORS_ABI: readonly AbiError[];
/** The sentence for a contract error name and its arguments. */
export declare function contractErrorSentence(errorName: string, args?: readonly unknown[]): string;
/** The sentence for a plain revert string. */
export declare function revertStringSentence(reason: string): string;
/** Decodes revert data against every known error (plus Error(string) and Panic). */
export declare function decodeRevertData(data: Hex): {
    errorName: string;
    args: readonly unknown[];
} | null;
/**
 * Converts anything thrown by viem, a wallet or this library into a OneError with a
 * human sentence. Already-converted OneErrors are returned unchanged.
 */
export declare function toOneError(err: unknown): OneError;
/** Shorthand for library-raised errors. */
export declare function clientError(code: ClientErrorCode, message?: string, details?: Record<string, unknown>): OneError;
export {};
