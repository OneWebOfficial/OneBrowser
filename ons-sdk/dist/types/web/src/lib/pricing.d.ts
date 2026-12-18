export declare const SECONDS_PER_YEAR: bigint;
export declare const TIER_COUNT = 6;
/** Length tier (0-based) of a label: min(strlen, 6) - 1, as TierPricing.tierOf / TLDFactory.mintPrice. */
export declare function tierOf(label: string): number;
/** Human tier name for a 0-based tier: "1 character", …, "6+ characters". */
export declare function tierLabel(tier: number): string;
/**
 * The app's suggested yearly name prices for a newly minted TLD, by name length (1, 2, 3, 4, 5,
 * 6+ characters): 100, 10, 1, 0.1, 0.01 and 0.001 ETH. A web app default only, not a protocol
 * rule: the contracts take any six prices at or above the floor, and the holder can change them.
 */
export declare const SUGGESTED_YEARLY_TIERS_WEI: readonly bigint[];
/** The six suggested yearly prices for a new TLD, each raised to the floor if the floor is higher. */
export declare function suggestedYearlyTiers(floorWei: bigint): bigint[];
/** max(tier price, premium, floor), as TierPricing.yearlyPrice. */
export declare function effectiveYearlyPrice(tierPriceWei: bigint, premiumWei: bigint, floorWei: bigint): bigint;
/** yearly * duration / 365 days, rounded down, as TierPricing.rentPrice. */
export declare function rentPrice(yearlyWei: bigint, durationSeconds: bigint): bigint;
/** The 15% protocol share of a payment, as TLDController._accrue (rounded down). */
export declare function protocolShare(costWei: bigint): bigint;
/** The 85% holder share of a payment (the remainder after the protocol share). */
export declare function holderShare(costWei: bigint): bigint;
/** A scheduled, not yet effective price increase. */
export interface PendingChange {
    kind: "tier" | "premium" | "floor" | "mintTier";
    /** New value in wei once effective. */
    valueWei: bigint;
    /** Unix timestamp (seconds) when it takes effect. */
    effectiveAt: bigint;
}
/**
 * The yearly price once every listed pending increase has landed (pending increases only ever
 * raise a component; decreases are immediate on chain).
 */
export declare function yearlyPriceAfterPending(current: {
    tierPriceWei: bigint;
    premiumWei: bigint;
    floorWei: bigint;
}, pending: readonly PendingChange[]): bigint;
/** Formats wei as ETH with up to `maxDecimals` decimals (trailing zeros trimmed, rounded down). */
export declare function formatEth(wei: bigint, maxDecimals?: number): string;
/** How a freshly read price compares with the price the user approved earlier. */
export interface PriceChange {
    direction: "up" | "down" | "same";
    fromWei: bigint;
    toWei: bigint;
    /** |toWei - fromWei| */
    differenceWei: bigint;
}
/** Compares the approved price with the fresh one (increases need a new approval; decreases are just shown). */
export declare function priceChangeFrom(approvedWei: bigint, currentWei: bigint): PriceChange;
