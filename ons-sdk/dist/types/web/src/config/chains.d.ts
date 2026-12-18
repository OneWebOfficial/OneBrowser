import type { Address } from "viem";
/**
 * Per-chain configuration. Every contract address the app uses comes from here (design
 * "Safety rules"); nothing else in the code base hard-codes an address.
 */
export interface ChainAddresses {
    /** ENSRegistry */
    registry: Address;
    /** TLDFactory (also the TLD ERC-721) */
    factory: Address;
    /** OnePublicResolver (also the reverse registrar's default resolver) */
    resolver: Address;
    /** ENS ReverseRegistrar for addr.reverse */
    reverseRegistrar: Address;
    /** OneLookup read-only helper */
    lookup: Address;
}
/** ONS Mail contracts (mail/src). Absent on a chain where mail is not deployed. */
export interface MailAddresses {
    /** OneKeyRegistry */
    registry: Address;
    /** OneMailbox */
    mailbox: Address;
    /** Block the two contracts were deployed in (first block to read mail from). */
    deploymentBlock: bigint;
}
/**
 * ENS (the Ethereum Name Service), read only, for the "other naming systems" chips. Absent on
 * a chain where ENS is not deployed.
 */
export interface EnsAddresses {
    /** ENS Universal Resolver (the address viem pins for mainnet; checked in chains.test.ts). */
    universalResolver: Address;
}
/** OnePay (pay/src): takes payments for paid extras and forwards them to the fee recipient. */
export interface PayAddresses {
    /** OnePay */
    contract: Address;
}
/** OneMarket (market/src): buy and sell names and TLDs. */
export interface MarketAddresses {
    /** OneMarket */
    contract: Address;
}
export interface ChainConfig {
    chainId: number;
    name: string;
    addresses: ChainAddresses;
    /** First block to scan for logs (discovery). */
    deploymentBlock: bigint;
    /** Block explorer base URL without trailing slash, or null when there is none. */
    explorerUrl: string | null;
    /** Canonical Multicall3 address if deployed on this chain; reads fall back to parallel calls otherwise. */
    multicall3: Address | null;
    /** Default JSON-RPC URL for reads. Browser builds use the same-origin relay path `/rpc`. */
    rpcUrl: string;
    /** True for development chains (allows time travel helpers, wallet_addEthereumChain). */
    isLocal: boolean;
    /**
     * Base URL of the log indexer API (`indexer/server.mjs`), or null/absent when there is none.
     * Optional accelerator for discovery: the app scans the chain itself whenever it is missing,
     * down or behind. Browser builds use the same-origin path `/api/v1`.
     */
    indexerUrl?: string | null;
    /** ONS Mail, or null/absent when it is not deployed on this chain (the app then hides it). */
    mail?: MailAddresses | null;
    /** ENS on this chain, or null/absent when there is none (the app then shows no ENS chip). */
    ens?: EnsAddresses | null;
    /** OnePay, or null/absent when it is not deployed on this chain (nothing is sold then). */
    pay?: PayAddresses | null;
    /** OneMarket, or null/absent when it is not deployed on this chain (the app then hides the marketplace). */
    market?: MarketAddresses | null;
    /**
     * Base URL of the ENS subname service (`ens/server.mjs`), or null/absent when there is none.
     * Browser builds use the same-origin path `/api/ens`. Optional: without it, or when it is
     * down or not configured, the ENS panel simply has no subnames line.
     */
    ensApiUrl?: string | null;
}
/** Canonical Multicall3 deployment (same address on every chain where it exists). */
export declare const MULTICALL3_ADDRESS: Address;
/** Ethereum mainnet — addresses from deployments/1.json. */
export declare const MAINNET: ChainConfig;
export declare const LOCAL_CHAIN_ID = 31337;
/** Shape of `local.generated.json`, written by `scripts/chain.mjs up`. */
export interface LocalChainFile {
    chainId: number;
    name?: string;
    rpcUrl?: string;
    indexerUrl?: string;
    deploymentBlock?: number | string;
    addresses: ChainAddresses;
    mail?: {
        registry: string;
        mailbox: string;
        deploymentBlock?: number | string;
    };
    ens?: {
        universalResolver: string;
    };
    pay?: {
        contract: string;
    };
    market?: {
        contract: string;
    };
    ensApiUrl?: string;
}
/** Builds a ChainConfig from the generated local file, validating every field. */
export declare function localChainFromFile(file: LocalChainFile): ChainConfig;
/** Local anvil chain config, or null when no local chain has been generated. */
export declare const LOCAL: ChainConfig | null;
/** All configured chains by id. */
export declare const CHAINS: Readonly<Record<number, ChainConfig>>;
/** The chain config for `chainId`, or undefined if the app does not support it. */
export declare function getChainConfig(chainId: number): ChainConfig | undefined;
/** Explorer link for an address or transaction, or null when the chain has no explorer. */
export declare function explorerLink(chain: ChainConfig, kind: "address" | "tx", value: string): string | null;
