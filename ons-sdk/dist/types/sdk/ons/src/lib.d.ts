/**
 * The one place that names the shared code. These are the web app's own source files
 * (`web/src/lib/`, `web/src/config/`) and the browser's own `url` record rule
 * (`browser/core/`), never copies: the build bundles them into `dist/`, and the tests run the
 * browser's shared vectors against them.
 */
export { MAINNET, localChainFromFile } from "../../../web/src/config/chains.js";
export type { ChainConfig, LocalChainFile } from "../../../web/src/config/chains.js";
export { exactName, normalizeName, namehash } from "../../../web/src/lib/names.js";
export type { ExactResult, NormalizeResult } from "../../../web/src/lib/names.js";
export { lookupAddress, lookupName, getTextRecords } from "../../../web/src/lib/read.js";
export type { AddressLookup, NameLookup } from "../../../web/src/lib/read.js";
export { viemChain, ZERO_ADDRESS } from "../../../web/src/lib/client.js";
export type { PublicClient } from "../../../web/src/lib/client.js";
export { OneError } from "../../../web/src/lib/errors.js";
export { oneKeyRegistryAbi } from "../../../web/src/lib/abi.js";
export { validateUrlRecord, destinationFor } from "../../../browser/core/urlRecord.js";
export { OnsResolver } from "../../../browser/core/resolver.js";
export type { OnsReader, Resolution } from "../../../browser/core/types.js";
