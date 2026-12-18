/** Every failure of this package is an OnsError with a stable `code` (documented in the README). */
export type OnsErrorCode = "USAGE" | "INVALID_NAME" | "INVALID_ADDRESS" | "INVALID_RPC_URL" | "RPC_UNAVAILABLE" | "WRONG_CHAIN" | "NOT_DEPLOYED" | "READ_FAILED" | "INTERNAL";
export declare class OnsError extends Error {
    readonly code: OnsErrorCode;
    constructor(code: OnsErrorCode, message: string, opts?: {
        cause?: unknown;
    });
}
