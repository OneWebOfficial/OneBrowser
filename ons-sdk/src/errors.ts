/** Every failure of this package is an OnsError with a stable `code` (documented in the README). */
export type OnsErrorCode =
  | "USAGE" // wrong command line (CLI only)
  | "INVALID_NAME" // the name does not normalise (ENSIP-15)
  | "INVALID_ADDRESS"
  | "INVALID_RPC_URL"
  | "RPC_UNAVAILABLE" // timeout, HTTP error, rate limit, unreadable answer
  | "WRONG_CHAIN" // the endpoint is not the chain asked for
  | "NOT_DEPLOYED" // this chain has no such contract (for example no ONS Mail)
  | "READ_FAILED" // the chain answered, but not in a form the library trusts
  | "INTERNAL";

export class OnsError extends Error {
  readonly code: OnsErrorCode;
  constructor(code: OnsErrorCode, message: string, opts: { cause?: unknown } = {}) {
    super(message, opts.cause === undefined ? undefined : { cause: opts.cause });
    this.name = "OnsError";
    this.code = code;
  }
}
