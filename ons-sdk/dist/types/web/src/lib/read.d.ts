/**
 * Read-only lookups. Every function takes a viem PublicClient and the chain config, reads a
 * consistent snapshot (one block number for all calls) and returns a fully typed object.
 * No function here sends a transaction or needs a wallet.
 */
import { type Address, type Hex } from "viem";
import type { ChainConfig } from "../config/chains.js";
import { type PublicClient } from "./client.js";
import { OneError } from "./errors.js";
import { effectiveYearlyPrice, type PendingChange } from "./pricing.js";
/** Fixed protocol constants (compile-time constants in the contracts; verified by the integration tests). */
export declare const PROTOCOL_CONSTANTS: {
    readonly gracePeriod: bigint;
    readonly minRegistrationDuration: bigint;
    readonly maxRegistrationHorizon: bigint;
    readonly minCommitmentAge: 60n;
    readonly maxCommitmentAge: 86400n;
    readonly priceIncreaseDelay: bigint;
    readonly unregisteredPremiumDelay: 86400n;
    readonly protocolSharePercent: 15n;
};
/** Snapshot the values were read at. */
export interface Snapshot {
    blockNumber: bigint;
    /** Block timestamp (seconds). */
    timestamp: bigint;
}
/** Minimal facts about a TLD, embedded in name lookups. */
export interface TldRef {
    label: string;
    tldId: bigint;
    exists: boolean;
    holder: Address | null;
    registrar: Address | null;
    controller: Address | null;
}
/** Registration state of a second-level name `label.tld`. */
export interface SecondLevelInfo {
    name: string;
    label: string;
    tld: string;
    tokenId: bigint;
    /** True when this describes an ancestor of the looked-up name (the name is a subname). */
    isAncestor: boolean;
    /** Registered and not past expiry + grace period. */
    exists: boolean;
    /** Holder of the name NFT (null once expired or never registered). */
    tokenOwner: Address | null;
    /** Registrar expiry timestamp (0 if never registered). */
    expires: bigint;
    /** Past expiry (also true in the grace period). */
    expired: boolean;
    /** Expired but within the 90-day grace period (renewable by anyone; not registrable). */
    inGracePeriod: boolean;
    /** When the grace period ends (expires + 90 days; 0 if never registered). */
    graceEndsAt: bigint;
    /** Open for registration (controller.available). */
    available: boolean;
    /** 0-based length tier. */
    tier: number;
    /** Current yearly price = max(tier, premium, floor). */
    yearlyPriceWei: bigint;
    tierPriceWei: bigint;
    premiumWei: bigint;
    floorWei: bigint;
    /** Pending (scheduled, not yet effective) increases that affect this name's price. */
    pendingChanges: PendingChange[];
    /** Yearly price once every pending increase has landed. */
    yearlyPriceAfterPendingWei: bigint;
    controller: Address;
    registrar: Address;
}
export interface NameLookup extends Snapshot {
    /** Exactly what was typed. */
    input: string;
    /** ENSIP-15 normalised name (always display this). */
    name: string;
    labels: string[];
    /** 1 = TLD, 2 = second level, 3+ = subname. */
    level: number;
    node: Hex;
    /** Owner of the node in the ENS registry (zero address if none). */
    registryOwner: Address;
    /** Resolver set in the registry (zero address if none). */
    resolver: Address;
    /** Address record (coin type 60) on the resolver; null if none or the resolver fails. */
    resolvedAddress: Address | null;
    /** The TLD this name lives under. */
    tld: TldRef;
    /** For level >= 2: registration of the name itself (level 2) or of its second-level ancestor. */
    registration: SecondLevelInfo | null;
    /** The (ancestor) registration has expired: any address shown must be labelled as such. */
    expired: boolean;
    /** The (ancestor) registration is in its grace period. */
    inGrace: boolean;
    /** Human warnings the UI should show next to the result. */
    warnings: string[];
}
/**
 * Everything about a name: registry owner, resolver, address, and (for second-level names and
 * the ancestors of subnames) registration, expiry, availability and price including pending
 * changes. Throws OneError("InvalidInput") with the normalisation reason for an invalid name.
 */
export declare function lookupName(client: PublicClient, chain: ChainConfig, input: string): Promise<NameLookup>;
export interface TierInfo {
    /** 0-based tier (0 = 1 character … 5 = 6+ characters). */
    tier: number;
    /** Effective yearly tier price (before the floor is applied). */
    priceWei: bigint;
    pending: PendingChange | null;
}
export interface TldLookup extends Snapshot {
    input: string;
    label: string;
    /** Meets TLDFactory.validTld (a-z, 0-9, hyphen, 1–63). */
    valid: boolean;
    tldId: bigint;
    node: Hex;
    exists: boolean;
    holder: Address | null;
    registrar: Address | null;
    controller: Address | null;
    reserved: boolean;
    /** Current public one-time mint price (null if the label is not a valid TLD). */
    mintPriceWei: bigint | null;
    /** 0-based mint tier, null if invalid. */
    mintTier: number | null;
    /** Pending increase of this label's mint tier. */
    pendingMintTier: PendingChange | null;
    /** Can be minted publicly right now (valid, not reserved, not existing, no registry record). */
    mintable: boolean;
    /** The TLD's six yearly name tier prices (null if it does not exist). */
    tiers: TierInfo[] | null;
    floorWei: bigint;
    /** Block of the last transfer of the TLD NFT (0 if never). */
    lastTransferBlock: bigint;
}
/** Everything about a TLD label: holder, contracts, reserved, mint price, name tier prices. */
export declare function lookupTld(client: PublicClient, chain: ChainConfig, input: string): Promise<TldLookup>;
export interface AddressLookup extends Snapshot {
    address: Address;
    /** The name exactly as stored in the reverse record ("" if none). Show only when forwardConfirmed. */
    storedName: string;
    /** The normalised primary name, or null when there is none or it is not confirmed. */
    name: string | null;
    /** True only if the stored name is normalised and resolves back to this address. */
    forwardConfirmed: boolean;
    /** Who did the forward check: the OneLookup contract (ASCII) or this library (non-ASCII). */
    checkedBy: "contract" | "client" | "none";
    /**
     * The confirmed name's registration (or its second-level ancestor's) has expired. Registry and
     * resolver records survive expiry, so an expired name can still be forward-confirmed: the UI
     * must label it wherever it is shown.
     */
    expired: boolean;
    /** Expired but within the 90-day grace period. */
    inGrace: boolean;
    /** Expiry of the (ancestor) registration; null when unknown or not applicable. */
    expires: bigint | null;
    /** Human warnings to show next to the name (empty when nothing to say). */
    warnings: string[];
}
/**
 * The primary (reverse) name of an address, read at one pinned block. Uses OneLookup.reverse;
 * for a non-ASCII stored name (which the contract never confirms) the forward check is done
 * here after ENSIP-15 normalisation. `name` is non-null only when forward-confirmed. A confirmed
 * name whose registration has expired is still returned, flagged `expired` / `inGrace` with a
 * warning.
 */
export declare function lookupAddress(client: PublicClient, chain: ChainConfig, address: string): Promise<AddressLookup>;
export interface TextRecords {
    name: string;
    node: Hex;
    resolver: Address;
    /** key -> value ("" when unset or the resolver fails). */
    records: Record<string, string>;
}
/** Text records `keys` of `name` from its resolver. */
export declare function getTextRecords(client: PublicClient, chain: ChainConfig, name: string, keys: readonly string[]): Promise<TextRecords>;
export interface ProtocolConfig extends Snapshot {
    owner: Address;
    feeRecipient: Address;
    floorWei: bigint;
    pendingFloor: PendingChange | null;
    /** Six one-time TLD mint tiers (index 0 = 1 character … 5 = 6+). */
    mintTiers: {
        tier: number;
        priceWei: bigint;
        pending: PendingChange | null;
    }[];
    reservedCount: bigint;
    baseURI: string;
    /** ETH held by the factory (TLD mint fees not yet withdrawn). */
    mintFeesWei: bigint;
    constants: {
        minFloorWei: bigint;
        maxFloorWei: bigint;
        floorIncreaseDelay: bigint;
        mintTierIncreaseDelay: bigint;
        minCommitmentAge: bigint;
        maxCommitmentAge: bigint;
        gracePeriod: bigint;
        minRegistrationDuration: bigint;
        maxRegistrationHorizon: bigint;
        priceIncreaseDelay: bigint;
        unregisteredPremiumDelay: bigint;
        protocolSharePercent: bigint;
    };
}
/** Protocol-wide configuration from the factory. */
export declare function getProtocolConfig(client: PublicClient, chain: ChainConfig): Promise<ProtocolConfig>;
export interface NameQuote extends Snapshot {
    kind: "registration" | "renewal";
    name: string;
    label: string;
    tld: string;
    controller: Address;
    durationSeconds: bigint;
    /** Yearly price used (max of tier, premium, floor). */
    yearlyPriceWei: bigint;
    tier: number;
    /** Exact price in wei, read from controller.rentPrice at `blockNumber`. */
    priceWei: bigint;
    /** Name available for registration (registration quotes). */
    available: boolean;
    /** Current expiry (0 if never registered). */
    currentExpiry: bigint;
    /** Expiry after the action: now + duration (registration) or currentExpiry + duration (renewal). */
    newExpiry: bigint;
    /** The new expiry would exceed now + 10 years (the contract refuses `DurationTooLong`). */
    exceedsHorizon: boolean;
    pendingChanges: PendingChange[];
    /** Price for the same duration once pending increases land. */
    priceAfterPendingWei: bigint;
}
/** Exact registration price for `name` (label.tld) and duration, with the inputs used. */
export declare function quoteRegistration(client: PublicClient, chain: ChainConfig, name: string, durationSeconds: bigint): Promise<NameQuote>;
/** Exact renewal price for `name` (label.tld) and duration, with the inputs used. */
export declare function quoteRenewal(client: PublicClient, chain: ChainConfig, name: string, durationSeconds: bigint): Promise<NameQuote>;
export interface TldMintQuote extends Snapshot {
    label: string;
    valid: boolean;
    reserved: boolean;
    exists: boolean;
    mintable: boolean;
    tier: number | null;
    /** Exact one-time public mint price (null if the label is invalid). */
    priceWei: bigint | null;
    pending: PendingChange | null;
    /** Floor price: the lowest allowed value for each of the six initial yearly name tiers. */
    floorWei: bigint;
}
/** Exact public mint price of a TLD label. */
export declare function quoteTldMint(client: PublicClient, chain: ChainConfig, label: string): Promise<TldMintQuote>;
export interface ControllerBalances extends Snapshot {
    tld: string;
    controller: Address;
    holder: Address | null;
    balanceWei: bigint;
    protocolBalance: bigint;
    holderBalance: bigint;
    totalOwed: bigint;
    /** balance == protocolBalance + holderBalance + totalOwed (the controller invariant). */
    solvent: boolean;
    /** Amount owed to `account` from before a TLD transfer. */
    owed: (account: Address) => Promise<bigint>;
}
/** Revenue balances of a TLD's controller. */
export declare function getControllerBalances(client: PublicClient, chain: ChainConfig, tld: string): Promise<ControllerBalances>;
export interface ControllerBalanceRow {
    controller: Address;
    protocolBalance: bigint;
    holderBalance: bigint;
    totalOwed: bigint;
}
/** Protocol, holder and owed balances of many controllers in one batched read. */
export declare function readControllerBalancesMany(client: PublicClient, chain: ChainConfig, controllers: readonly Address[]): Promise<ControllerBalanceRow[]>;
/**
 * Whether each label is on the factory's reserved list. A valid TLD label (a–z, 0–9, hyphen) is
 * used lowercased as is (the xn-- form of IDN TLDs included); anything else is ENSIP-15
 * normalised first. An invalid label is reported with `reserved: null` and its reason.
 */
export declare function readReservedMany(client: PublicClient, chain: ChainConfig, labels: readonly string[]): Promise<{
    input: string;
    label: string | null;
    reserved: boolean | null;
    reason?: string;
}[]>;
/**
 * Checks that the configured addresses form one deployment on the connected chain: chain id,
 * code at every address, factory.ens() == registry, factory.reverseRegistrar() ==
 * reverseRegistrar, the reverse registrar's default resolver == the configured resolver, and the
 * lookup helper wired to the same contracts. The UI must refuse to operate when this throws
 * (design "Safety rules"); use `assertDeploymentVerified` to gate on a cached result.
 */
export declare function verifyDeployment(client: PublicClient, chain: ChainConfig): Promise<void>;
/**
 * `verifyDeployment`, run once per client and chain: concurrent and later callers share the same
 * promise. A failure is not cached (the next call checks again); pass `force` to re-check after a
 * success. Every page and every write must wait for this to resolve.
 */
export declare function assertDeploymentVerified(client: PublicClient, chain: ChainConfig, opts?: {
    force?: boolean;
}): Promise<void>;
/** Re-export for convenience. */
export { OneError, effectiveYearlyPrice };
