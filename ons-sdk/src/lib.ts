/**
 * The one place that names the shared code. These are the web app's own source files
 * (`web/src/lib/`, `web/src/config/`) and the browser's own `url` record rule
 * (`browser/core/`), never copies: the build bundles them into `dist/`, and the tests run the
 * browser's shared vectors against them.
 */
export { MAINNET, localChainFromFile } from "../../../web/src/config/chains";
export type { ChainConfig, LocalChainFile } from "../../../web/src/config/chains";
export { exactName, normalizeName, namehash } from "../../../web/src/lib/names";
export type { ExactResult, NormalizeResult } from "../../../web/src/lib/names";
export { lookupAddress, lookupName, getTextRecords } from "../../../web/src/lib/read";
export type { AddressLookup, NameLookup } from "../../../web/src/lib/read";
export { viemChain, ZERO_ADDRESS } from "../../../web/src/lib/client";
export type { PublicClient } from "../../../web/src/lib/client";
export { OneError } from "../../../web/src/lib/errors";
export { oneKeyRegistryAbi } from "../../../web/src/lib/abi";
export { validateUrlRecord, destinationFor } from "../../../browser/core/urlRecord";
export { OnsResolver } from "../../../browser/core/resolver";
export type { OnsReader, Resolution } from "../../../browser/core/types";
