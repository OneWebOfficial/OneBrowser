import { type Hex } from "viem";
/** Longest accepted name in UTF-8 bytes (same bound as OneLookup.MAX_NAME_LENGTH). */
export declare const MAX_NAME_BYTES = 255;
export type NormalizeResult = {
    ok: true;
    name: string;
    labels: string[];
} | {
    ok: false;
    reason: string;
};
/**
 * ENSIP-15 normalisation. Leading/trailing whitespace is trimmed; anything else that is not
 * already normalisable (confusables, mixed scripts, disallowed characters, empty labels,
 * names over 255 bytes) is rejected with a human-readable reason.
 */
export declare function normalizeName(input: string): NormalizeResult;
/** Normalises or throws an Error carrying the reason. */
export declare function normalizeOrThrow(input: string): {
    name: string;
    labels: string[];
};
/** keccak256 of the UTF-8 bytes of a single label (no `[hash]` label decoding). */
export declare function labelhash(label: string): Hex;
/** Standard ENS namehash of an already-normalised name. The empty string is the root (0x00…00). */
export declare function namehash(name: string): Hex;
/** ERC-721 token id of a label in a TLD registrar or in the factory: uint256(labelhash). */
export declare function tokenId(label: string): bigint;
/** Mirror of TLDFactory.validTld: 1–63 bytes of `a-z`, `0-9` or `-`. */
export declare function isValidTldLabel(label: string): boolean;
/**
 * Character count as the contracts see it (ENS StringUtils.strlen counts Unicode code points
 * by UTF-8 lead byte), used for the length tiers.
 */
export declare function strlen(label: string): number;
export interface SplitName {
    /** All labels, leftmost first. */
    labels: string[];
    /** Number of labels: 1 = TLD, 2 = second-level name, 3+ = subname. */
    level: number;
    /** Rightmost label. */
    tld: string;
    /** Leftmost label. */
    label: string;
    /** Everything after the first label ("" for a TLD). */
    parent: string;
    /** For level >= 2: the `label.tld` second-level ancestor (the name itself when level = 2). */
    secondLevel: {
        label: string;
        tld: string;
        name: string;
    } | null;
}
/** Splits an already-normalised name. Throws on an empty name or empty label. */
export declare function splitName(name: string): SplitName;
export type ExactResult = {
    ok: true;
    name: string;
    labels: string[];
    normalised: string;
} | {
    ok: false;
    reason: string;
};
/**
 * A name exactly as typed: accepted only when it differs from its normalised form by ASCII capitals
 * alone, has at least two labels, and its last label (the ending, enforced `a-z0-9-` by the
 * factory) has no capital. Look-alikes, invisible characters, non-ASCII case tricks, empty labels,
 * surrounding spaces and over-long names are refused. `name` is the input, unchanged.
 */
export declare function exactName(input: string): ExactResult;
/** The namehash of a name exactly as typed (the as-typed labels hashed as they are); throws when `exactName` refuses it. */
export declare function exactNamehash(name: string): Hex;
