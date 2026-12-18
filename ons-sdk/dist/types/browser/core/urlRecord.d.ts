/**
 * Parse the value of an ONS `url` record. Only absolute https: addresses without credentials count;
 * `allowLocalHttp` (tests only) also accepts plain http to the IPv4 loopback address.
 */
export declare function validateUrlRecord(value: string, opts?: {
    allowLocalHttp?: boolean;
}): URL | null;
/** Record address + what the user typed after the name. The record's own path is kept as the base. */
export declare function destinationFor(record: URL, rest: string): string;
