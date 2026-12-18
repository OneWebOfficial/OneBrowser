export interface CliIo {
    stdout: {
        write(s: string): unknown;
    };
    stderr: {
        write(s: string): unknown;
    };
    env?: Record<string, string | undefined>;
    fetch?: typeof fetch;
    sleep?: (ms: number) => Promise<void>;
}
export declare const EXIT: {
    readonly ok: 0;
    readonly no: 1;
    readonly usage: 2;
    readonly endpoint: 3;
    readonly other: 4;
};
export declare const USAGE: string;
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
export declare function parseArgs(argv: readonly string[]): Parsed;
export declare function main(argv: readonly string[], io: CliIo): Promise<number>;
export {};
