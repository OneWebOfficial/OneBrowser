import { AbiDecodingZeroDataError, BaseError, ContractFunctionExecutionError, ContractFunctionRevertedError, ContractFunctionZeroDataError, HttpRequestError, RpcRequestError, TimeoutError, concat, createPublicClient, custom, defineChain, encodeFunctionData, getAddress, isAddress, keccak256, stringToBytes } from "viem";
import { ens_normalize } from "@adraffy/ens-normalize";
import { mainnet } from "viem/chains";
// src/errors.ts
var OnsError = class extends Error {
	code;
	constructor(code, message, opts = {}) {
		super(message, opts.cause === void 0 ? void 0 : { cause: opts.cause });
		this.name = "OnsError";
		this.code = code;
	}
};
/** Ethereum mainnet — addresses from deployments/1.json. */
var MAINNET = {
	chainId: 1,
	name: "Ethereum",
	addresses: {
		registry: "0xe6b6b5A0AAA5815EC033d6E15ed6E0bfdf775fC0",
		factory: "0x7b787ad9733A64F767C44dcb440283893f50692B",
		resolver: "0x4e62bAfB17Cc1bdC2c64596F9658FD425A16D5D0",
		reverseRegistrar: "0x1102120D550cCC5277fE2ce36d2b836a4532cc51",
		lookup: "0x655778E67ca3f83ce40DC60Cea7aA137992593EB"
	},
	deploymentBlock: 26411500n,
	explorerUrl: "https://etherscan.io",
	multicall3: "0xcA11bde05977b3631167028862bE2a173976CA11",
	rpcUrl: "/rpc",
	isLocal: false,
	indexerUrl: "/api/v1",
	mail: {
		registry: "0x58571DEa7E5Ad68A7f4B9d6E9F8f3b4843d9a26E",
		mailbox: "0x723dEeB5003A53e465a3Ed36fCbF8dDccF4c8a01",
		deploymentBlock: 26472175n
	},
	ens: { universalResolver: "0xeeeeeeee14d718c2b47d9923deab1335e144eeee" },
	pay: { contract: "0x7B6C29F8f380BD7991F5eC8eBB37221F8685fCa7" },
	market: { contract: "0x3e7Ec8611478838a1789b55977fcF0B373C7Da7e" },
	ensApiUrl: null
};
var LOCAL_CHAIN_ID = 31337;
var ADDRESS_RE = /^0x[0-9a-fA-F]{40}$/;
/** Builds a ChainConfig from the generated local file, validating every field. */
function localChainFromFile(file) {
	if (file.chainId !== 31337) throw new Error(`local chain file has chainId ${file.chainId}, expected ${LOCAL_CHAIN_ID}`);
	for (const k of [
		"registry",
		"factory",
		"resolver",
		"reverseRegistrar",
		"lookup"
	]) {
		const v = file.addresses?.[k];
		if (typeof v !== "string" || !ADDRESS_RE.test(v)) throw new Error(`local chain file: bad address for ${k}`);
	}
	let mail = null;
	if (file.mail !== void 0 && file.mail !== null) {
		for (const k of ["registry", "mailbox"]) if (typeof file.mail[k] !== "string" || !ADDRESS_RE.test(file.mail[k])) throw new Error(`local chain file: bad mail address for ${k}`);
		mail = {
			registry: file.mail.registry,
			mailbox: file.mail.mailbox,
			deploymentBlock: BigInt(file.mail.deploymentBlock ?? 0)
		};
	}
	let ens = null;
	if (file.ens !== void 0 && file.ens !== null) {
		if (typeof file.ens.universalResolver !== "string" || !ADDRESS_RE.test(file.ens.universalResolver)) throw new Error("local chain file: bad ens address for universalResolver");
		ens = { universalResolver: file.ens.universalResolver };
	}
	let pay = null;
	if (file.pay !== void 0 && file.pay !== null) {
		if (typeof file.pay.contract !== "string" || !ADDRESS_RE.test(file.pay.contract)) throw new Error("local chain file: bad pay address for contract");
		pay = { contract: file.pay.contract };
	}
	let market = null;
	if (file.market !== void 0 && file.market !== null) {
		if (typeof file.market.contract !== "string" || !ADDRESS_RE.test(file.market.contract)) throw new Error("local chain file: bad market address for contract");
		market = { contract: file.market.contract };
	}
	return {
		chainId: LOCAL_CHAIN_ID,
		name: file.name ?? "Local (anvil)",
		addresses: { ...file.addresses },
		deploymentBlock: BigInt(file.deploymentBlock ?? 0),
		explorerUrl: null,
		multicall3: null,
		rpcUrl: file.rpcUrl ?? "/rpc",
		isLocal: true,
		indexerUrl: typeof file.indexerUrl === "string" && file.indexerUrl !== "" ? file.indexerUrl : null,
		mail,
		ens,
		pay,
		market,
		ensApiUrl: typeof file.ensApiUrl === "string" && file.ensApiUrl !== "" ? file.ensApiUrl : null
	};
}
var localFile = (/* @__PURE__ */ Object.assign({}))["./local.generated.json"];
/** Local anvil chain config, or null when no local chain has been generated. */
var LOCAL = localFile ? localChainFromFile(localFile) : null;
Object.freeze({
	[MAINNET.chainId]: MAINNET,
	...LOCAL ? { [LOCAL.chainId]: LOCAL } : {}
});
/**
* ENSIP-15 normalisation. Leading/trailing whitespace is trimmed; anything else that is not
* already normalisable (confusables, mixed scripts, disallowed characters, empty labels,
* names over 255 bytes) is rejected with a human-readable reason.
*/
function normalizeName(input) {
	const trimmed = input.trim();
	if (trimmed.length === 0) return {
		ok: false,
		reason: "Enter a name."
	};
	let name;
	try {
		name = ens_normalize(trimmed);
	} catch (e) {
		return {
			ok: false,
			reason: `Not a valid name: ${e instanceof Error ? e.message : String(e)}.`
		};
	}
	if (name.length === 0) return {
		ok: false,
		reason: "Enter a name."
	};
	const labels = name.split(".");
	if (labels.some((l) => l.length === 0)) return {
		ok: false,
		reason: "Not a valid name: empty label."
	};
	const bytes = stringToBytes(name).length;
	if (bytes > 255) return {
		ok: false,
		reason: `Not a valid name: ${bytes} bytes, the limit is 255.`
	};
	return {
		ok: true,
		name,
		labels
	};
}
/** keccak256 of the UTF-8 bytes of a single label (no `[hash]` label decoding). */
function labelhash(label) {
	return keccak256(stringToBytes(label));
}
/** Standard ENS namehash of an already-normalised name. The empty string is the root (0x00…00). */
function namehash(name) {
	let node = `0x${"00".repeat(32)}`;
	if (name === "") return node;
	const labels = name.split(".");
	for (let i = labels.length - 1; i >= 0; i--) node = keccak256(concat([node, labelhash(labels[i])]));
	return node;
}
/** ERC-721 token id of a label in a TLD registrar or in the factory: uint256(labelhash). */
function tokenId(label) {
	return BigInt(labelhash(label));
}
/**
* Character count as the contracts see it (ENS StringUtils.strlen counts Unicode code points
* by UTF-8 lead byte), used for the length tiers.
*/
function strlen(label) {
	return Array.from(label).length;
}
/** Splits an already-normalised name. Throws on an empty name or empty label. */
function splitName(name) {
	const labels = name.split(".");
	if (name === "" || labels.some((l) => l === "")) throw new Error("Not a valid name: empty label.");
	const tld = labels[labels.length - 1];
	const label = labels[0];
	const level = labels.length;
	const sl = level >= 2 ? labels[level - 2] : null;
	return {
		labels,
		level,
		tld,
		label,
		parent: labels.slice(1).join("."),
		secondLevel: sl === null ? null : {
			label: sl,
			tld,
			name: `${sl}.${tld}`
		}
	};
}
/** ASCII A-Z to a-z and nothing else (not `toLowerCase`: no Unicode case rules). */
var asciiLower = (s) => s.replace(/[A-Z]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 32));
/**
* A name exactly as typed: accepted only when it differs from its normalised form by ASCII capitals
* alone, has at least two labels, and its last label (the ending, enforced `a-z0-9-` by the
* factory) has no capital. Look-alikes, invisible characters, non-ASCII case tricks, empty labels,
* surrounding spaces and over-long names are refused. `name` is the input, unchanged.
*/
function exactName(input) {
	if (typeof input !== "string") return {
		ok: false,
		reason: "Enter a name."
	};
	const lower = asciiLower(input);
	const n = normalizeName(lower);
	if (!n.ok) return n;
	if (n.name !== lower) return {
		ok: false,
		reason: "Not a valid name: only capital letters may differ from the normalised name."
	};
	if (n.labels.length < 2) return {
		ok: false,
		reason: "Not a valid name: a name needs at least two labels."
	};
	const labels = input.split(".");
	if (/[A-Z]/.test(labels[labels.length - 1])) return {
		ok: false,
		reason: "Not a valid name: the ending must be lower case."
	};
	return {
		ok: true,
		name: input,
		labels,
		normalised: n.name
	};
}
// ../../web/src/lib/abi/tldFactory.ts
var tldFactoryAbi = [
	{
		"type": "constructor",
		"inputs": [
			{
				"name": "ens_",
				"type": "address",
				"internalType": "contract ENS"
			},
			{
				"name": "reverseRegistrar_",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "registrarImpl_",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "controllerImpl_",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "feeRecipient_",
				"type": "address",
				"internalType": "address"
			}
		],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "FLOOR_INCREASE_DELAY",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "MAX_COMMITMENT_AGE",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "MAX_FLOOR_PRICE",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "MINT_TIER_INCREASE_DELAY",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "MIN_COMMITMENT_AGE",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "MIN_FLOOR_PRICE",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "approve",
		"inputs": [{
			"name": "to",
			"type": "address",
			"internalType": "address"
		}, {
			"name": "tokenId",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "balanceOf",
		"inputs": [{
			"name": "owner",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "baseURI",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "string",
			"internalType": "string"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "commit",
		"inputs": [{
			"name": "commitment",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "commitments",
		"inputs": [{
			"name": "commitment",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"outputs": [{
			"name": "timestamp",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "controllerImplementation",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "controllerOf",
		"inputs": [{
			"name": "tldId",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "ens",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "contract ENS"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "feeRecipient",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "floorEffectiveAt",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "floorPrice",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "getApproved",
		"inputs": [{
			"name": "tokenId",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "isApprovedForAll",
		"inputs": [{
			"name": "owner",
			"type": "address",
			"internalType": "address"
		}, {
			"name": "operator",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [{
			"name": "",
			"type": "bool",
			"internalType": "bool"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "isController",
		"inputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [{
			"name": "",
			"type": "bool",
			"internalType": "bool"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "lastTransferBlock",
		"inputs": [{
			"name": "tldId",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "blockNumber",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "makeCommitment",
		"inputs": [
			{
				"name": "label",
				"type": "string",
				"internalType": "string"
			},
			{
				"name": "to",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "yearlyTiers",
				"type": "uint256[6]",
				"internalType": "uint256[6]"
			},
			{
				"name": "secret",
				"type": "bytes32",
				"internalType": "bytes32"
			}
		],
		"outputs": [{
			"name": "",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"stateMutability": "pure"
	},
	{
		"type": "function",
		"name": "mintPrice",
		"inputs": [{
			"name": "label",
			"type": "string",
			"internalType": "string"
		}],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "mintTLD",
		"inputs": [
			{
				"name": "label",
				"type": "string",
				"internalType": "string"
			},
			{
				"name": "to",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "yearlyTiers",
				"type": "uint256[6]",
				"internalType": "uint256[6]"
			},
			{
				"name": "secret",
				"type": "bytes32",
				"internalType": "bytes32"
			}
		],
		"outputs": [{
			"name": "tldId",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "payable"
	},
	{
		"type": "function",
		"name": "mintTierEffectiveAt",
		"inputs": [{
			"name": "tier",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "mintTiers",
		"inputs": [{
			"name": "tier",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "name",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "string",
			"internalType": "string"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "owner",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "ownerMintTLD",
		"inputs": [
			{
				"name": "label",
				"type": "string",
				"internalType": "string"
			},
			{
				"name": "to",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "yearlyTiers",
				"type": "uint256[6]",
				"internalType": "uint256[6]"
			}
		],
		"outputs": [{
			"name": "tldId",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "ownerOf",
		"inputs": [{
			"name": "tldId",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "pendingFloorPrice",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "pendingMintTier",
		"inputs": [{
			"name": "tier",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "registrarImplementation",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "registrarOf",
		"inputs": [{
			"name": "tldId",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "renounceOwnership",
		"inputs": [],
		"outputs": [],
		"stateMutability": "pure"
	},
	{
		"type": "function",
		"name": "reserved",
		"inputs": [{
			"name": "labelhash",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"outputs": [{
			"name": "",
			"type": "bool",
			"internalType": "bool"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "reservedCount",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "reservedDigest",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "reverseRegistrar",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "contract Controllable"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "safeTransferFrom",
		"inputs": [
			{
				"name": "from",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "to",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "tokenId",
				"type": "uint256",
				"internalType": "uint256"
			}
		],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "safeTransferFrom",
		"inputs": [
			{
				"name": "from",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "to",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "tokenId",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "data",
				"type": "bytes",
				"internalType": "bytes"
			}
		],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setApprovalForAll",
		"inputs": [{
			"name": "operator",
			"type": "address",
			"internalType": "address"
		}, {
			"name": "approved",
			"type": "bool",
			"internalType": "bool"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setBaseURI",
		"inputs": [{
			"name": "baseURI_",
			"type": "string",
			"internalType": "string"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setFeeRecipient",
		"inputs": [{
			"name": "feeRecipient_",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setFloorPrice",
		"inputs": [{
			"name": "newFloor",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setMintTier",
		"inputs": [{
			"name": "tier",
			"type": "uint256",
			"internalType": "uint256"
		}, {
			"name": "price",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setReserved",
		"inputs": [{
			"name": "labelhashes",
			"type": "bytes32[]",
			"internalType": "bytes32[]"
		}, {
			"name": "reserved_",
			"type": "bool",
			"internalType": "bool"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "supportsInterface",
		"inputs": [{
			"name": "interfaceId",
			"type": "bytes4",
			"internalType": "bytes4"
		}],
		"outputs": [{
			"name": "",
			"type": "bool",
			"internalType": "bool"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "symbol",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "string",
			"internalType": "string"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "tldLabel",
		"inputs": [{
			"name": "tldId",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "",
			"type": "string",
			"internalType": "string"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "tokenURI",
		"inputs": [{
			"name": "tldId",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "",
			"type": "string",
			"internalType": "string"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "transferFrom",
		"inputs": [
			{
				"name": "from",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "to",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "tokenId",
				"type": "uint256",
				"internalType": "uint256"
			}
		],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "transferOwnership",
		"inputs": [{
			"name": "newOwner",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "validTld",
		"inputs": [{
			"name": "label",
			"type": "string",
			"internalType": "string"
		}],
		"outputs": [{
			"name": "",
			"type": "bool",
			"internalType": "bool"
		}],
		"stateMutability": "pure"
	},
	{
		"type": "function",
		"name": "withdrawMintFees",
		"inputs": [],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "event",
		"name": "Approval",
		"inputs": [
			{
				"name": "owner",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "approved",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "tokenId",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "ApprovalForAll",
		"inputs": [
			{
				"name": "owner",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "operator",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "approved",
				"type": "bool",
				"indexed": false,
				"internalType": "bool"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "BaseURISet",
		"inputs": [{
			"name": "baseURI",
			"type": "string",
			"indexed": false,
			"internalType": "string"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "FeeRecipientSet",
		"inputs": [{
			"name": "feeRecipient",
			"type": "address",
			"indexed": true,
			"internalType": "address"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "FloorPriceScheduled",
		"inputs": [{
			"name": "newFloor",
			"type": "uint256",
			"indexed": false,
			"internalType": "uint256"
		}, {
			"name": "effectiveAt",
			"type": "uint256",
			"indexed": false,
			"internalType": "uint256"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "MintFeesWithdrawn",
		"inputs": [{
			"name": "to",
			"type": "address",
			"indexed": true,
			"internalType": "address"
		}, {
			"name": "amount",
			"type": "uint256",
			"indexed": false,
			"internalType": "uint256"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "MintTierScheduled",
		"inputs": [
			{
				"name": "tier",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			},
			{
				"name": "price",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			},
			{
				"name": "effectiveAt",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "OwnershipTransferred",
		"inputs": [{
			"name": "previousOwner",
			"type": "address",
			"indexed": true,
			"internalType": "address"
		}, {
			"name": "newOwner",
			"type": "address",
			"indexed": true,
			"internalType": "address"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "ReservedSet",
		"inputs": [{
			"name": "labelhash",
			"type": "bytes32",
			"indexed": true,
			"internalType": "bytes32"
		}, {
			"name": "reserved",
			"type": "bool",
			"indexed": false,
			"internalType": "bool"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "TLDMinted",
		"inputs": [
			{
				"name": "tldId",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			},
			{
				"name": "label",
				"type": "string",
				"indexed": false,
				"internalType": "string"
			},
			{
				"name": "to",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "registrar",
				"type": "address",
				"indexed": false,
				"internalType": "address"
			},
			{
				"name": "controller",
				"type": "address",
				"indexed": false,
				"internalType": "address"
			},
			{
				"name": "pricePaid",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "Transfer",
		"inputs": [
			{
				"name": "from",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "to",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "tokenId",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			}
		],
		"anonymous": false
	},
	{
		"type": "error",
		"name": "BadTier",
		"inputs": []
	},
	{
		"type": "error",
		"name": "CommitmentNotFound",
		"inputs": [{
			"name": "commitment",
			"type": "bytes32",
			"internalType": "bytes32"
		}]
	},
	{
		"type": "error",
		"name": "CommitmentTooNew",
		"inputs": [
			{
				"name": "commitment",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "minimumCommitmentTimestamp",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "currentTimestamp",
				"type": "uint256",
				"internalType": "uint256"
			}
		]
	},
	{
		"type": "error",
		"name": "CommitmentTooOld",
		"inputs": [
			{
				"name": "commitment",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "maximumCommitmentTimestamp",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "currentTimestamp",
				"type": "uint256",
				"internalType": "uint256"
			}
		]
	},
	{
		"type": "error",
		"name": "FloorTooHigh",
		"inputs": []
	},
	{
		"type": "error",
		"name": "FloorTooLow",
		"inputs": []
	},
	{
		"type": "error",
		"name": "InsufficientValue",
		"inputs": []
	},
	{
		"type": "error",
		"name": "InvalidLabel",
		"inputs": []
	},
	{
		"type": "error",
		"name": "RenounceDisabled",
		"inputs": []
	},
	{
		"type": "error",
		"name": "Reserved",
		"inputs": []
	},
	{
		"type": "error",
		"name": "TldExists",
		"inputs": []
	},
	{
		"type": "error",
		"name": "TransferFailed",
		"inputs": []
	},
	{
		"type": "error",
		"name": "UnexpiredCommitmentExists",
		"inputs": [{
			"name": "commitment",
			"type": "bytes32",
			"internalType": "bytes32"
		}]
	},
	{
		"type": "error",
		"name": "ZeroAddress",
		"inputs": []
	}
];
// ../../web/src/lib/abi/tldController.ts
var tldControllerAbi = [
	{
		"type": "constructor",
		"inputs": [{
			"name": "ens_",
			"type": "address",
			"internalType": "contract ENS"
		}, {
			"name": "reverseRegistrar_",
			"type": "address",
			"internalType": "contract IReverseRegistrar"
		}],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "MAX_COMMITMENT_AGE",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "MAX_REGISTRATION_HORIZON",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "MIN_COMMITMENT_AGE",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "MIN_REGISTRATION_DURATION",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "PRICE_INCREASE_DELAY",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "PROTOCOL_SHARE_PERCENT",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "UNREGISTERED_PREMIUM_DELAY",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "available",
		"inputs": [{
			"name": "label",
			"type": "string",
			"internalType": "string"
		}],
		"outputs": [{
			"name": "",
			"type": "bool",
			"internalType": "bool"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "base",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "contract TLDRegistrar"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "baseNode",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "commit",
		"inputs": [{
			"name": "commitment",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "commitments",
		"inputs": [{
			"name": "",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "ens",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "contract ENS"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "factory",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "contract ITLDFactory"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "holderBalance",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "initialize",
		"inputs": [
			{
				"name": "tldLabel_",
				"type": "string",
				"internalType": "string"
			},
			{
				"name": "base_",
				"type": "address",
				"internalType": "contract TLDRegistrar"
			},
			{
				"name": "yearlyTiers",
				"type": "uint256[6]",
				"internalType": "uint256[6]"
			}
		],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "makeCommitment",
		"inputs": [{
			"name": "registration",
			"type": "tuple",
			"internalType": "struct TLDController.Registration",
			"components": [
				{
					"name": "label",
					"type": "string",
					"internalType": "string"
				},
				{
					"name": "owner",
					"type": "address",
					"internalType": "address"
				},
				{
					"name": "duration",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "secret",
					"type": "bytes32",
					"internalType": "bytes32"
				},
				{
					"name": "resolver",
					"type": "address",
					"internalType": "address"
				},
				{
					"name": "data",
					"type": "bytes[]",
					"internalType": "bytes[]"
				},
				{
					"name": "reverseRecord",
					"type": "uint8",
					"internalType": "uint8"
				},
				{
					"name": "referrer",
					"type": "bytes32",
					"internalType": "bytes32"
				}
			]
		}],
		"outputs": [{
			"name": "commitment",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"stateMutability": "pure"
	},
	{
		"type": "function",
		"name": "owed",
		"inputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "ownerRegister",
		"inputs": [
			{
				"name": "label",
				"type": "string",
				"internalType": "string"
			},
			{
				"name": "to",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "duration",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "resolver",
				"type": "address",
				"internalType": "address"
			}
		],
		"outputs": [{
			"name": "expires",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "ownerRenew",
		"inputs": [{
			"name": "label",
			"type": "string",
			"internalType": "string"
		}, {
			"name": "duration",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "expires",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "pendingPremiumPrice",
		"inputs": [{
			"name": "labelhash",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"outputs": [{
			"name": "price",
			"type": "uint256",
			"internalType": "uint256"
		}, {
			"name": "effectiveAt",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "pendingTierPrice",
		"inputs": [{
			"name": "tier",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "price",
			"type": "uint256",
			"internalType": "uint256"
		}, {
			"name": "effectiveAt",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "premiumPrice",
		"inputs": [{
			"name": "labelhash",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "protocolBalance",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "register",
		"inputs": [{
			"name": "registration",
			"type": "tuple",
			"internalType": "struct TLDController.Registration",
			"components": [
				{
					"name": "label",
					"type": "string",
					"internalType": "string"
				},
				{
					"name": "owner",
					"type": "address",
					"internalType": "address"
				},
				{
					"name": "duration",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "secret",
					"type": "bytes32",
					"internalType": "bytes32"
				},
				{
					"name": "resolver",
					"type": "address",
					"internalType": "address"
				},
				{
					"name": "data",
					"type": "bytes[]",
					"internalType": "bytes[]"
				},
				{
					"name": "reverseRecord",
					"type": "uint8",
					"internalType": "uint8"
				},
				{
					"name": "referrer",
					"type": "bytes32",
					"internalType": "bytes32"
				}
			]
		}],
		"outputs": [],
		"stateMutability": "payable"
	},
	{
		"type": "function",
		"name": "renew",
		"inputs": [
			{
				"name": "label",
				"type": "string",
				"internalType": "string"
			},
			{
				"name": "duration",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "referrer",
				"type": "bytes32",
				"internalType": "bytes32"
			}
		],
		"outputs": [],
		"stateMutability": "payable"
	},
	{
		"type": "function",
		"name": "rentPrice",
		"inputs": [{
			"name": "label",
			"type": "string",
			"internalType": "string"
		}, {
			"name": "duration",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "reverseRegistrar",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "contract IReverseRegistrar"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "setPremiumPrice",
		"inputs": [{
			"name": "label",
			"type": "string",
			"internalType": "string"
		}, {
			"name": "yearly",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setTierPrice",
		"inputs": [{
			"name": "tier",
			"type": "uint256",
			"internalType": "uint256"
		}, {
			"name": "yearly",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "settleHolder",
		"inputs": [{
			"name": "previousHolder",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "supportsInterface",
		"inputs": [{
			"name": "interfaceId",
			"type": "bytes4",
			"internalType": "bytes4"
		}],
		"outputs": [{
			"name": "",
			"type": "bool",
			"internalType": "bool"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "tierOf",
		"inputs": [{
			"name": "label",
			"type": "string",
			"internalType": "string"
		}],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "pure"
	},
	{
		"type": "function",
		"name": "tierPrice",
		"inputs": [{
			"name": "tier",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "tldId",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "tldLabel",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "string",
			"internalType": "string"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "totalOwed",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "valid",
		"inputs": [{
			"name": "label",
			"type": "string",
			"internalType": "string"
		}],
		"outputs": [{
			"name": "",
			"type": "bool",
			"internalType": "bool"
		}],
		"stateMutability": "pure"
	},
	{
		"type": "function",
		"name": "withdrawHolder",
		"inputs": [],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "withdrawOwed",
		"inputs": [{
			"name": "account",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "withdrawProtocol",
		"inputs": [],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "yearlyPrice",
		"inputs": [{
			"name": "label",
			"type": "string",
			"internalType": "string"
		}],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "event",
		"name": "HolderSettled",
		"inputs": [{
			"name": "previousHolder",
			"type": "address",
			"indexed": true,
			"internalType": "address"
		}, {
			"name": "amount",
			"type": "uint256",
			"indexed": false,
			"internalType": "uint256"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "NameRegistered",
		"inputs": [
			{
				"name": "label",
				"type": "string",
				"indexed": false,
				"internalType": "string"
			},
			{
				"name": "labelhash",
				"type": "bytes32",
				"indexed": true,
				"internalType": "bytes32"
			},
			{
				"name": "owner",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "cost",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			},
			{
				"name": "expires",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			},
			{
				"name": "referrer",
				"type": "bytes32",
				"indexed": false,
				"internalType": "bytes32"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "NameRenewed",
		"inputs": [
			{
				"name": "label",
				"type": "string",
				"indexed": false,
				"internalType": "string"
			},
			{
				"name": "labelhash",
				"type": "bytes32",
				"indexed": true,
				"internalType": "bytes32"
			},
			{
				"name": "cost",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			},
			{
				"name": "expires",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			},
			{
				"name": "referrer",
				"type": "bytes32",
				"indexed": false,
				"internalType": "bytes32"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "OwedWithdrawn",
		"inputs": [{
			"name": "account",
			"type": "address",
			"indexed": true,
			"internalType": "address"
		}, {
			"name": "amount",
			"type": "uint256",
			"indexed": false,
			"internalType": "uint256"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "PremiumPriceScheduled",
		"inputs": [
			{
				"name": "labelhash",
				"type": "bytes32",
				"indexed": true,
				"internalType": "bytes32"
			},
			{
				"name": "label",
				"type": "string",
				"indexed": false,
				"internalType": "string"
			},
			{
				"name": "yearly",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			},
			{
				"name": "effectiveAt",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "TierPriceScheduled",
		"inputs": [
			{
				"name": "tier",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			},
			{
				"name": "yearly",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			},
			{
				"name": "effectiveAt",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "Withdrawn",
		"inputs": [
			{
				"name": "to",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "amount",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			},
			{
				"name": "protocol",
				"type": "bool",
				"indexed": false,
				"internalType": "bool"
			}
		],
		"anonymous": false
	},
	{
		"type": "error",
		"name": "AlreadyInitialized",
		"inputs": []
	},
	{
		"type": "error",
		"name": "BadTier",
		"inputs": []
	},
	{
		"type": "error",
		"name": "BelowFloor",
		"inputs": [{
			"name": "tier",
			"type": "uint256",
			"internalType": "uint256"
		}]
	},
	{
		"type": "error",
		"name": "CommitmentNotFound",
		"inputs": [{
			"name": "commitment",
			"type": "bytes32",
			"internalType": "bytes32"
		}]
	},
	{
		"type": "error",
		"name": "CommitmentTooNew",
		"inputs": [
			{
				"name": "commitment",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "minimumCommitmentTimestamp",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "currentTimestamp",
				"type": "uint256",
				"internalType": "uint256"
			}
		]
	},
	{
		"type": "error",
		"name": "CommitmentTooOld",
		"inputs": [
			{
				"name": "commitment",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "maximumCommitmentTimestamp",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "currentTimestamp",
				"type": "uint256",
				"internalType": "uint256"
			}
		]
	},
	{
		"type": "error",
		"name": "DurationTooLong",
		"inputs": []
	},
	{
		"type": "error",
		"name": "DurationTooShort",
		"inputs": [{
			"name": "duration",
			"type": "uint256",
			"internalType": "uint256"
		}]
	},
	{
		"type": "error",
		"name": "EmptyLabel",
		"inputs": []
	},
	{
		"type": "error",
		"name": "InsufficientValue",
		"inputs": []
	},
	{
		"type": "error",
		"name": "NameNotAvailable",
		"inputs": [{
			"name": "name",
			"type": "string",
			"internalType": "string"
		}]
	},
	{
		"type": "error",
		"name": "NotFactory",
		"inputs": []
	},
	{
		"type": "error",
		"name": "NotProtocolOwner",
		"inputs": []
	},
	{
		"type": "error",
		"name": "NotTldHolder",
		"inputs": []
	},
	{
		"type": "error",
		"name": "PriceTooLarge",
		"inputs": []
	},
	{
		"type": "error",
		"name": "ResolverRequiredForReverseRecord",
		"inputs": []
	},
	{
		"type": "error",
		"name": "ResolverRequiredWhenDataSupplied",
		"inputs": []
	},
	{
		"type": "error",
		"name": "TransferCooldown",
		"inputs": []
	},
	{
		"type": "error",
		"name": "TransferFailed",
		"inputs": []
	},
	{
		"type": "error",
		"name": "UnexpiredCommitmentExists",
		"inputs": [{
			"name": "commitment",
			"type": "bytes32",
			"internalType": "bytes32"
		}]
	}
];
// ../../web/src/lib/abi/tldRegistrar.ts
var tldRegistrarAbi = [
	{
		"type": "constructor",
		"inputs": [{
			"name": "ens_",
			"type": "address",
			"internalType": "contract ENS"
		}],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "GRACE_PERIOD",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "approve",
		"inputs": [{
			"name": "to",
			"type": "address",
			"internalType": "address"
		}, {
			"name": "tokenId",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "available",
		"inputs": [{
			"name": "id",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "",
			"type": "bool",
			"internalType": "bool"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "balanceOf",
		"inputs": [{
			"name": "owner",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "baseNode",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "controller",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "ens",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "contract ENS"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "factory",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "contract ITLDFactory"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "getApproved",
		"inputs": [{
			"name": "tokenId",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "initialize",
		"inputs": [
			{
				"name": "baseNode_",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "controller_",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "tldLabel_",
				"type": "string",
				"internalType": "string"
			}
		],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "isApprovedForAll",
		"inputs": [{
			"name": "owner",
			"type": "address",
			"internalType": "address"
		}, {
			"name": "operator",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [{
			"name": "",
			"type": "bool",
			"internalType": "bool"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "name",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "string",
			"internalType": "string"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "nameExpires",
		"inputs": [{
			"name": "id",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "ownerOf",
		"inputs": [{
			"name": "tokenId",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "reclaim",
		"inputs": [{
			"name": "id",
			"type": "uint256",
			"internalType": "uint256"
		}, {
			"name": "owner",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "register",
		"inputs": [
			{
				"name": "id",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "owner",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "duration",
				"type": "uint256",
				"internalType": "uint256"
			}
		],
		"outputs": [{
			"name": "expires",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "renew",
		"inputs": [{
			"name": "id",
			"type": "uint256",
			"internalType": "uint256"
		}, {
			"name": "duration",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "expires",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "safeTransferFrom",
		"inputs": [
			{
				"name": "from",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "to",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "tokenId",
				"type": "uint256",
				"internalType": "uint256"
			}
		],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "safeTransferFrom",
		"inputs": [
			{
				"name": "from",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "to",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "tokenId",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "data",
				"type": "bytes",
				"internalType": "bytes"
			}
		],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setApprovalForAll",
		"inputs": [{
			"name": "operator",
			"type": "address",
			"internalType": "address"
		}, {
			"name": "approved",
			"type": "bool",
			"internalType": "bool"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "supportsInterface",
		"inputs": [{
			"name": "interfaceID",
			"type": "bytes4",
			"internalType": "bytes4"
		}],
		"outputs": [{
			"name": "",
			"type": "bool",
			"internalType": "bool"
		}],
		"stateMutability": "pure"
	},
	{
		"type": "function",
		"name": "symbol",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "string",
			"internalType": "string"
		}],
		"stateMutability": "pure"
	},
	{
		"type": "function",
		"name": "tldLabel",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "string",
			"internalType": "string"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "tokenURI",
		"inputs": [{
			"name": "tokenId",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "",
			"type": "string",
			"internalType": "string"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "transferFrom",
		"inputs": [
			{
				"name": "from",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "to",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "tokenId",
				"type": "uint256",
				"internalType": "uint256"
			}
		],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "event",
		"name": "Approval",
		"inputs": [
			{
				"name": "owner",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "approved",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "tokenId",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "ApprovalForAll",
		"inputs": [
			{
				"name": "owner",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "operator",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "approved",
				"type": "bool",
				"indexed": false,
				"internalType": "bool"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "NameRegistered",
		"inputs": [
			{
				"name": "id",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			},
			{
				"name": "owner",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "expires",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "NameRenewed",
		"inputs": [{
			"name": "id",
			"type": "uint256",
			"indexed": true,
			"internalType": "uint256"
		}, {
			"name": "expires",
			"type": "uint256",
			"indexed": false,
			"internalType": "uint256"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "Transfer",
		"inputs": [
			{
				"name": "from",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "to",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "tokenId",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			}
		],
		"anonymous": false
	},
	{
		"type": "error",
		"name": "AlreadyInitialized",
		"inputs": []
	},
	{
		"type": "error",
		"name": "DurationOverflow",
		"inputs": []
	},
	{
		"type": "error",
		"name": "Expired",
		"inputs": []
	},
	{
		"type": "error",
		"name": "NotApprovedOrOwner",
		"inputs": []
	},
	{
		"type": "error",
		"name": "NotAvailable",
		"inputs": []
	},
	{
		"type": "error",
		"name": "NotController",
		"inputs": []
	},
	{
		"type": "error",
		"name": "NotLive",
		"inputs": []
	},
	{
		"type": "error",
		"name": "NotRenewable",
		"inputs": []
	}
];
// ../../web/src/lib/abi/onePublicResolver.ts
var onePublicResolverAbi = [
	{
		"type": "constructor",
		"inputs": [
			{
				"name": "ens_",
				"type": "address",
				"internalType": "contract ENS"
			},
			{
				"name": "factory_",
				"type": "address",
				"internalType": "contract ITLDFactory"
			},
			{
				"name": "trustedReverseRegistrar_",
				"type": "address",
				"internalType": "address"
			}
		],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "ABI",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}, {
			"name": "contentTypes",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}, {
			"name": "",
			"type": "bytes",
			"internalType": "bytes"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "addr",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address payable"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "addr",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}, {
			"name": "coinType",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "addressBytes",
			"type": "bytes",
			"internalType": "bytes"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "approve",
		"inputs": [
			{
				"name": "node",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "delegate",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "approved",
				"type": "bool",
				"internalType": "bool"
			}
		],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "clearRecords",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "contenthash",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"outputs": [{
			"name": "",
			"type": "bytes",
			"internalType": "bytes"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "data",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}, {
			"name": "key",
			"type": "string",
			"internalType": "string"
		}],
		"outputs": [{
			"name": "",
			"type": "bytes",
			"internalType": "bytes"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "dnsRecord",
		"inputs": [
			{
				"name": "node",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "name",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "resource",
				"type": "uint16",
				"internalType": "uint16"
			}
		],
		"outputs": [{
			"name": "",
			"type": "bytes",
			"internalType": "bytes"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "hasAddr",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}, {
			"name": "coinType",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "",
			"type": "bool",
			"internalType": "bool"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "hasDNSRecords",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}, {
			"name": "name",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"outputs": [{
			"name": "",
			"type": "bool",
			"internalType": "bool"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "interfaceImplementer",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}, {
			"name": "interfaceID",
			"type": "bytes4",
			"internalType": "bytes4"
		}],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "isApprovedFor",
		"inputs": [
			{
				"name": "owner",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "node",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "delegate",
				"type": "address",
				"internalType": "address"
			}
		],
		"outputs": [{
			"name": "",
			"type": "bool",
			"internalType": "bool"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "isApprovedForAll",
		"inputs": [{
			"name": "account",
			"type": "address",
			"internalType": "address"
		}, {
			"name": "operator",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [{
			"name": "",
			"type": "bool",
			"internalType": "bool"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "multicall",
		"inputs": [{
			"name": "data",
			"type": "bytes[]",
			"internalType": "bytes[]"
		}],
		"outputs": [{
			"name": "results",
			"type": "bytes[]",
			"internalType": "bytes[]"
		}],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "multicallWithNodeCheck",
		"inputs": [{
			"name": "nodehash",
			"type": "bytes32",
			"internalType": "bytes32"
		}, {
			"name": "data",
			"type": "bytes[]",
			"internalType": "bytes[]"
		}],
		"outputs": [{
			"name": "results",
			"type": "bytes[]",
			"internalType": "bytes[]"
		}],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "name",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"outputs": [{
			"name": "",
			"type": "string",
			"internalType": "string"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "pubkey",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"outputs": [{
			"name": "x",
			"type": "bytes32",
			"internalType": "bytes32"
		}, {
			"name": "y",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "recordVersions",
		"inputs": [{
			"name": "",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"outputs": [{
			"name": "",
			"type": "uint64",
			"internalType": "uint64"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "setABI",
		"inputs": [
			{
				"name": "node",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "contentType",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "data",
				"type": "bytes",
				"internalType": "bytes"
			}
		],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setAddr",
		"inputs": [
			{
				"name": "node",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "coinType",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "addressBytes",
				"type": "bytes",
				"internalType": "bytes"
			}
		],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setAddr",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}, {
			"name": "_addr",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setApprovalForAll",
		"inputs": [{
			"name": "operator",
			"type": "address",
			"internalType": "address"
		}, {
			"name": "approved",
			"type": "bool",
			"internalType": "bool"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setContenthash",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}, {
			"name": "hash",
			"type": "bytes",
			"internalType": "bytes"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setDNSRecords",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}, {
			"name": "data",
			"type": "bytes",
			"internalType": "bytes"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setData",
		"inputs": [
			{
				"name": "node",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "key",
				"type": "string",
				"internalType": "string"
			},
			{
				"name": "value",
				"type": "bytes",
				"internalType": "bytes"
			}
		],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setInterface",
		"inputs": [
			{
				"name": "node",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "interfaceID",
				"type": "bytes4",
				"internalType": "bytes4"
			},
			{
				"name": "implementer",
				"type": "address",
				"internalType": "address"
			}
		],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setName",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}, {
			"name": "newName",
			"type": "string",
			"internalType": "string"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setPubkey",
		"inputs": [
			{
				"name": "node",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "x",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "y",
				"type": "bytes32",
				"internalType": "bytes32"
			}
		],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setText",
		"inputs": [
			{
				"name": "node",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "key",
				"type": "string",
				"internalType": "string"
			},
			{
				"name": "value",
				"type": "string",
				"internalType": "string"
			}
		],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setZonehash",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}, {
			"name": "hash",
			"type": "bytes",
			"internalType": "bytes"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "supportsInterface",
		"inputs": [{
			"name": "interfaceID",
			"type": "bytes4",
			"internalType": "bytes4"
		}],
		"outputs": [{
			"name": "",
			"type": "bool",
			"internalType": "bool"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "text",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}, {
			"name": "key",
			"type": "string",
			"internalType": "string"
		}],
		"outputs": [{
			"name": "",
			"type": "string",
			"internalType": "string"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "zonehash",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"outputs": [{
			"name": "",
			"type": "bytes",
			"internalType": "bytes"
		}],
		"stateMutability": "view"
	},
	{
		"type": "event",
		"name": "ABIChanged",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"indexed": true,
			"internalType": "bytes32"
		}, {
			"name": "contentType",
			"type": "uint256",
			"indexed": true,
			"internalType": "uint256"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "AddrChanged",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"indexed": true,
			"internalType": "bytes32"
		}, {
			"name": "a",
			"type": "address",
			"indexed": false,
			"internalType": "address"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "AddressChanged",
		"inputs": [
			{
				"name": "node",
				"type": "bytes32",
				"indexed": true,
				"internalType": "bytes32"
			},
			{
				"name": "coinType",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			},
			{
				"name": "newAddress",
				"type": "bytes",
				"indexed": false,
				"internalType": "bytes"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "ApprovalForAll",
		"inputs": [
			{
				"name": "owner",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "operator",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "approved",
				"type": "bool",
				"indexed": false,
				"internalType": "bool"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "Approved",
		"inputs": [
			{
				"name": "owner",
				"type": "address",
				"indexed": false,
				"internalType": "address"
			},
			{
				"name": "node",
				"type": "bytes32",
				"indexed": true,
				"internalType": "bytes32"
			},
			{
				"name": "delegate",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "approved",
				"type": "bool",
				"indexed": true,
				"internalType": "bool"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "ContenthashChanged",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"indexed": true,
			"internalType": "bytes32"
		}, {
			"name": "hash",
			"type": "bytes",
			"indexed": false,
			"internalType": "bytes"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "DNSRecordChanged",
		"inputs": [
			{
				"name": "node",
				"type": "bytes32",
				"indexed": true,
				"internalType": "bytes32"
			},
			{
				"name": "name",
				"type": "bytes",
				"indexed": false,
				"internalType": "bytes"
			},
			{
				"name": "resource",
				"type": "uint16",
				"indexed": false,
				"internalType": "uint16"
			},
			{
				"name": "record",
				"type": "bytes",
				"indexed": false,
				"internalType": "bytes"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "DNSRecordDeleted",
		"inputs": [
			{
				"name": "node",
				"type": "bytes32",
				"indexed": true,
				"internalType": "bytes32"
			},
			{
				"name": "name",
				"type": "bytes",
				"indexed": false,
				"internalType": "bytes"
			},
			{
				"name": "resource",
				"type": "uint16",
				"indexed": false,
				"internalType": "uint16"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "DNSZonehashChanged",
		"inputs": [
			{
				"name": "node",
				"type": "bytes32",
				"indexed": true,
				"internalType": "bytes32"
			},
			{
				"name": "lastzonehash",
				"type": "bytes",
				"indexed": false,
				"internalType": "bytes"
			},
			{
				"name": "zonehash",
				"type": "bytes",
				"indexed": false,
				"internalType": "bytes"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "DataChanged",
		"inputs": [
			{
				"name": "node",
				"type": "bytes32",
				"indexed": true,
				"internalType": "bytes32"
			},
			{
				"name": "indexedKey",
				"type": "string",
				"indexed": true,
				"internalType": "string"
			},
			{
				"name": "key",
				"type": "string",
				"indexed": false,
				"internalType": "string"
			},
			{
				"name": "indexedData",
				"type": "bytes",
				"indexed": true,
				"internalType": "bytes"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "InterfaceChanged",
		"inputs": [
			{
				"name": "node",
				"type": "bytes32",
				"indexed": true,
				"internalType": "bytes32"
			},
			{
				"name": "interfaceID",
				"type": "bytes4",
				"indexed": true,
				"internalType": "bytes4"
			},
			{
				"name": "implementer",
				"type": "address",
				"indexed": false,
				"internalType": "address"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "NameChanged",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"indexed": true,
			"internalType": "bytes32"
		}, {
			"name": "name",
			"type": "string",
			"indexed": false,
			"internalType": "string"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "PubkeyChanged",
		"inputs": [
			{
				"name": "node",
				"type": "bytes32",
				"indexed": true,
				"internalType": "bytes32"
			},
			{
				"name": "x",
				"type": "bytes32",
				"indexed": false,
				"internalType": "bytes32"
			},
			{
				"name": "y",
				"type": "bytes32",
				"indexed": false,
				"internalType": "bytes32"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "TextChanged",
		"inputs": [
			{
				"name": "node",
				"type": "bytes32",
				"indexed": true,
				"internalType": "bytes32"
			},
			{
				"name": "indexedKey",
				"type": "string",
				"indexed": true,
				"internalType": "string"
			},
			{
				"name": "key",
				"type": "string",
				"indexed": false,
				"internalType": "string"
			},
			{
				"name": "value",
				"type": "string",
				"indexed": false,
				"internalType": "string"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "VersionChanged",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"indexed": true,
			"internalType": "bytes32"
		}, {
			"name": "newVersion",
			"type": "uint64",
			"indexed": false,
			"internalType": "uint64"
		}],
		"anonymous": false
	},
	{
		"type": "error",
		"name": "InvalidEVMAddress",
		"inputs": [{
			"name": "addressBytes",
			"type": "bytes",
			"internalType": "bytes"
		}]
	},
	{
		"type": "error",
		"name": "OffsetOutOfBoundsError",
		"inputs": [{
			"name": "offset",
			"type": "uint256",
			"internalType": "uint256"
		}, {
			"name": "length",
			"type": "uint256",
			"internalType": "uint256"
		}]
	},
	{
		"type": "error",
		"name": "ZeroAddress",
		"inputs": []
	}
];
// ../../web/src/lib/abi/oneLookup.ts
var oneLookupAbi = [
	{
		"type": "constructor",
		"inputs": [
			{
				"name": "ens_",
				"type": "address",
				"internalType": "contract ENS"
			},
			{
				"name": "factory_",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "reverseRegistrar_",
				"type": "address",
				"internalType": "address"
			}
		],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "MAX_NAME_LENGTH",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "addr",
		"inputs": [{
			"name": "name",
			"type": "string",
			"internalType": "string"
		}],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "ens",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "contract ENS"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "factory",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "contract TLDFactory"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "labelhash",
		"inputs": [{
			"name": "label",
			"type": "string",
			"internalType": "string"
		}],
		"outputs": [{
			"name": "",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"stateMutability": "pure"
	},
	{
		"type": "function",
		"name": "nameInfo",
		"inputs": [{
			"name": "name",
			"type": "string",
			"internalType": "string"
		}],
		"outputs": [
			{
				"name": "exists",
				"type": "bool",
				"internalType": "bool"
			},
			{
				"name": "owner",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "expires",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "inGracePeriod",
				"type": "bool",
				"internalType": "bool"
			},
			{
				"name": "available",
				"type": "bool",
				"internalType": "bool"
			},
			{
				"name": "yearlyPriceWei",
				"type": "uint256",
				"internalType": "uint256"
			}
		],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "namehash",
		"inputs": [{
			"name": "name",
			"type": "string",
			"internalType": "string"
		}],
		"outputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"stateMutability": "pure"
	},
	{
		"type": "function",
		"name": "resolve",
		"inputs": [{
			"name": "name",
			"type": "string",
			"internalType": "string"
		}],
		"outputs": [
			{
				"name": "node",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "registryOwner",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "resolver",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "resolvedAddress",
				"type": "address",
				"internalType": "address"
			}
		],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "reverse",
		"inputs": [{
			"name": "account",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [{
			"name": "name",
			"type": "string",
			"internalType": "string"
		}, {
			"name": "forwardConfirmed",
			"type": "bool",
			"internalType": "bool"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "reverseRegistrar",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "contract IReverseRegistrar"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "text",
		"inputs": [{
			"name": "name",
			"type": "string",
			"internalType": "string"
		}, {
			"name": "key",
			"type": "string",
			"internalType": "string"
		}],
		"outputs": [{
			"name": "",
			"type": "string",
			"internalType": "string"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "tldInfo",
		"inputs": [{
			"name": "tld",
			"type": "string",
			"internalType": "string"
		}],
		"outputs": [
			{
				"name": "exists",
				"type": "bool",
				"internalType": "bool"
			},
			{
				"name": "holder",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "registrar",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "controller",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "reserved",
				"type": "bool",
				"internalType": "bool"
			},
			{
				"name": "mintPriceWei",
				"type": "uint256",
				"internalType": "uint256"
			}
		],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "tokenId",
		"inputs": [{
			"name": "label",
			"type": "string",
			"internalType": "string"
		}],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "pure"
	},
	{
		"type": "error",
		"name": "InvalidName",
		"inputs": []
	},
	{
		"type": "error",
		"name": "NonAsciiName",
		"inputs": []
	},
	{
		"type": "error",
		"name": "NotSecondLevel",
		"inputs": []
	},
	{
		"type": "error",
		"name": "ZeroAddress",
		"inputs": []
	}
];
// ../../web/src/lib/abi/ensRegistry.ts
var ensRegistryAbi = [
	{
		"type": "constructor",
		"inputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "isApprovedForAll",
		"inputs": [{
			"name": "owner",
			"type": "address",
			"internalType": "address"
		}, {
			"name": "operator",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [{
			"name": "",
			"type": "bool",
			"internalType": "bool"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "owner",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "recordExists",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"outputs": [{
			"name": "",
			"type": "bool",
			"internalType": "bool"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "resolver",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "setApprovalForAll",
		"inputs": [{
			"name": "operator",
			"type": "address",
			"internalType": "address"
		}, {
			"name": "approved",
			"type": "bool",
			"internalType": "bool"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setOwner",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}, {
			"name": "owner",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setRecord",
		"inputs": [
			{
				"name": "node",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "owner",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "resolver",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "ttl",
				"type": "uint64",
				"internalType": "uint64"
			}
		],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setResolver",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}, {
			"name": "resolver",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setSubnodeOwner",
		"inputs": [
			{
				"name": "node",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "label",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "owner",
				"type": "address",
				"internalType": "address"
			}
		],
		"outputs": [{
			"name": "",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setSubnodeRecord",
		"inputs": [
			{
				"name": "node",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "label",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "owner",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "resolver",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "ttl",
				"type": "uint64",
				"internalType": "uint64"
			}
		],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setTTL",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}, {
			"name": "ttl",
			"type": "uint64",
			"internalType": "uint64"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "ttl",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"outputs": [{
			"name": "",
			"type": "uint64",
			"internalType": "uint64"
		}],
		"stateMutability": "view"
	},
	{
		"type": "event",
		"name": "ApprovalForAll",
		"inputs": [
			{
				"name": "owner",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "operator",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "approved",
				"type": "bool",
				"indexed": false,
				"internalType": "bool"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "NewOwner",
		"inputs": [
			{
				"name": "node",
				"type": "bytes32",
				"indexed": true,
				"internalType": "bytes32"
			},
			{
				"name": "label",
				"type": "bytes32",
				"indexed": true,
				"internalType": "bytes32"
			},
			{
				"name": "owner",
				"type": "address",
				"indexed": false,
				"internalType": "address"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "NewResolver",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"indexed": true,
			"internalType": "bytes32"
		}, {
			"name": "resolver",
			"type": "address",
			"indexed": false,
			"internalType": "address"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "NewTTL",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"indexed": true,
			"internalType": "bytes32"
		}, {
			"name": "ttl",
			"type": "uint64",
			"indexed": false,
			"internalType": "uint64"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "Transfer",
		"inputs": [{
			"name": "node",
			"type": "bytes32",
			"indexed": true,
			"internalType": "bytes32"
		}, {
			"name": "owner",
			"type": "address",
			"indexed": false,
			"internalType": "address"
		}],
		"anonymous": false
	}
];
// ../../web/src/lib/abi/reverseRegistrar.ts
var reverseRegistrarAbi = [
	{
		"type": "constructor",
		"inputs": [{
			"name": "ensAddr",
			"type": "address",
			"internalType": "contract ENS"
		}],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "claim",
		"inputs": [{
			"name": "owner",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [{
			"name": "",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "claimForAddr",
		"inputs": [
			{
				"name": "addr",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "owner",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "resolver",
				"type": "address",
				"internalType": "address"
			}
		],
		"outputs": [{
			"name": "",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "claimWithResolver",
		"inputs": [{
			"name": "owner",
			"type": "address",
			"internalType": "address"
		}, {
			"name": "resolver",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [{
			"name": "",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "controllers",
		"inputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [{
			"name": "",
			"type": "bool",
			"internalType": "bool"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "defaultResolver",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "contract NameResolver"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "ens",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "contract ENS"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "node",
		"inputs": [{
			"name": "addr",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [{
			"name": "",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"stateMutability": "pure"
	},
	{
		"type": "function",
		"name": "owner",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "renounceOwnership",
		"inputs": [],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setController",
		"inputs": [{
			"name": "controller",
			"type": "address",
			"internalType": "address"
		}, {
			"name": "enabled",
			"type": "bool",
			"internalType": "bool"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setDefaultResolver",
		"inputs": [{
			"name": "resolver",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setName",
		"inputs": [{
			"name": "name",
			"type": "string",
			"internalType": "string"
		}],
		"outputs": [{
			"name": "",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setNameForAddr",
		"inputs": [
			{
				"name": "addr",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "owner",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "resolver",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "name",
				"type": "string",
				"internalType": "string"
			}
		],
		"outputs": [{
			"name": "",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "transferOwnership",
		"inputs": [{
			"name": "newOwner",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "event",
		"name": "ControllerChanged",
		"inputs": [{
			"name": "controller",
			"type": "address",
			"indexed": true,
			"internalType": "address"
		}, {
			"name": "enabled",
			"type": "bool",
			"indexed": false,
			"internalType": "bool"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "DefaultResolverChanged",
		"inputs": [{
			"name": "resolver",
			"type": "address",
			"indexed": true,
			"internalType": "contract NameResolver"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "OwnershipTransferred",
		"inputs": [{
			"name": "previousOwner",
			"type": "address",
			"indexed": true,
			"internalType": "address"
		}, {
			"name": "newOwner",
			"type": "address",
			"indexed": true,
			"internalType": "address"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "ReverseClaimed",
		"inputs": [{
			"name": "addr",
			"type": "address",
			"indexed": true,
			"internalType": "address"
		}, {
			"name": "node",
			"type": "bytes32",
			"indexed": true,
			"internalType": "bytes32"
		}],
		"anonymous": false
	}
];
// ../../web/src/lib/abi/oneKeyRegistry.ts
var oneKeyRegistryAbi = [
	{
		"type": "function",
		"name": "MAX_EXT",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "clearKeys",
		"inputs": [],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "keysOf",
		"inputs": [{
			"name": "account",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [{
			"name": "",
			"type": "tuple",
			"internalType": "struct OneKeyRegistry.Keys",
			"components": [
				{
					"name": "identityKey",
					"type": "bytes32",
					"internalType": "bytes32"
				},
				{
					"name": "signedPrekey",
					"type": "bytes32",
					"internalType": "bytes32"
				},
				{
					"name": "extHash",
					"type": "bytes32",
					"internalType": "bytes32"
				},
				{
					"name": "version",
					"type": "uint32",
					"internalType": "uint32"
				},
				{
					"name": "keysBlock",
					"type": "uint64",
					"internalType": "uint64"
				},
				{
					"name": "keysAt",
					"type": "uint64",
					"internalType": "uint64"
				},
				{
					"name": "prekeyAt",
					"type": "uint64",
					"internalType": "uint64"
				}
			]
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "rotatePrekey",
		"inputs": [{
			"name": "signedPrekey",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setKeys",
		"inputs": [
			{
				"name": "identityKey",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "signedPrekey",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "ext",
				"type": "bytes",
				"internalType": "bytes"
			}
		],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "event",
		"name": "KeysCleared",
		"inputs": [{
			"name": "account",
			"type": "address",
			"indexed": true,
			"internalType": "address"
		}, {
			"name": "version",
			"type": "uint32",
			"indexed": false,
			"internalType": "uint32"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "KeysSet",
		"inputs": [
			{
				"name": "account",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "version",
				"type": "uint32",
				"indexed": false,
				"internalType": "uint32"
			},
			{
				"name": "identityKey",
				"type": "bytes32",
				"indexed": false,
				"internalType": "bytes32"
			},
			{
				"name": "signedPrekey",
				"type": "bytes32",
				"indexed": false,
				"internalType": "bytes32"
			},
			{
				"name": "ext",
				"type": "bytes",
				"indexed": false,
				"internalType": "bytes"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "PrekeyRotated",
		"inputs": [
			{
				"name": "account",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "version",
				"type": "uint32",
				"indexed": false,
				"internalType": "uint32"
			},
			{
				"name": "signedPrekey",
				"type": "bytes32",
				"indexed": false,
				"internalType": "bytes32"
			}
		],
		"anonymous": false
	},
	{
		"type": "error",
		"name": "ExtTooLarge",
		"inputs": []
	},
	{
		"type": "error",
		"name": "NotRegistered",
		"inputs": []
	},
	{
		"type": "error",
		"name": "ZeroKey",
		"inputs": []
	}
];
// ../../web/src/lib/abi/oneMarket.ts
var oneMarketAbi = [
	{
		"type": "constructor",
		"inputs": [
			{
				"name": "factory_",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "owner_",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "feeRecipient_",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "feeBps_",
				"type": "uint256",
				"internalType": "uint256"
			}
		],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "MAX_DURATION",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "MAX_FEE_BPS",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "MAX_LABEL_LENGTH",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "acceptOffer",
		"inputs": [
			{
				"name": "tld",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "id",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "bidder",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "amount",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "minProceeds",
				"type": "uint256",
				"internalType": "uint256"
			}
		],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "acceptOwnership",
		"inputs": [],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "accruedFees",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "assetKey",
		"inputs": [{
			"name": "tld",
			"type": "uint256",
			"internalType": "uint256"
		}, {
			"name": "id",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"stateMutability": "pure"
	},
	{
		"type": "function",
		"name": "buy",
		"inputs": [{
			"name": "tld",
			"type": "uint256",
			"internalType": "uint256"
		}, {
			"name": "id",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [],
		"stateMutability": "payable"
	},
	{
		"type": "function",
		"name": "cancelListing",
		"inputs": [{
			"name": "tld",
			"type": "uint256",
			"internalType": "uint256"
		}, {
			"name": "id",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "cancelOffer",
		"inputs": [{
			"name": "tld",
			"type": "uint256",
			"internalType": "uint256"
		}, {
			"name": "id",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "credits",
		"inputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "escrowed",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "factory",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "contract IMarketFactory"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "feeBps",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "feeRecipient",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "isApproved",
		"inputs": [
			{
				"name": "tld",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "id",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "owner_",
				"type": "address",
				"internalType": "address"
			}
		],
		"outputs": [{
			"name": "",
			"type": "bool",
			"internalType": "bool"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "list",
		"inputs": [
			{
				"name": "tld",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "label",
				"type": "string",
				"internalType": "string"
			},
			{
				"name": "price",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "expiresAt",
				"type": "uint64",
				"internalType": "uint64"
			}
		],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "listingCount",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "listingOf",
		"inputs": [{
			"name": "tld",
			"type": "uint256",
			"internalType": "uint256"
		}, {
			"name": "id",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "",
			"type": "tuple",
			"internalType": "struct OneMarket.ListingView",
			"components": [
				{
					"name": "tld",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "id",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "label",
					"type": "string",
					"internalType": "string"
				},
				{
					"name": "tldLabel",
					"type": "string",
					"internalType": "string"
				},
				{
					"name": "seller",
					"type": "address",
					"internalType": "address"
				},
				{
					"name": "price",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "expiresAt",
					"type": "uint64",
					"internalType": "uint64"
				},
				{
					"name": "feeBps",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "nameExpires",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "valid",
					"type": "bool",
					"internalType": "bool"
				}
			]
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "listings",
		"inputs": [{
			"name": "offset",
			"type": "uint256",
			"internalType": "uint256"
		}, {
			"name": "limit",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "page",
			"type": "tuple[]",
			"internalType": "struct OneMarket.ListingView[]",
			"components": [
				{
					"name": "tld",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "id",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "label",
					"type": "string",
					"internalType": "string"
				},
				{
					"name": "tldLabel",
					"type": "string",
					"internalType": "string"
				},
				{
					"name": "seller",
					"type": "address",
					"internalType": "address"
				},
				{
					"name": "price",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "expiresAt",
					"type": "uint64",
					"internalType": "uint64"
				},
				{
					"name": "feeBps",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "nameExpires",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "valid",
					"type": "bool",
					"internalType": "bool"
				}
			]
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "makeOffer",
		"inputs": [
			{
				"name": "tld",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "label",
				"type": "string",
				"internalType": "string"
			},
			{
				"name": "expiresAt",
				"type": "uint64",
				"internalType": "uint64"
			},
			{
				"name": "minNameExpires",
				"type": "uint256",
				"internalType": "uint256"
			}
		],
		"outputs": [],
		"stateMutability": "payable"
	},
	{
		"type": "function",
		"name": "offerCount",
		"inputs": [{
			"name": "tld",
			"type": "uint256",
			"internalType": "uint256"
		}, {
			"name": "id",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "offerCountBy",
		"inputs": [{
			"name": "bidder",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "offerOf",
		"inputs": [
			{
				"name": "tld",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "id",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "bidder",
				"type": "address",
				"internalType": "address"
			}
		],
		"outputs": [{
			"name": "",
			"type": "tuple",
			"internalType": "struct OneMarket.OfferView",
			"components": [
				{
					"name": "tld",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "id",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "label",
					"type": "string",
					"internalType": "string"
				},
				{
					"name": "tldLabel",
					"type": "string",
					"internalType": "string"
				},
				{
					"name": "bidder",
					"type": "address",
					"internalType": "address"
				},
				{
					"name": "amount",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "expiresAt",
					"type": "uint64",
					"internalType": "uint64"
				},
				{
					"name": "owner",
					"type": "address",
					"internalType": "address"
				},
				{
					"name": "minNameExpires",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "nameExpires",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "valid",
					"type": "bool",
					"internalType": "bool"
				}
			]
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "offersBy",
		"inputs": [
			{
				"name": "bidder",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "offset",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "limit",
				"type": "uint256",
				"internalType": "uint256"
			}
		],
		"outputs": [{
			"name": "page",
			"type": "tuple[]",
			"internalType": "struct OneMarket.OfferView[]",
			"components": [
				{
					"name": "tld",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "id",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "label",
					"type": "string",
					"internalType": "string"
				},
				{
					"name": "tldLabel",
					"type": "string",
					"internalType": "string"
				},
				{
					"name": "bidder",
					"type": "address",
					"internalType": "address"
				},
				{
					"name": "amount",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "expiresAt",
					"type": "uint64",
					"internalType": "uint64"
				},
				{
					"name": "owner",
					"type": "address",
					"internalType": "address"
				},
				{
					"name": "minNameExpires",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "nameExpires",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "valid",
					"type": "bool",
					"internalType": "bool"
				}
			]
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "offersFor",
		"inputs": [
			{
				"name": "tld",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "id",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "offset",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "limit",
				"type": "uint256",
				"internalType": "uint256"
			}
		],
		"outputs": [{
			"name": "page",
			"type": "tuple[]",
			"internalType": "struct OneMarket.OfferView[]",
			"components": [
				{
					"name": "tld",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "id",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "label",
					"type": "string",
					"internalType": "string"
				},
				{
					"name": "tldLabel",
					"type": "string",
					"internalType": "string"
				},
				{
					"name": "bidder",
					"type": "address",
					"internalType": "address"
				},
				{
					"name": "amount",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "expiresAt",
					"type": "uint64",
					"internalType": "uint64"
				},
				{
					"name": "owner",
					"type": "address",
					"internalType": "address"
				},
				{
					"name": "minNameExpires",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "nameExpires",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "valid",
					"type": "bool",
					"internalType": "bool"
				}
			]
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "owner",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "pendingOwner",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "prune",
		"inputs": [{
			"name": "tld",
			"type": "uint256",
			"internalType": "uint256"
		}, {
			"name": "id",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "pruneOffer",
		"inputs": [
			{
				"name": "tld",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "id",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "bidder",
				"type": "address",
				"internalType": "address"
			}
		],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "quote",
		"inputs": [{
			"name": "price",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [{
			"name": "fee",
			"type": "uint256",
			"internalType": "uint256"
		}, {
			"name": "proceeds",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "renounceOwnership",
		"inputs": [],
		"outputs": [],
		"stateMutability": "pure"
	},
	{
		"type": "function",
		"name": "setFeeBps",
		"inputs": [{
			"name": "feeBps_",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "setFeeRecipient",
		"inputs": [{
			"name": "feeRecipient_",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "totalCredits",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "transferOwnership",
		"inputs": [{
			"name": "newOwner",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "withdrawCredit",
		"inputs": [{
			"name": "to",
			"type": "address",
			"internalType": "address payable"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "withdrawFees",
		"inputs": [],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "event",
		"name": "CreditWithdrawn",
		"inputs": [
			{
				"name": "account",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "to",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "amount",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "Credited",
		"inputs": [{
			"name": "account",
			"type": "address",
			"indexed": true,
			"internalType": "address"
		}, {
			"name": "amount",
			"type": "uint256",
			"indexed": false,
			"internalType": "uint256"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "FeeBpsSet",
		"inputs": [{
			"name": "feeBps",
			"type": "uint256",
			"indexed": false,
			"internalType": "uint256"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "FeeRecipientSet",
		"inputs": [{
			"name": "feeRecipient",
			"type": "address",
			"indexed": true,
			"internalType": "address"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "FeesWithdrawn",
		"inputs": [{
			"name": "to",
			"type": "address",
			"indexed": true,
			"internalType": "address"
		}, {
			"name": "amount",
			"type": "uint256",
			"indexed": false,
			"internalType": "uint256"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "Listed",
		"inputs": [
			{
				"name": "tld",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			},
			{
				"name": "id",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			},
			{
				"name": "seller",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "price",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			},
			{
				"name": "expiresAt",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "ListingCancelled",
		"inputs": [
			{
				"name": "tld",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			},
			{
				"name": "id",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			},
			{
				"name": "seller",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "ListingPruned",
		"inputs": [
			{
				"name": "tld",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			},
			{
				"name": "id",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			},
			{
				"name": "seller",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "OfferCancelled",
		"inputs": [
			{
				"name": "tld",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			},
			{
				"name": "id",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			},
			{
				"name": "bidder",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "amount",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "OfferMade",
		"inputs": [
			{
				"name": "tld",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			},
			{
				"name": "id",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			},
			{
				"name": "bidder",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "owner",
				"type": "address",
				"indexed": false,
				"internalType": "address"
			},
			{
				"name": "amount",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			},
			{
				"name": "expiresAt",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			},
			{
				"name": "minNameExpires",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "OfferPruned",
		"inputs": [
			{
				"name": "tld",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			},
			{
				"name": "id",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			},
			{
				"name": "bidder",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "amount",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "OwnershipTransferStarted",
		"inputs": [{
			"name": "previousOwner",
			"type": "address",
			"indexed": true,
			"internalType": "address"
		}, {
			"name": "newOwner",
			"type": "address",
			"indexed": true,
			"internalType": "address"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "OwnershipTransferred",
		"inputs": [{
			"name": "previousOwner",
			"type": "address",
			"indexed": true,
			"internalType": "address"
		}, {
			"name": "newOwner",
			"type": "address",
			"indexed": true,
			"internalType": "address"
		}],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "Sold",
		"inputs": [
			{
				"name": "tld",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			},
			{
				"name": "id",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			},
			{
				"name": "buyer",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "seller",
				"type": "address",
				"indexed": false,
				"internalType": "address"
			},
			{
				"name": "price",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			},
			{
				"name": "fee",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			},
			{
				"name": "fromOffer",
				"type": "bool",
				"indexed": false,
				"internalType": "bool"
			}
		],
		"anonymous": false
	},
	{
		"type": "error",
		"name": "BadExpiry",
		"inputs": []
	},
	{
		"type": "error",
		"name": "FeeTooHigh",
		"inputs": []
	},
	{
		"type": "error",
		"name": "InvalidLabel",
		"inputs": []
	},
	{
		"type": "error",
		"name": "ListingExpired",
		"inputs": []
	},
	{
		"type": "error",
		"name": "ListingOutlivesName",
		"inputs": []
	},
	{
		"type": "error",
		"name": "ListingStale",
		"inputs": []
	},
	{
		"type": "error",
		"name": "ListingStillValid",
		"inputs": []
	},
	{
		"type": "error",
		"name": "NameExpired",
		"inputs": []
	},
	{
		"type": "error",
		"name": "NameExpiresTooSoon",
		"inputs": [{
			"name": "required",
			"type": "uint256",
			"internalType": "uint256"
		}, {
			"name": "actual",
			"type": "uint256",
			"internalType": "uint256"
		}]
	},
	{
		"type": "error",
		"name": "NoOffer",
		"inputs": []
	},
	{
		"type": "error",
		"name": "NotListed",
		"inputs": []
	},
	{
		"type": "error",
		"name": "NotOwner",
		"inputs": []
	},
	{
		"type": "error",
		"name": "NotSeller",
		"inputs": []
	},
	{
		"type": "error",
		"name": "NothingToWithdraw",
		"inputs": []
	},
	{
		"type": "error",
		"name": "OfferChanged",
		"inputs": [{
			"name": "expected",
			"type": "uint256",
			"internalType": "uint256"
		}, {
			"name": "actual",
			"type": "uint256",
			"internalType": "uint256"
		}]
	},
	{
		"type": "error",
		"name": "OfferExpired",
		"inputs": []
	},
	{
		"type": "error",
		"name": "OfferNotForYou",
		"inputs": []
	},
	{
		"type": "error",
		"name": "OfferStillOpen",
		"inputs": []
	},
	{
		"type": "error",
		"name": "OwnAsset",
		"inputs": []
	},
	{
		"type": "error",
		"name": "ProceedsTooLow",
		"inputs": [{
			"name": "minimum",
			"type": "uint256",
			"internalType": "uint256"
		}, {
			"name": "actual",
			"type": "uint256",
			"internalType": "uint256"
		}]
	},
	{
		"type": "error",
		"name": "RenounceDisabled",
		"inputs": []
	},
	{
		"type": "error",
		"name": "TransferFailed",
		"inputs": []
	},
	{
		"type": "error",
		"name": "UnknownTld",
		"inputs": []
	},
	{
		"type": "error",
		"name": "WrongPrice",
		"inputs": [{
			"name": "expected",
			"type": "uint256",
			"internalType": "uint256"
		}, {
			"name": "sent",
			"type": "uint256",
			"internalType": "uint256"
		}]
	},
	{
		"type": "error",
		"name": "ZeroAddress",
		"inputs": []
	},
	{
		"type": "error",
		"name": "ZeroPrice",
		"inputs": []
	}
];
// ../../web/src/lib/errors.ts
/** Error type thrown by every library function. `message` is always a sentence fit for users. */
var OneError = class extends Error {
	/** A contract error name (e.g. `Reserved`) or a ClientErrorCode. */
	code;
	/** Decoded contract error arguments, when the error came from a contract. */
	args;
	/** Extra structured details (e.g. the new price for `PriceIncreased`). */
	details;
	constructor(code, message, opts = {}) {
		super(message, opts.cause === void 0 ? void 0 : { cause: opts.cause });
		this.name = "OneError";
		this.code = code;
		this.args = opts.args ?? [];
		this.details = opts.details ?? {};
	}
};
/** Client error code -> default sentence. */
var CLIENT_ERROR_SENTENCES = {
	InvalidInput: "The input is not valid.",
	WrongNetwork: "Your wallet is on the wrong network.",
	PriceIncreased: "The price went up since you approved it. Review the new price and confirm again.",
	NotOwner: "You do not own this name.",
	NotHolder: "You do not hold this TLD.",
	NotProtocolOwner: "Only the protocol owner can do this.",
	NoResolver: "This name has no resolver. Set a resolver first.",
	CommitmentNotReady: "The 60-second wait after the commitment is not over yet.",
	CommitmentExpired: "The commitment is older than 24 hours. Start again.",
	UserRejected: "You rejected the request in your wallet.",
	DeploymentMismatch: "The contracts on this network do not match the app's configuration. The app will not operate.",
	TransactionReverted: "The transaction failed on chain.",
	ReceiptTimeout: "The transaction was sent but is not confirmed yet. It may still confirm: do not send it again.",
	InFlight: "A transaction for this action is already waiting for confirmation. Wait for it before sending another.",
	SendUncertain: "Your wallet reported an error after you confirmed, and the transaction may have been sent anyway. Check your wallet's activity before doing this again; the page shows the result once it is on chain.",
	CommitmentMismatch: "The saved registration does not match its commitment, so it cannot be used. Nothing was paid; start again.",
	RpcUnavailable: "The network could not be reached. Try again in a moment.",
	NoWallet: "No browser wallet was found.",
	WalletNotAuthorized: "Your wallet is locked, or this site is no longer connected to it with this account. Unlock the wallet, connect this account again, and repeat the step. Nothing was sent.",
	Unknown: "Something went wrong."
};
(() => {
	const abis = [
		tldFactoryAbi,
		tldControllerAbi,
		tldRegistrarAbi,
		onePublicResolverAbi,
		oneLookupAbi,
		ensRegistryAbi,
		reverseRegistrarAbi,
		oneMarketAbi
	];
	const seen = /* @__PURE__ */ new Set();
	const out = [];
	for (const abi of abis) for (const item of abi) {
		if (item.type !== "error") continue;
		const sig = `${item.name}(${item.inputs.map((i) => i.type).join(",")})`;
		if (seen.has(sig)) continue;
		seen.add(sig);
		out.push(item);
	}
	return out;
})();
/** Shorthand for library-raised errors. */
function clientError(code, message, details) {
	return new OneError(code, message ?? CLIENT_ERROR_SENTENCES[code], details ? { details } : {});
}
var multicallPresence = /* @__PURE__ */ new WeakMap();
/**
* True if Multicall3 is configured for the chain and has code there (checked once per client).
* A failed check is not remembered: the next call asks again (a single network error must not
* switch the whole session to single reads).
*/
async function hasMulticall3(client, chain) {
	const addr = chain.multicall3;
	if (!addr) return false;
	let m = multicallPresence.get(client);
	if (!m) {
		m = /* @__PURE__ */ new Map();
		multicallPresence.set(client, m);
	}
	let p = m.get(addr);
	if (!p) {
		const cache = m;
		p = client.getCode({ address: addr }).then((code) => !!code && code !== "0x").catch(() => {
			cache.delete(addr);
			return false;
		});
		m.set(addr, p);
	}
	return p;
}
/**
* True when a direct read failed because the contract itself answered with a revert: decoded
* revert data, an explicit "execution reverted" signal, or a call that returned nothing.
* Anything else from viem — HTTP 429 / 5xx, timeouts, socket errors, JSON-RPC errors such as
* -32603 "internal error" (which viem itself maps to a "revert" when it has no data) — is not.
*/
function isGenuineRevert(e) {
	if (!(e instanceof BaseError)) return false;
	if (e.walk((x) => x instanceof ContractFunctionZeroDataError || x instanceof AbiDecodingZeroDataError)) return true;
	const r = e.walk((x) => x instanceof ContractFunctionRevertedError);
	if (!r) return false;
	if (typeof r.raw === "string" && /^0x[0-9a-fA-F]{8}/.test(r.raw)) return true;
	const texts = [];
	r.walk((x) => {
		const o = x;
		for (const t of [
			o.reason,
			o.details,
			o.shortMessage
		]) if (typeof t === "string") texts.push(t);
		return false;
	});
	return texts.some((t) => /execution reverted/i.test(t));
}
/**
* True when a read failed for any reason other than a genuine contract revert (see
* `isGenuineRevert`). Only viem errors are judged; anything else (e.g. a test double's plain
* Error) counts as a contract failure.
*/
function isTransportFailure(e) {
	return e instanceof BaseError && !isGenuineRevert(e);
}
/**
* In a Multicall3 result, a per-call failure returned BY Multicall3 is the contract's answer.
* A failure of the whole `aggregate3` request (with allowFailure it cannot revert at the top
* level, so it is always a transport / node problem) is not: viem then marks every call of the
* request as failed with the error of the `aggregate3` read.
*/
function isWholeMulticallFailure(e) {
	if (!(e instanceof BaseError)) return false;
	const exec = e.walk((x) => x instanceof ContractFunctionExecutionError);
	return !exec || exec.functionName === "aggregate3";
}
var MULTICALL_MAX_BYTES = 8e3;
var sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));
async function withRetry(fn, opts) {
	const retries = opts.retries ?? 3;
	const sleep = opts.sleep ?? sleepMs;
	for (let attempt = 0;; attempt++) try {
		return await fn();
	} catch (e) {
		if (!isTransportFailure(e) && !isWholeMulticallFailure(e)) throw e;
		if (attempt >= retries) throw new OneError("RpcUnavailable", CLIENT_ERROR_SENTENCES.RpcUnavailable, { cause: e });
		await sleep((opts.backoffMs ?? 600) * 2 ** attempt);
	}
}
/** Splits calls into Multicall3 requests that stay well under the relay's calldata cap. */
function multicallChunks(calls, maxCalls) {
	const out = [];
	let cur = [];
	let bytes = 0;
	for (const c of calls) {
		let size = 200;
		try {
			size += (encodeFunctionData({
				abi: c.abi,
				functionName: c.functionName,
				args: c.args ?? []
			}).length - 2) / 2;
		} catch {}
		if (cur.length > 0 && (cur.length >= maxCalls || bytes + size > MULTICALL_MAX_BYTES)) {
			out.push(cur);
			cur = [];
			bytes = 0;
		}
		cur.push(c);
		bytes += size;
	}
	if (cur.length > 0) out.push(cur);
	return out;
}
/**
* Reads several contract values. Uses Multicall3 when it exists on the chain (requests of at most
* `chunkSize` calls, one after the other), otherwise single reads with at most `concurrency` in
* flight, so a long list never bursts the relay's rate limit.
*
* A contract that reverts (or returns nothing) gives `{ ok: false }`: that is the chain's answer.
* A transport failure (429, 5xx, timeout…) is retried with backoff and then THROWN as
* OneError("RpcUnavailable"): it must never be read as chain state ("no owner", "0").
*/
async function readMany(client, chain, calls, blockNumber, opts = {}) {
	if (calls.length === 0) return [];
	const block = blockNumber === void 0 ? {} : { blockNumber };
	if (await hasMulticall3(client, chain)) {
		const out = [];
		for (const chunk of multicallChunks(calls, opts.chunkSize ?? 40)) {
			const res = await withRetry(async () => {
				const r = await client.multicall({
					contracts: chunk,
					allowFailure: true,
					batchSize: 0,
					multicallAddress: chain.multicall3,
					...block
				});
				const transport = r.find((x) => x.status !== "success" && isWholeMulticallFailure(x.error));
				if (transport) throw transport.error;
				return r;
			}, opts);
			for (const r of res) out.push(r.status === "success" ? {
				ok: true,
				value: r.result
			} : {
				ok: false,
				error: r.error
			});
		}
		return out;
	}
	const results = new Array(calls.length);
	let next = 0;
	const worker = async () => {
		while (next < calls.length) {
			const i = next++;
			const c = calls[i];
			try {
				const value = await withRetry(() => client.readContract({
					address: c.address,
					abi: c.abi,
					functionName: c.functionName,
					args: c.args ?? [],
					...block
				}), opts);
				results[i] = {
					ok: true,
					value
				};
			} catch (error) {
				if (error instanceof OneError && error.code === "RpcUnavailable") throw error;
				results[i] = {
					ok: false,
					error
				};
			}
		}
	};
	await Promise.all(Array.from({ length: Math.min(opts.concurrency ?? 4, calls.length) }, worker));
	return results;
}
/** The value of a successful read, or throws its error. */
function must(r) {
	if (!r) throw new Error("missing read result");
	if (!r.ok) throw r.error;
	return r.value;
}
/** The value of a successful read, or `fallback` when it failed. */
function orElse(r, fallback) {
	return r && r.ok ? r.value : fallback;
}
/** Latest block number and timestamp, read together so a lookup is a consistent snapshot. */
async function latestBlock(client) {
	const b = await client.getBlock({ blockTag: "latest" });
	return {
		number: b.number,
		timestamp: b.timestamp
	};
}
/** viem Chain object for a ChainConfig. */
function viemChain(chain, rpcUrl) {
	if (chain.chainId === 1) return mainnet;
	return defineChain({
		id: chain.chainId,
		name: chain.name,
		nativeCurrency: {
			name: "Ether",
			symbol: "ETH",
			decimals: 18
		},
		rpcUrls: { default: { http: [rpcUrl ?? chain.rpcUrl] } }
	});
}
/** Length tier (0-based) of a label: min(strlen, 6) - 1, as TierPricing.tierOf / TLDFactory.mintPrice. */
function tierOf(label) {
	const len = strlen(label);
	if (len === 0) throw new Error("The label is empty.");
	return Math.min(len, 6) - 1;
}
var ETH = 10n ** 18n;
Object.freeze([
	100n * ETH,
	10n * ETH,
	ETH,
	ETH / 10n,
	ETH / 100n,
	ETH / 1000n
]);
/** max(tier price, premium, floor), as TierPricing.yearlyPrice. */
function effectiveYearlyPrice(tierPriceWei, premiumWei, floorWei) {
	let p = tierPriceWei;
	if (premiumWei > p) p = premiumWei;
	return p > floorWei ? p : floorWei;
}
/**
* The yearly price once every listed pending increase has landed (pending increases only ever
* raise a component; decreases are immediate on chain).
*/
function yearlyPriceAfterPending(current, pending) {
	let { tierPriceWei, premiumWei, floorWei } = current;
	for (const p of pending) if (p.kind === "tier") tierPriceWei = p.valueWei;
	else if (p.kind === "premium") premiumWei = p.valueWei;
	else if (p.kind === "floor") floorWei = p.valueWei;
	return effectiveYearlyPrice(tierPriceWei, premiumWei, floorWei);
}
// ../../web/src/lib/read.ts
/**
* Read-only lookups. Every function takes a viem PublicClient and the chain config, reads a
* consistent snapshot (one block number for all calls) and returns a fully typed object.
* No function here sends a transaction or needs a wallet.
*/
/** Fixed protocol constants (compile-time constants in the contracts; verified by the integration tests). */
var PROTOCOL_CONSTANTS = {
	gracePeriod: 90n * 86400n,
	minRegistrationDuration: 28n * 86400n,
	maxRegistrationHorizon: 3650n * 86400n,
	minCommitmentAge: 60n,
	maxCommitmentAge: 86400n,
	priceIncreaseDelay: 30n * 86400n,
	unregisteredPremiumDelay: 86400n,
	protocolSharePercent: 15n
};
var factoryCall = (chain, functionName, args = []) => ({
	address: chain.addresses.factory,
	abi: tldFactoryAbi,
	functionName,
	args
});
var nonZero = (a) => a && a !== "0x0000000000000000000000000000000000000000" ? getAddress(a) : null;
function normalizedOrThrow(input) {
	const r = normalizeName(input);
	if (!r.ok) throw clientError("InvalidInput", r.reason);
	return r;
}
/** Reads a TLD's registrar/controller/holder. */
async function readTldRef(client, chain, label, blockNumber) {
	const id = tokenId(label);
	const [reg, ctl, holder] = await readMany(client, chain, [
		factoryCall(chain, "registrarOf", [id]),
		factoryCall(chain, "controllerOf", [id]),
		factoryCall(chain, "ownerOf", [id])
	], blockNumber);
	const registrar = nonZero(must(reg));
	const controller = nonZero(must(ctl));
	return {
		label,
		tldId: id,
		exists: registrar !== null,
		holder: nonZero(orElse(holder, null)),
		registrar,
		controller
	};
}
/** Reads the registration and price state of `label` under an existing TLD. */
async function readSecondLevel(client, chain, tld, label, isAncestor, snap) {
	const id = tokenId(label);
	const lh = labelhash(label);
	const tier = tierOf(label);
	const ctl = (functionName, args = []) => ({
		address: tld.controller,
		abi: tldControllerAbi,
		functionName,
		args
	});
	const r = await readMany(client, chain, [
		{
			address: tld.registrar,
			abi: tldRegistrarAbi,
			functionName: "nameExpires",
			args: [id]
		},
		{
			address: tld.registrar,
			abi: tldRegistrarAbi,
			functionName: "ownerOf",
			args: [id]
		},
		ctl("available", [label]),
		ctl("yearlyPrice", [label]),
		ctl("tierPrice", [BigInt(tier)]),
		ctl("premiumPrice", [lh]),
		ctl("pendingTierPrice", [BigInt(tier)]),
		ctl("pendingPremiumPrice", [lh]),
		factoryCall(chain, "floorPrice"),
		factoryCall(chain, "pendingFloorPrice"),
		factoryCall(chain, "floorEffectiveAt")
	], snap.blockNumber);
	const expires = must(r[0]);
	const tokenOwner = nonZero(orElse(r[1], null));
	const available = must(r[2]);
	const yearlyPriceWei = must(r[3]);
	const tierPriceWei = must(r[4]);
	const premiumWei = must(r[5]);
	const [pTier, pTierAt] = must(r[6]);
	const [pPrem, pPremAt] = must(r[7]);
	const floorWei = must(r[8]);
	const pFloor = must(r[9]);
	const pFloorAt = must(r[10]);
	const pendingChanges = [];
	if (pTierAt !== 0n) pendingChanges.push({
		kind: "tier",
		valueWei: pTier,
		effectiveAt: pTierAt
	});
	if (pPremAt !== 0n) pendingChanges.push({
		kind: "premium",
		valueWei: pPrem,
		effectiveAt: pPremAt
	});
	if (pFloorAt !== 0n) pendingChanges.push({
		kind: "floor",
		valueWei: pFloor,
		effectiveAt: pFloorAt
	});
	pendingChanges.sort((a, b) => a.effectiveAt < b.effectiveAt ? -1 : a.effectiveAt > b.effectiveAt ? 1 : 0);
	const g = PROTOCOL_CONSTANTS.gracePeriod;
	const exists = expires !== 0n && expires + g >= snap.timestamp;
	const expired = expires !== 0n && expires <= snap.timestamp;
	return {
		name: `${label}.${tld.label}`,
		label,
		tld: tld.label,
		tokenId: id,
		isAncestor,
		exists,
		tokenOwner,
		expires,
		expired,
		inGracePeriod: exists && expired,
		graceEndsAt: expires === 0n ? 0n : expires + g,
		available,
		tier,
		yearlyPriceWei,
		tierPriceWei,
		premiumWei,
		floorWei,
		pendingChanges,
		yearlyPriceAfterPendingWei: yearlyPriceAfterPending({
			tierPriceWei,
			premiumWei,
			floorWei
		}, pendingChanges),
		controller: tld.controller,
		registrar: tld.registrar
	};
}
/** addr(node) on an untrusted resolver: null on no code, revert, or zero. */
async function readAddr(client, chain, resolver, node, blockNumber) {
	if (resolver === "0x0000000000000000000000000000000000000000") return null;
	const [r] = await readMany(client, chain, [{
		address: resolver,
		abi: onePublicResolverAbi,
		functionName: "addr",
		args: [node]
	}], blockNumber);
	return nonZero(orElse(r, null));
}
/**
* Everything about a name: registry owner, resolver, address, and (for second-level names and
* the ancestors of subnames) registration, expiry, availability and price including pending
* changes. Throws OneError("InvalidInput") with the normalisation reason for an invalid name.
*/
async function lookupName(client, chain, input) {
	const norm = normalizedOrThrow(input);
	const split = splitName(norm.name);
	const node = namehash(norm.name);
	const snap0 = await latestBlock(client);
	const snap = {
		blockNumber: snap0.number,
		timestamp: snap0.timestamp
	};
	const [ownerR, resolverR] = await readMany(client, chain, [{
		address: chain.addresses.registry,
		abi: ensRegistryAbi,
		functionName: "owner",
		args: [node]
	}, {
		address: chain.addresses.registry,
		abi: ensRegistryAbi,
		functionName: "resolver",
		args: [node]
	}], snap.blockNumber);
	const registryOwner = getAddress(must(ownerR));
	const resolver = getAddress(must(resolverR));
	const [resolvedAddress, tld] = await Promise.all([readAddr(client, chain, resolver, node, snap.blockNumber), readTldRef(client, chain, split.tld, snap.blockNumber)]);
	let registration = null;
	if (split.secondLevel && tld.registrar && tld.controller) registration = await readSecondLevel(client, chain, {
		...tld,
		registrar: tld.registrar,
		controller: tld.controller
	}, split.secondLevel.label, split.level > 2, snap);
	const warnings = [];
	const expired = registration?.expired ?? false;
	const inGrace = registration?.inGracePeriod ?? false;
	const subject = registration?.isAncestor ? `The parent name ${registration.name}` : "This name";
	if (inGrace) warnings.push(`${subject} has expired and is in its grace period: its records may stop being valid.`);
	else if (expired) warnings.push(`${subject} has expired: its records are not valid and it can be registered by anyone.`);
	if (registration?.isAncestor && (expired || inGrace) && registryOwner !== "0x0000000000000000000000000000000000000000") warnings.push(`This subname's registry record (owner ${registryOwner}) outlives its parent's registration: whoever registers ${registration.name} next can replace it.`);
	if (!tld.exists) warnings.push(`The TLD .${split.tld} does not exist.`);
	if (registration && registration.pendingChanges.length > 0 && registration.yearlyPriceAfterPendingWei > registration.yearlyPriceWei) warnings.push("A price increase is scheduled for this name.");
	return {
		...snap,
		input,
		name: norm.name,
		labels: norm.labels,
		level: split.level,
		node,
		registryOwner,
		resolver,
		resolvedAddress,
		tld,
		registration,
		expired,
		inGrace,
		warnings
	};
}
/** Expiry state of the second-level registration behind `name` (itself or its ancestor). */
async function readRegistrationExpiry(client, chain, name, snap) {
	const split = splitName(name);
	if (!split.secondLevel) return {
		expired: false,
		inGrace: false,
		expires: null,
		ancestor: null
	};
	const [regR] = await readMany(client, chain, [factoryCall(chain, "registrarOf", [tokenId(split.tld)])], snap.blockNumber);
	const registrar = nonZero(must(regR));
	if (!registrar) return {
		expired: false,
		inGrace: false,
		expires: null,
		ancestor: null
	};
	const [expR] = await readMany(client, chain, [{
		address: registrar,
		abi: tldRegistrarAbi,
		functionName: "nameExpires",
		args: [tokenId(split.secondLevel.label)]
	}], snap.blockNumber);
	const expires = must(expR);
	const expired = expires !== 0n && expires <= snap.timestamp;
	const inGrace = expired && expires + PROTOCOL_CONSTANTS.gracePeriod >= snap.timestamp;
	return {
		expired: expires === 0n ? true : expired,
		inGrace,
		expires,
		ancestor: split.level > 2 ? split.secondLevel.name : null
	};
}
/**
* The primary (reverse) name of an address, read at one pinned block. Uses OneLookup.reverse;
* for a non-ASCII stored name (which the contract never confirms) the forward check is done
* here after ENSIP-15 normalisation. `name` is non-null only when forward-confirmed. A confirmed
* name whose registration has expired is still returned, flagged `expired` / `inGrace` with a
* warning.
*/
async function lookupAddress(client, chain, address) {
	if (!isAddress(address, { strict: false })) throw clientError("InvalidInput", "Not a valid Ethereum address.");
	const account = getAddress(address);
	const b = await latestBlock(client);
	const snap = {
		blockNumber: b.number,
		timestamp: b.timestamp
	};
	const base = {
		...snap,
		address: account,
		expired: false,
		inGrace: false,
		expires: null,
		warnings: []
	};
	const [storedName, onchainConfirmed] = await client.readContract({
		address: chain.addresses.lookup,
		abi: oneLookupAbi,
		functionName: "reverse",
		args: [account],
		blockNumber: snap.blockNumber
	});
	if (!storedName) return {
		...base,
		storedName: "",
		name: null,
		forwardConfirmed: false,
		checkedBy: "none"
	};
	const norm = normalizeName(storedName);
	let result;
	if (onchainConfirmed) {
		const ok = norm.ok && norm.name === storedName.toLowerCase();
		result = {
			...base,
			storedName,
			name: ok && norm.ok ? norm.name : null,
			forwardConfirmed: ok,
			checkedBy: "contract"
		};
	} else {
		const isAscii = /^[\x00-\x7f]*$/.test(storedName);
		if (isAscii || !norm.ok || norm.name !== storedName) return {
			...base,
			storedName,
			name: null,
			forwardConfirmed: false,
			checkedBy: isAscii ? "contract" : "client"
		};
		const node = namehash(norm.name);
		const resolver = await client.readContract({
			address: chain.addresses.registry,
			abi: ensRegistryAbi,
			functionName: "resolver",
			args: [node],
			blockNumber: snap.blockNumber
		});
		const resolved = await readAddr(client, chain, getAddress(resolver), node, snap.blockNumber);
		const confirmed = resolved !== null && resolved === account;
		result = {
			...base,
			storedName,
			name: confirmed ? norm.name : null,
			forwardConfirmed: confirmed,
			checkedBy: "client"
		};
	}
	if (result.name) {
		const exp = await readRegistrationExpiry(client, chain, result.name, snap);
		const subject = exp.ancestor ? `The parent name ${exp.ancestor} of this primary name` : "This primary name";
		const warnings = [];
		if (exp.inGrace) warnings.push(`${subject} has expired and is in its grace period: it may soon belong to someone else.`);
		else if (exp.expired) warnings.push(`${subject} has expired: anyone can register it, so do not rely on it.`);
		result = {
			...result,
			expired: exp.expired,
			inGrace: exp.inGrace,
			expires: exp.expires,
			warnings
		};
	}
	return result;
}
/** Text records `keys` of `name` from its resolver. */
async function getTextRecords(client, chain, name, keys) {
	const norm = normalizedOrThrow(name);
	const node = namehash(norm.name);
	const resolver = getAddress(await client.readContract({
		address: chain.addresses.registry,
		abi: ensRegistryAbi,
		functionName: "resolver",
		args: [node]
	}));
	const records = {};
	if (resolver === "0x0000000000000000000000000000000000000000") {
		for (const k of keys) records[k] = "";
		return {
			name: norm.name,
			node,
			resolver,
			records
		};
	}
	const r = await readMany(client, chain, keys.map((k) => ({
		address: resolver,
		abi: onePublicResolverAbi,
		functionName: "text",
		args: [node, k]
	})));
	keys.forEach((k, i) => {
		records[k] = orElse(r[i], "");
	});
	return {
		name: norm.name,
		node,
		resolver,
		records
	};
}
new Set(/* @__PURE__ */ JSON.parse("[\"aaa\",\"aarp\",\"abb\",\"abbott\",\"abbvie\",\"abc\",\"able\",\"abogado\",\"abudhabi\",\"ac\",\"academy\",\"accenture\",\"accountant\",\"accountants\",\"aco\",\"actor\",\"ad\",\"ads\",\"adult\",\"ae\",\"aeg\",\"aero\",\"aetna\",\"af\",\"afl\",\"africa\",\"ag\",\"agakhan\",\"agency\",\"ai\",\"aig\",\"airbus\",\"airforce\",\"airtel\",\"akdn\",\"al\",\"alibaba\",\"alipay\",\"allfinanz\",\"allstate\",\"ally\",\"alsace\",\"alstom\",\"am\",\"amazon\",\"americanexpress\",\"americanfamily\",\"amex\",\"amfam\",\"amica\",\"amsterdam\",\"analytics\",\"android\",\"anquan\",\"anz\",\"ao\",\"aol\",\"apartments\",\"app\",\"apple\",\"aq\",\"aquarelle\",\"ar\",\"arab\",\"aramco\",\"archi\",\"army\",\"arpa\",\"art\",\"arte\",\"as\",\"asda\",\"asia\",\"associates\",\"at\",\"athleta\",\"attorney\",\"au\",\"auction\",\"audi\",\"audible\",\"audio\",\"auspost\",\"author\",\"auto\",\"autos\",\"aw\",\"aws\",\"ax\",\"axa\",\"az\",\"azure\",\"ba\",\"baby\",\"baidu\",\"banamex\",\"band\",\"bank\",\"bar\",\"barcelona\",\"barclaycard\",\"barclays\",\"barefoot\",\"bargains\",\"baseball\",\"basketball\",\"bauhaus\",\"bayern\",\"bb\",\"bbc\",\"bbt\",\"bbva\",\"bcg\",\"bcn\",\"bd\",\"be\",\"beats\",\"beauty\",\"beer\",\"berlin\",\"best\",\"bestbuy\",\"bet\",\"bf\",\"bg\",\"bh\",\"bharti\",\"bi\",\"bible\",\"bid\",\"bike\",\"bing\",\"bingo\",\"bio\",\"biz\",\"bj\",\"black\",\"blackfriday\",\"blockbuster\",\"blog\",\"bloomberg\",\"blue\",\"bm\",\"bms\",\"bmw\",\"bn\",\"bnpparibas\",\"bo\",\"boats\",\"boehringer\",\"bofa\",\"bom\",\"bond\",\"boo\",\"book\",\"booking\",\"bosch\",\"bostik\",\"boston\",\"bot\",\"boutique\",\"box\",\"br\",\"bradesco\",\"bridgestone\",\"broadway\",\"broker\",\"brother\",\"brussels\",\"bs\",\"bt\",\"build\",\"builders\",\"business\",\"buy\",\"buzz\",\"bv\",\"bw\",\"by\",\"bz\",\"bzh\",\"ca\",\"cab\",\"cafe\",\"cal\",\"call\",\"calvinklein\",\"cam\",\"camera\",\"camp\",\"canon\",\"capetown\",\"capital\",\"capitalone\",\"car\",\"caravan\",\"cards\",\"care\",\"career\",\"careers\",\"cars\",\"casa\",\"case\",\"cash\",\"casino\",\"cat\",\"catering\",\"catholic\",\"cba\",\"cbn\",\"cbre\",\"cc\",\"cd\",\"center\",\"ceo\",\"cern\",\"cf\",\"cfa\",\"cfd\",\"cg\",\"ch\",\"chanel\",\"channel\",\"charity\",\"chase\",\"chat\",\"cheap\",\"chintai\",\"christmas\",\"chrome\",\"church\",\"ci\",\"cipriani\",\"circle\",\"cisco\",\"citadel\",\"citi\",\"citic\",\"city\",\"ck\",\"cl\",\"claims\",\"cleaning\",\"click\",\"clinic\",\"clinique\",\"clothing\",\"cloud\",\"club\",\"clubmed\",\"cm\",\"cn\",\"co\",\"coach\",\"codes\",\"coffee\",\"college\",\"cologne\",\"com\",\"commbank\",\"community\",\"company\",\"compare\",\"computer\",\"comsec\",\"condos\",\"construction\",\"consulting\",\"contact\",\"contractors\",\"cooking\",\"cool\",\"coop\",\"corsica\",\"country\",\"coupon\",\"coupons\",\"courses\",\"cpa\",\"cr\",\"credit\",\"creditcard\",\"creditunion\",\"cricket\",\"crown\",\"crs\",\"cruise\",\"cruises\",\"cu\",\"cuisinella\",\"cv\",\"cw\",\"cx\",\"cy\",\"cymru\",\"cyou\",\"cz\",\"dad\",\"dance\",\"data\",\"date\",\"dating\",\"datsun\",\"day\",\"dclk\",\"dds\",\"de\",\"deal\",\"dealer\",\"deals\",\"degree\",\"delivery\",\"dell\",\"deloitte\",\"delta\",\"democrat\",\"dental\",\"dentist\",\"desi\",\"design\",\"dev\",\"dhl\",\"diamonds\",\"diet\",\"digital\",\"direct\",\"directory\",\"discount\",\"discover\",\"dish\",\"diy\",\"dj\",\"dk\",\"dm\",\"dnp\",\"do\",\"docs\",\"doctor\",\"dog\",\"domains\",\"download\",\"drive\",\"dtv\",\"dubai\",\"dupont\",\"durban\",\"dvag\",\"dvr\",\"dz\",\"earth\",\"eat\",\"ec\",\"eco\",\"edeka\",\"edu\",\"education\",\"ee\",\"eg\",\"email\",\"emerck\",\"energy\",\"engineer\",\"engineering\",\"enterprises\",\"epson\",\"equipment\",\"er\",\"ericsson\",\"erni\",\"es\",\"esq\",\"estate\",\"et\",\"eu\",\"eurovision\",\"eus\",\"events\",\"exchange\",\"expert\",\"exposed\",\"express\",\"extraspace\",\"fage\",\"fail\",\"fairwinds\",\"faith\",\"family\",\"fan\",\"fans\",\"farm\",\"farmers\",\"fashion\",\"fast\",\"fedex\",\"feedback\",\"ferrari\",\"ferrero\",\"fi\",\"fidelity\",\"fido\",\"film\",\"final\",\"finance\",\"financial\",\"fire\",\"firestone\",\"firmdale\",\"fish\",\"fishing\",\"fit\",\"fitness\",\"fj\",\"fk\",\"flickr\",\"flights\",\"flir\",\"florist\",\"flowers\",\"fly\",\"fm\",\"fo\",\"foo\",\"food\",\"football\",\"ford\",\"forex\",\"forsale\",\"forum\",\"foundation\",\"fox\",\"fr\",\"free\",\"fresenius\",\"frl\",\"frogans\",\"frontier\",\"ftr\",\"fujitsu\",\"fun\",\"fund\",\"furniture\",\"futbol\",\"fyi\",\"ga\",\"gal\",\"gallery\",\"gallo\",\"gallup\",\"game\",\"games\",\"gap\",\"garden\",\"gay\",\"gb\",\"gbiz\",\"gd\",\"gdn\",\"ge\",\"gea\",\"gent\",\"genting\",\"george\",\"gf\",\"gg\",\"ggee\",\"gh\",\"gi\",\"gift\",\"gifts\",\"gives\",\"giving\",\"gl\",\"glass\",\"gle\",\"global\",\"globo\",\"gm\",\"gmail\",\"gmbh\",\"gmo\",\"gmx\",\"gn\",\"godaddy\",\"gold\",\"goldpoint\",\"golf\",\"goodyear\",\"goog\",\"google\",\"gop\",\"got\",\"gov\",\"gp\",\"gq\",\"gr\",\"grainger\",\"graphics\",\"gratis\",\"green\",\"gripe\",\"grocery\",\"group\",\"gs\",\"gt\",\"gu\",\"gucci\",\"guge\",\"guide\",\"guitars\",\"guru\",\"gw\",\"gy\",\"hair\",\"hamburg\",\"hangout\",\"haus\",\"hbo\",\"hdfc\",\"hdfcbank\",\"health\",\"healthcare\",\"help\",\"here\",\"hermes\",\"hiphop\",\"hisamitsu\",\"hitachi\",\"hiv\",\"hk\",\"hkt\",\"hm\",\"hn\",\"hockey\",\"holdings\",\"holiday\",\"homedepot\",\"homegoods\",\"homes\",\"homesense\",\"honda\",\"horse\",\"hospital\",\"host\",\"hosting\",\"hot\",\"hotels\",\"hotmail\",\"house\",\"how\",\"hr\",\"hsbc\",\"ht\",\"hu\",\"hughes\",\"hyatt\",\"hyundai\",\"ibm\",\"icbc\",\"ice\",\"icu\",\"id\",\"ie\",\"ieee\",\"ifm\",\"ikano\",\"il\",\"im\",\"imamat\",\"imdb\",\"immo\",\"immobilien\",\"in\",\"inc\",\"industries\",\"infiniti\",\"info\",\"ing\",\"ink\",\"institute\",\"insurance\",\"insure\",\"int\",\"international\",\"intuit\",\"investments\",\"io\",\"ipiranga\",\"iq\",\"ir\",\"irish\",\"is\",\"ismaili\",\"ist\",\"istanbul\",\"it\",\"itau\",\"itv\",\"jaguar\",\"java\",\"jcb\",\"je\",\"jeep\",\"jetzt\",\"jewelry\",\"jio\",\"jll\",\"jm\",\"jmp\",\"jnj\",\"jo\",\"jobs\",\"joburg\",\"jot\",\"joy\",\"jp\",\"jpmorgan\",\"jprs\",\"juegos\",\"kaufen\",\"kddi\",\"ke\",\"kerryhotels\",\"kerryproperties\",\"kfh\",\"kg\",\"kh\",\"ki\",\"kia\",\"kids\",\"kim\",\"kindle\",\"kitchen\",\"kiwi\",\"km\",\"kn\",\"koeln\",\"komatsu\",\"kosher\",\"kp\",\"kpmg\",\"kpn\",\"kr\",\"krd\",\"kred\",\"kuokgroup\",\"kw\",\"ky\",\"kyoto\",\"kz\",\"la\",\"lacaixa\",\"lamborghini\",\"lamer\",\"land\",\"landrover\",\"lanxess\",\"lasalle\",\"lat\",\"latino\",\"latrobe\",\"law\",\"lawyer\",\"lb\",\"lc\",\"lds\",\"lease\",\"leclerc\",\"lefrak\",\"legal\",\"lego\",\"lexus\",\"lgbt\",\"li\",\"lidl\",\"life\",\"lifeinsurance\",\"lifestyle\",\"lighting\",\"like\",\"lilly\",\"limited\",\"limo\",\"lincoln\",\"link\",\"live\",\"living\",\"lk\",\"llc\",\"llp\",\"loan\",\"loans\",\"locker\",\"locus\",\"lol\",\"london\",\"lotte\",\"lotto\",\"love\",\"lpl\",\"lplfinancial\",\"lr\",\"ls\",\"lt\",\"ltd\",\"ltda\",\"lu\",\"lundbeck\",\"luxe\",\"luxury\",\"lv\",\"ly\",\"ma\",\"madrid\",\"maif\",\"maison\",\"makeup\",\"man\",\"management\",\"mango\",\"map\",\"market\",\"marketing\",\"markets\",\"marriott\",\"marshalls\",\"mattel\",\"mba\",\"mc\",\"mckinsey\",\"md\",\"me\",\"med\",\"media\",\"meet\",\"melbourne\",\"meme\",\"memorial\",\"men\",\"menu\",\"merck\",\"merckmsd\",\"mg\",\"mh\",\"miami\",\"microsoft\",\"mil\",\"mini\",\"mint\",\"mit\",\"mitsubishi\",\"mk\",\"ml\",\"mlb\",\"mls\",\"mm\",\"mma\",\"mn\",\"mo\",\"mobi\",\"mobile\",\"moda\",\"moe\",\"moi\",\"mom\",\"monash\",\"money\",\"monster\",\"mormon\",\"mortgage\",\"moscow\",\"moto\",\"motorcycles\",\"mov\",\"movie\",\"mp\",\"mq\",\"mr\",\"ms\",\"msd\",\"mt\",\"mtn\",\"mtr\",\"mu\",\"museum\",\"music\",\"mv\",\"mw\",\"mx\",\"my\",\"mz\",\"na\",\"nab\",\"nagoya\",\"name\",\"navy\",\"nba\",\"nc\",\"ne\",\"nec\",\"net\",\"netbank\",\"netflix\",\"network\",\"neustar\",\"new\",\"news\",\"next\",\"nextdirect\",\"nexus\",\"nf\",\"nfl\",\"ng\",\"ngo\",\"nhk\",\"ni\",\"nico\",\"nike\",\"nikon\",\"ninja\",\"nissan\",\"nissay\",\"nl\",\"no\",\"nokia\",\"norton\",\"now\",\"nowruz\",\"nowtv\",\"np\",\"nr\",\"nra\",\"nrw\",\"ntt\",\"nu\",\"nyc\",\"nz\",\"obi\",\"observer\",\"office\",\"okinawa\",\"olayan\",\"olayangroup\",\"ollo\",\"om\",\"omega\",\"one\",\"ong\",\"onl\",\"online\",\"ooo\",\"open\",\"oracle\",\"orange\",\"org\",\"organic\",\"origins\",\"osaka\",\"otsuka\",\"ott\",\"ovh\",\"pa\",\"page\",\"panasonic\",\"paris\",\"pars\",\"partners\",\"parts\",\"party\",\"pay\",\"pccw\",\"pe\",\"pet\",\"pf\",\"pfizer\",\"pg\",\"ph\",\"pharmacy\",\"phd\",\"philips\",\"phone\",\"photo\",\"photography\",\"photos\",\"physio\",\"pics\",\"pictet\",\"pictures\",\"pid\",\"pin\",\"ping\",\"pink\",\"pioneer\",\"pizza\",\"pk\",\"pl\",\"place\",\"play\",\"playstation\",\"plumbing\",\"plus\",\"pm\",\"pn\",\"pnc\",\"pohl\",\"poker\",\"politie\",\"porn\",\"post\",\"pr\",\"praxi\",\"press\",\"prime\",\"pro\",\"prod\",\"productions\",\"prof\",\"progressive\",\"promo\",\"properties\",\"property\",\"protection\",\"pru\",\"prudential\",\"ps\",\"pt\",\"pub\",\"pw\",\"pwc\",\"py\",\"qa\",\"qpon\",\"quebec\",\"quest\",\"racing\",\"radio\",\"re\",\"read\",\"realestate\",\"realtor\",\"realty\",\"recipes\",\"red\",\"redumbrella\",\"rehab\",\"reise\",\"reisen\",\"reit\",\"reliance\",\"ren\",\"rent\",\"rentals\",\"repair\",\"report\",\"republican\",\"rest\",\"restaurant\",\"review\",\"reviews\",\"rexroth\",\"rich\",\"richardli\",\"ricoh\",\"ril\",\"rio\",\"rip\",\"ro\",\"rocks\",\"rodeo\",\"rogers\",\"room\",\"rs\",\"rsvp\",\"ru\",\"rugby\",\"ruhr\",\"run\",\"rw\",\"rwe\",\"ryukyu\",\"sa\",\"saarland\",\"safe\",\"safety\",\"sakura\",\"sale\",\"salon\",\"samsclub\",\"samsung\",\"sandvik\",\"sandvikcoromant\",\"sanofi\",\"sap\",\"sarl\",\"sas\",\"save\",\"saxo\",\"sb\",\"sbi\",\"sbs\",\"sc\",\"scb\",\"schaeffler\",\"schmidt\",\"scholarships\",\"school\",\"schule\",\"schwarz\",\"science\",\"scot\",\"sd\",\"se\",\"search\",\"seat\",\"secure\",\"security\",\"seek\",\"select\",\"sener\",\"services\",\"seven\",\"sew\",\"sex\",\"sexy\",\"sfr\",\"sg\",\"sh\",\"shangrila\",\"sharp\",\"shell\",\"shia\",\"shiksha\",\"shoes\",\"shop\",\"shopping\",\"shouji\",\"show\",\"si\",\"silk\",\"sina\",\"singles\",\"site\",\"sj\",\"sk\",\"ski\",\"skin\",\"sky\",\"skype\",\"sl\",\"sling\",\"sm\",\"smart\",\"smile\",\"sn\",\"sncf\",\"so\",\"soccer\",\"social\",\"softbank\",\"software\",\"sohu\",\"solar\",\"solutions\",\"song\",\"sony\",\"soy\",\"spa\",\"space\",\"sport\",\"spot\",\"sr\",\"srl\",\"ss\",\"st\",\"stada\",\"staples\",\"star\",\"statebank\",\"statefarm\",\"stc\",\"stcgroup\",\"stockholm\",\"storage\",\"store\",\"stream\",\"studio\",\"study\",\"style\",\"su\",\"sucks\",\"supplies\",\"supply\",\"support\",\"surf\",\"surgery\",\"suzuki\",\"sv\",\"swatch\",\"swiss\",\"sx\",\"sy\",\"sydney\",\"systems\",\"sz\",\"tab\",\"taipei\",\"talk\",\"taobao\",\"target\",\"tatamotors\",\"tatar\",\"tattoo\",\"tax\",\"taxi\",\"tc\",\"tci\",\"td\",\"tdk\",\"team\",\"tech\",\"technology\",\"tel\",\"temasek\",\"tennis\",\"teva\",\"tf\",\"tg\",\"th\",\"thd\",\"theater\",\"theatre\",\"tiaa\",\"tickets\",\"tienda\",\"tips\",\"tires\",\"tirol\",\"tj\",\"tjmaxx\",\"tjx\",\"tk\",\"tkmaxx\",\"tl\",\"tm\",\"tmall\",\"tn\",\"to\",\"today\",\"tokyo\",\"tools\",\"top\",\"toray\",\"toshiba\",\"total\",\"tours\",\"town\",\"toyota\",\"toys\",\"tr\",\"trade\",\"trading\",\"training\",\"travel\",\"travelers\",\"travelersinsurance\",\"trust\",\"trv\",\"tt\",\"tube\",\"tui\",\"tunes\",\"tushu\",\"tv\",\"tvs\",\"tw\",\"tz\",\"ua\",\"ubank\",\"ubs\",\"ug\",\"uk\",\"unicom\",\"university\",\"uno\",\"uol\",\"ups\",\"us\",\"uy\",\"uz\",\"va\",\"vacations\",\"vana\",\"vanguard\",\"vc\",\"ve\",\"vegas\",\"ventures\",\"verisign\",\"versicherung\",\"vet\",\"vg\",\"vi\",\"viajes\",\"video\",\"vig\",\"viking\",\"villas\",\"vin\",\"vip\",\"virgin\",\"visa\",\"vision\",\"viva\",\"vivo\",\"vlaanderen\",\"vn\",\"vodka\",\"volvo\",\"vote\",\"voting\",\"voto\",\"voyage\",\"vu\",\"wales\",\"walmart\",\"walter\",\"wang\",\"wanggou\",\"watch\",\"watches\",\"weather\",\"weatherchannel\",\"web\",\"webcam\",\"weber\",\"website\",\"wed\",\"wedding\",\"weibo\",\"weir\",\"wf\",\"whoswho\",\"wien\",\"wiki\",\"williamhill\",\"win\",\"windows\",\"wine\",\"winners\",\"wme\",\"woodside\",\"work\",\"works\",\"world\",\"wow\",\"ws\",\"wtc\",\"wtf\",\"xbox\",\"xerox\",\"xihuan\",\"xin\",\"xn--11b4c3d\",\"xn--1ck2e1b\",\"xn--1qqw23a\",\"xn--2scrj9c\",\"xn--30rr7y\",\"xn--3bst00m\",\"xn--3ds443g\",\"xn--3e0b707e\",\"xn--3hcrj9c\",\"xn--3pxu8k\",\"xn--42c2d9a\",\"xn--45br5cyl\",\"xn--45brj9c\",\"xn--45q11c\",\"xn--4dbrk0ce\",\"xn--4gbrim\",\"xn--54b7fta0cc\",\"xn--55qw42g\",\"xn--55qx5d\",\"xn--5su34j936bgsg\",\"xn--5tzm5g\",\"xn--6frz82g\",\"xn--6qq986b3xl\",\"xn--80adxhks\",\"xn--80ao21a\",\"xn--80aqecdr1a\",\"xn--80asehdb\",\"xn--80aswg\",\"xn--8y0a063a\",\"xn--90a3ac\",\"xn--90ae\",\"xn--90ais\",\"xn--9dbq2a\",\"xn--9et52u\",\"xn--9krt00a\",\"xn--b4w605ferd\",\"xn--bck1b9a5dre4c\",\"xn--c1avg\",\"xn--c2br7g\",\"xn--cck2b3b\",\"xn--cckwcxetd\",\"xn--cg4bki\",\"xn--clchc0ea0b2g2a9gcd\",\"xn--czr694b\",\"xn--czrs0t\",\"xn--czru2d\",\"xn--d1acj3b\",\"xn--d1alf\",\"xn--e1a4c\",\"xn--eckvdtc9d\",\"xn--efvy88h\",\"xn--fct429k\",\"xn--fhbei\",\"xn--fiq228c5hs\",\"xn--fiq64b\",\"xn--fiqs8s\",\"xn--fiqz9s\",\"xn--fjq720a\",\"xn--flw351e\",\"xn--fpcrj9c3d\",\"xn--fzc2c9e2c\",\"xn--fzys8d69uvgm\",\"xn--g2xx48c\",\"xn--gckr3f0f\",\"xn--gecrj9c\",\"xn--gk3at1e\",\"xn--h2breg3eve\",\"xn--h2brj9c\",\"xn--h2brj9c8c\",\"xn--hxt814e\",\"xn--i1b6b1a6a2e\",\"xn--imr513n\",\"xn--io0a7i\",\"xn--j1aef\",\"xn--j1amh\",\"xn--j6w193g\",\"xn--jlq480n2rg\",\"xn--jvr189m\",\"xn--kcrx77d1x4a\",\"xn--kprw13d\",\"xn--kpry57d\",\"xn--kput3i\",\"xn--l1acc\",\"xn--lgbbat1ad8j\",\"xn--mgb9awbf\",\"xn--mgba3a3ejt\",\"xn--mgba3a4f16a\",\"xn--mgba7c0bbn0a\",\"xn--mgbaam7a8h\",\"xn--mgbab2bd\",\"xn--mgbah1a3hjkrd\",\"xn--mgbai9azgqp6j\",\"xn--mgbayh7gpa\",\"xn--mgbbh1a\",\"xn--mgbbh1a71e\",\"xn--mgbc0a9azcg\",\"xn--mgbca7dzdo\",\"xn--mgbcpq6gpa1a\",\"xn--mgberp4a5d4ar\",\"xn--mgbgu82a\",\"xn--mgbi4ecexp\",\"xn--mgbpl2fh\",\"xn--mgbt3dhd\",\"xn--mgbtx2b\",\"xn--mgbx4cd0ab\",\"xn--mix891f\",\"xn--mk1bu44c\",\"xn--mxtq1m\",\"xn--ngbc5azd\",\"xn--ngbe9e0a\",\"xn--ngbrx\",\"xn--node\",\"xn--nqv7f\",\"xn--nqv7fs00ema\",\"xn--nyqy26a\",\"xn--o3cw4h\",\"xn--ogbpf8fl\",\"xn--otu796d\",\"xn--p1acf\",\"xn--p1ai\",\"xn--pgbs0dh\",\"xn--pssy2u\",\"xn--q7ce6a\",\"xn--q9jyb4c\",\"xn--qcka1pmc\",\"xn--qxa6a\",\"xn--qxam\",\"xn--rhqv96g\",\"xn--rovu88b\",\"xn--rvc1e0am3e\",\"xn--s9brj9c\",\"xn--ses554g\",\"xn--t60b56a\",\"xn--tckwe\",\"xn--tiq49xqyj\",\"xn--unup4y\",\"xn--vermgensberater-ctb\",\"xn--vermgensberatung-pwb\",\"xn--vhquv\",\"xn--vuq861b\",\"xn--w4r85el8fhu5dnra\",\"xn--w4rs40l\",\"xn--wgbh1c\",\"xn--wgbl6a\",\"xn--xhq521b\",\"xn--xkc2al3hye2a\",\"xn--xkc2dl3a5ee0h\",\"xn--y9a3aq\",\"xn--yfro4i67o\",\"xn--ygbi2ammx\",\"xn--zfr164b\",\"xxx\",\"xyz\",\"yachts\",\"yahoo\",\"yamaxun\",\"yandex\",\"ye\",\"yodobashi\",\"yoga\",\"yokohama\",\"you\",\"youtube\",\"yt\",\"yun\",\"za\",\"zappos\",\"zara\",\"zero\",\"zip\",\"zm\",\"zone\",\"zuerich\",\"zw\"]"));
var normalise = (host) => host.trim().toLowerCase().replace(/\.$/, "");
/** Last label of a host, lower-case, without a trailing dot. */
function tldOf(host) {
	const h = normalise(host);
	return h.slice(h.lastIndexOf(".") + 1);
}
// ../../browser/core/urlRecord.ts
var MAX_LENGTH = 2048;
var BAD_CHARS = /[\u0000- \u007f-\u009f\\]/;
/**
* Parse the value of an ONS `url` record. Only absolute https: addresses without credentials count;
* `allowLocalHttp` (tests only) also accepts plain http to the IPv4 loopback address.
*/
function validateUrlRecord(value, opts = {}) {
	if (value.length > MAX_LENGTH || BAD_CHARS.test(value)) return null;
	const https = /^https:\/\//i.test(value);
	const localHttp = opts.allowLocalHttp === true && /^http:\/\/127\.0\.0\.1(?=[:/?#]|$)/i.test(value);
	if (!https && !localHttp) return null;
	let u;
	try {
		u = new URL(value);
	} catch {
		return null;
	}
	if (u.username !== "" || u.password !== "") return null;
	if (localHttp && !/^127\.0\.0\.1$/.test(u.hostname)) return null;
	if (opts.allowLocalHttp !== true && isLocalTarget(u.hostname)) return null;
	return u;
}
var LOCAL_SUFFIXES = [
	"local",
	"localhost",
	"internal",
	"test",
	"invalid",
	"onion",
	"lan"
];
/**
* localhost, IP literals (URL parsing has already normalised 2130706433 and 0x7f.1), single-label
* hosts (looked up on the local network), home.arpa and reserved local suffixes. ".example" stays
* allowed. A public name that resolves to a private address (DNS rebinding) is out of scope.
*/
function isLocalTarget(hostname) {
	const h = hostname.toLowerCase().replace(/\.+$/, "");
	if (h === "localhost" || h.startsWith("[") || h.includes(":")) return true;
	if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) return true;
	if (!h.includes(".")) return true;
	if (h === "home.arpa" || h.endsWith(".home.arpa")) return true;
	return LOCAL_SUFFIXES.includes(tldOf(h));
}
/** Record address + what the user typed after the name. The record's own path is kept as the base. */
function destinationFor(record, rest) {
	if (rest === "") return record.href;
	const base = record.origin + (rest.startsWith("/") ? record.pathname.replace(/\/$/, "") : record.pathname);
	return new URL(base + rest).href;
}
// ../../browser/core/pageUrl.ts
/** The ons.works page for a normalised name; `base` may end in slashes. */
function namePageUrl(base, name) {
	return `${base.replace(/\/+$/, "")}/name/${encodeURIComponent(name)}`;
}
// ../../browser/core/resolver.ts
var MAX_CACHED = 500;
/** The one rule for the lit chip ("Web3 Version"): the name has a site, or is registered. */
function offersOnsVersion(r) {
	return r.state === "site" || r.state === "page" && r.registered;
}
/** Turns an ONS name into a destination. Never throws; only successful answers are cached. */
var OnsResolver = class {
	reader;
	opts;
	ttlMs;
	timeoutMs;
	now;
	cache = /* @__PURE__ */ new Map();
	inflight = /* @__PURE__ */ new Map();
	constructor(reader, opts) {
		this.reader = reader;
		this.opts = opts;
		this.ttlMs = opts.ttlMs ?? 6e4;
		this.timeoutMs = opts.timeoutMs ?? 5e3;
		this.now = opts.now ?? Date.now;
	}
	/** Forgets every cached answer and every read in progress (the source of answers changed). */
	clear() {
		this.cache.clear();
		this.inflight.clear();
	}
	async resolve(name, rest) {
		if (!name.includes(".")) return {
			state: "page",
			name,
			registered: false,
			url: namePageUrl(this.opts.onsBase, name)
		};
		try {
			const found = await this.find(name);
			if (found.kind === "site") return {
				state: "site",
				name,
				recordName: found.recordName,
				destination: destinationFor(found.record, rest)
			};
			return {
				state: "page",
				name,
				registered: found.registered,
				url: namePageUrl(this.opts.onsBase, name)
			};
		} catch {
			return {
				state: "unreachable",
				name
			};
		}
	}
	/** For the lit tab: true only when the name is registered. */
	async hasOnsVersion(name) {
		return offersOnsVersion(await this.resolve(name, ""));
	}
	find(name) {
		const hit = this.cache.get(name);
		if (hit) {
			if (this.now() < hit.expires) return Promise.resolve(hit.found);
			this.cache.delete(name);
		}
		let work = this.inflight.get(name);
		if (!work) {
			const started = this.read(name).then((found) => {
				if (this.inflight.get(name) === started) {
					this.inflight.delete(name);
					this.remember(name, found);
				}
				return found;
			}, (err) => {
				if (this.inflight.get(name) === started) this.inflight.delete(name);
				throw err;
			});
			this.inflight.set(name, started);
			work = started;
		}
		return this.withTimeout(name, work);
	}
	remember(name, found) {
		this.cache.delete(name);
		this.cache.set(name, {
			found,
			expires: this.now() + this.ttlMs
		});
		while (this.cache.size > MAX_CACHED) {
			const oldest = this.cache.keys().next().value;
			if (oldest === void 0) break;
			this.cache.delete(oldest);
		}
	}
	/** The limit is per call; a stuck read is forgotten so the next call starts a fresh one. */
	withTimeout(name, work) {
		const stuck = this.inflight.get(name);
		return new Promise((resolve, reject) => {
			const timer = setTimeout(() => {
				if (this.inflight.get(name) === stuck) this.inflight.delete(name);
				reject(/* @__PURE__ */ new Error("timeout"));
			}, this.timeoutMs);
			work.then((v) => {
				clearTimeout(timer);
				resolve(v);
			}, (e) => {
				clearTimeout(timer);
				reject(e);
			});
		});
	}
	async read(name) {
		if (!(await this.reader.lookup(name)).registered) return {
			kind: "page",
			registered: false
		};
		let current = name;
		for (;;) {
			const value = await this.reader.urlRecord(current);
			if (value !== "") {
				const record = validateUrlRecord(value, { allowLocalHttp: this.opts.allowLocalHttp });
				return record ? {
					kind: "site",
					recordName: current,
					record
				} : {
					kind: "page",
					registered: true
				};
			}
			const parent = current.slice(current.indexOf(".") + 1);
			if (!parent.includes(".")) return {
				kind: "page",
				registered: true
			};
			if (!(await this.reader.lookup(parent)).registered) return {
				kind: "page",
				registered: true
			};
			current = parent;
		}
	}
};
// src/rpc.ts
/**
* JSON-RPC transport for viem: ONE request at a time, a small pause between requests, a timeout
* per request, a bounded answer, and no error text that contains the endpoint (it often carries
* an API key). `https` only, except for the loopback address (a local node, the tests).
*/
var DEFAULT_RPC_URL = "https://ons.works/rpc";
var MAX_RESPONSE_BYTES = 4194304;
/** What errors say instead of the endpoint. */
var REDACTED = "the RPC endpoint";
function checkRpcUrl(url) {
	let u;
	try {
		u = new URL(url);
	} catch {
		throw new OnsError("INVALID_RPC_URL", "The RPC endpoint is not a valid address.");
	}
	const loopback = u.hostname === "127.0.0.1" || u.hostname === "localhost" || u.hostname === "[::1]";
	if (u.protocol !== "https:" && !(u.protocol === "http:" && loopback)) throw new OnsError("INVALID_RPC_URL", "The RPC endpoint must be https (http only for 127.0.0.1, localhost or [::1]).");
	if (u.username !== "" || u.password !== "") throw new OnsError("INVALID_RPC_URL", "The RPC endpoint must not carry a user name or password.");
	return u;
}
async function readBounded(res, max) {
	if (Number(res.headers.get("content-length") ?? "0") > max) throw new Error("answer too large");
	if (!res.body) return await res.text();
	const reader = res.body.getReader();
	const chunks = [];
	let total = 0;
	for (;;) {
		const { done, value } = await reader.read();
		if (done) break;
		total += value.byteLength;
		if (total > max) {
			await reader.cancel().catch(() => {});
			throw new Error("answer too large");
		}
		chunks.push(value);
	}
	return new TextDecoder().decode(Buffer.concat(chunks));
}
function createRpcTransport(o) {
	const url = checkRpcUrl(o.url).toString();
	const delayMs = o.delayMs ?? 150;
	const timeoutMs = o.timeoutMs ?? 2e4;
	const doFetch = o.fetch ?? globalThis.fetch;
	const sleep = o.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
	let tail = Promise.resolve();
	let lastEnd = 0;
	let id = 0;
	let sent = 0;
	async function one(method, params) {
		const wait = lastEnd + delayMs - Date.now();
		if (lastEnd !== 0 && wait > 0) await sleep(wait);
		const body = {
			jsonrpc: "2.0",
			id: ++id,
			method,
			params
		};
		sent++;
		try {
			let res;
			try {
				res = await doFetch(url, {
					method: "POST",
					headers: {
						"content-type": "application/json",
						accept: "application/json"
					},
					body: JSON.stringify(body),
					signal: AbortSignal.timeout(timeoutMs),
					redirect: "error"
				});
			} catch (e) {
				if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) throw new TimeoutError({
					body,
					url: REDACTED
				});
				throw new HttpRequestError({
					body,
					url: REDACTED,
					details: "the request could not be made"
				});
			}
			let text;
			try {
				text = await readBounded(res, MAX_RESPONSE_BYTES);
			} catch (e) {
				if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) throw new TimeoutError({
					body,
					url: REDACTED
				});
				throw new HttpRequestError({
					body,
					url: REDACTED,
					status: res.status,
					details: "the answer could not be read"
				});
			}
			let json = null;
			try {
				json = JSON.parse(text);
			} catch {}
			if (!res.ok && !(json && json.error)) throw new HttpRequestError({
				body,
				url: REDACTED,
				status: res.status,
				details: `HTTP ${res.status}`
			});
			if (json === null || typeof json !== "object") throw new HttpRequestError({
				body,
				url: REDACTED,
				status: res.status,
				details: "the answer is not JSON"
			});
			if (json.error) throw new RpcRequestError({
				body,
				url: REDACTED,
				error: json.error
			});
			return json.result;
		} finally {
			lastEnd = Date.now();
		}
	}
	const request = ({ method, params }) => {
		const run = tail.then(() => one(method, params ?? []), () => one(method, params ?? []));
		tail = run.catch(() => {});
		return run;
	};
	return {
		transport: custom({ request }, {
			retryCount: 1,
			retryDelay: 500
		}),
		count: () => sent
	};
}
// src/client.ts
/**
* The read-only ONS client. Every answer is plain JSON data (no bigint, no class). Names are
* ENSIP-15 normalised first, exactly as the web app does (see "Names" in the README): the
* contracts hash whatever bytes they are given, so `Alice.one` and `alice.one` would be two
* different names there; the apps, and this package, only ever look up the normalised form.
*/
var addr = (a) => a && a !== "0x0000000000000000000000000000000000000000" ? getAddress(a) : null;
var iso = (s) => (/* @__PURE__ */ new Date(Number(s) * 1e3)).toISOString();
var MAX_KEYS = 20;
/** `{ input }` when the typed text is not already the normalised name, else nothing. */
var asked = (input, name) => input === name ? {} : { input };
/** Maps anything a read can throw to an OnsError. Never keeps text that could carry the endpoint. */
function toOnsError(e) {
	if (e instanceof OnsError) return e;
	if (e instanceof OneError) {
		if (e.code === "InvalidInput") return new OnsError("INVALID_NAME", e.message);
		if (e.code === "RpcUnavailable") return new OnsError("RPC_UNAVAILABLE", e.message);
		return new OnsError("READ_FAILED", e.message);
	}
	const name = e instanceof Error ? e.name : "";
	if (/Http|Timeout|Rpc|Transport|UnknownRpc|LimitExceeded|InternalRpc/.test(name)) return new OnsError("RPC_UNAVAILABLE", "The RPC endpoint did not answer (timeout, rate limit or error).");
	return new OnsError("READ_FAILED", "The chain read failed.");
}
var OnsClient = class {
	chain;
	client;
	rpc;
	checked = null;
	constructor(opts = {}) {
		this.chain = opts.chain ?? MAINNET;
		const url = opts.rpcUrl ?? "https://ons.works/rpc";
		if (opts.rpcUrl === void 0 && opts.delayMs !== void 0 && opts.delayMs < 150) throw new OnsError("USAGE", `The public relay is shared: the pause between requests must be at least 150 ms (use your own endpoint with --rpc or ONS_RPC_URL to go faster).`);
		const ro = {
			url,
			delayMs: opts.delayMs,
			timeoutMs: opts.timeoutMs,
			fetch: opts.fetch,
			sleep: opts.sleep
		};
		this.rpc = createRpcTransport(ro);
		this.client = createPublicClient({
			chain: viemChain(this.chain, url),
			transport: this.rpc.transport,
			ccipRead: false
		});
	}
	/** Requests sent to the endpoint so far. */
	get requests() {
		return this.rpc.count();
	}
	/** Refuses an endpoint that is not the chain asked for (once per client). */
	ready() {
		this.checked ??= (async () => {
			let id;
			try {
				id = await this.client.getChainId();
			} catch (e) {
				throw toOnsError(e);
			}
			if (id !== this.chain.chainId) throw new OnsError("WRONG_CHAIN", `The RPC endpoint is chain ${id}, not ${this.chain.chainId}.`);
		})();
		const p = this.checked;
		p.catch(() => {
			if (this.checked === p) this.checked = null;
		});
		return p;
	}
	async run(fn) {
		try {
			await this.ready();
			return await fn();
		} catch (e) {
			throw toOnsError(e);
		}
	}
	/** Pure, no request. */
	normalize(input) {
		const r = normalizeName(input);
		if (!r.ok) throw new OnsError("INVALID_NAME", r.reason);
		return {
			input,
			name: r.name,
			labels: r.labels
		};
	}
	resolve(input) {
		return this.run(async () => {
			const r = await lookupName(this.client, this.chain, input);
			return {
				...asked(input, r.name),
				name: r.name,
				address: addr(r.resolvedAddress),
				resolver: addr(r.resolver),
				expired: r.expired,
				inGrace: r.inGrace,
				warnings: r.warnings,
				block: Number(r.blockNumber),
				timestamp: Number(r.timestamp)
			};
		});
	}
	async records(input, keys = DEFAULT_RECORD_KEYS) {
		const list = [...new Set(keys)];
		if (list.length === 0 || list.length > MAX_KEYS) throw new OnsError("USAGE", `Ask for 1 to ${MAX_KEYS} record keys.`);
		for (const k of list) if (k.length === 0 || k.length > 64 || !/^[\x21-\x7e]+$/.test(k)) throw new OnsError("USAGE", "A record key is 1 to 64 printable ASCII characters without spaces.");
		return this.run(async () => {
			const withUrl = list.includes("url") ? list : [...list, "url"];
			const r = await getTextRecords(this.client, this.chain, input, withUrl);
			const records = {};
			for (const k of list) records[k] = r.records[k] ?? "";
			const value = r.records.url ?? "";
			const parsed = value === "" ? null : validateUrlRecord(value);
			return {
				...asked(input, r.name),
				name: r.name,
				resolver: addr(r.resolver),
				records,
				url: {
					value,
					valid: parsed !== null,
					href: parsed?.href ?? null
				}
			};
		});
	}
	async reverse(address) {
		if (!isAddress(address, { strict: false })) throw new OnsError("INVALID_ADDRESS", "Not a valid Ethereum address.");
		return this.run(async () => {
			const r = await lookupAddress(this.client, this.chain, address);
			return {
				address: r.address,
				name: r.name,
				storedName: r.storedName,
				forwardConfirmed: r.forwardConfirmed,
				expired: r.expired,
				inGrace: r.inGrace,
				warnings: r.warnings,
				block: Number(r.blockNumber),
				timestamp: Number(r.timestamp)
			};
		});
	}
	owner(input) {
		return this.run(async () => {
			const r = await lookupName(this.client, this.chain, input);
			const reg = r.registration;
			const live = r.level >= 2 && reg !== null && reg.exists && (r.level === 2 || r.registryOwner !== "0x0000000000000000000000000000000000000000");
			return {
				...asked(input, r.name),
				name: r.name,
				level: r.level,
				registryOwner: addr(r.registryOwner),
				tokenOwner: addr(reg?.tokenOwner),
				tldHolder: addr(r.tld.holder),
				registered: live,
				expired: r.expired,
				inGrace: r.inGrace,
				block: Number(r.blockNumber),
				timestamp: Number(r.timestamp)
			};
		});
	}
	expiry(input) {
		return this.run(async () => {
			const r = await lookupName(this.client, this.chain, input);
			const reg = r.registration;
			const snap = {
				...asked(input, r.name),
				block: Number(r.blockNumber),
				timestamp: Number(r.timestamp)
			};
			if (!reg || reg.expires === 0n) return {
				name: r.name,
				applies: false,
				registration: reg?.name ?? null,
				expires: null,
				expiresAt: null,
				expired: false,
				inGrace: false,
				graceEndsAt: null,
				...snap
			};
			return {
				name: r.name,
				applies: true,
				registration: reg.name,
				expires: Number(reg.expires),
				expiresAt: iso(reg.expires),
				expired: reg.expired,
				inGrace: reg.inGracePeriod,
				graceEndsAt: Number(reg.graceEndsAt),
				...snap
			};
		});
	}
	available(input) {
		return this.run(async () => {
			const r = await lookupName(this.client, this.chain, input);
			const snap = {
				...asked(input, r.name),
				block: Number(r.blockNumber),
				timestamp: Number(r.timestamp)
			};
			if (r.level !== 2) return {
				name: r.name,
				available: null,
				reason: "Only second-level names (label.tld) are answered here.",
				...snap
			};
			if (!r.tld.exists) return {
				name: r.name,
				available: false,
				reason: `The TLD .${r.tld.label} does not exist.`,
				...snap
			};
			const reg = r.registration;
			if (!reg) return {
				name: r.name,
				available: false,
				reason: "The TLD has no registrar or controller.",
				...snap
			};
			return {
				name: r.name,
				available: reg.available,
				reason: reg.available ? null : reg.exists ? "Registered." : "Not open for registration (reserved or not available).",
				...snap
			};
		});
	}
	async mailbox(input) {
		const mail = this.chain.mail;
		if (!mail) throw new OnsError("NOT_DEPLOYED", "ONS Mail is not deployed on this chain.");
		const isAddr = isAddress(input.trim(), { strict: false });
		if (!isAddr) this.normalize(input);
		return this.run(async () => {
			let name = null;
			let address = null;
			const warnings = [];
			if (isAddr) address = getAddress(input.trim());
			else {
				const r = await lookupName(this.client, this.chain, input);
				name = r.name;
				warnings.push(...r.warnings);
				address = r.resolvedAddress;
			}
			const head = await this.client.getBlock({ blockTag: "latest" });
			const snap = {
				block: Number(head.number),
				timestamp: Number(head.timestamp)
			};
			if (!address) return {
				input,
				name,
				address: null,
				hasMailbox: false,
				keysVersion: null,
				keysBlock: null,
				warnings,
				...snap
			};
			const k = await this.client.readContract({
				address: mail.registry,
				abi: oneKeyRegistryAbi,
				functionName: "keysOf",
				args: [address],
				blockNumber: head.number
			});
			const has = !/^0x0*$/.test(k.identityKey);
			return {
				input,
				name,
				address,
				hasMailbox: has,
				keysVersion: has ? Number(k.version) : null,
				keysBlock: has ? Number(k.keysBlock) : null,
				warnings,
				...snap
			};
		});
	}
	/**
	* Where the name points as a site, by the One Browser rule (`browser/core/resolver.ts`, the
	* same code): its own `url` record, else a parent's down to the second level, only for live
	* names, https only. `rest` is what would follow the name (a path, "?q", "#x").
	*/
	async site(input, rest = "") {
		const { name } = this.normalize(input);
		return this.run(async () => {
			let failed = false;
			const res = await new OnsResolver({
				lookup: async (n) => {
					const r = await lookupName(this.client, this.chain, n).catch((e) => {
						failed = true;
						throw e;
					});
					const reg = r.registration;
					const live = reg !== null && reg.exists && !reg.expired;
					if (r.level < 2) return { registered: false };
					if (r.level === 2) return { registered: live };
					return { registered: live && r.registryOwner !== "0x0000000000000000000000000000000000000000" };
				},
				urlRecord: async (n) => (await getTextRecords(this.client, this.chain, n, ["url"]).catch((e) => {
					failed = true;
					throw e;
				})).records.url ?? "",
				mintedTlds: async () => {
					throw new Error("not used");
				}
			}, {
				onsBase: "https://ons.works",
				ttlMs: 0,
				timeoutMs: 12e4
			}).resolve(name, rest);
			if (res.state === "unreachable") throw new OnsError(failed ? "RPC_UNAVAILABLE" : "READ_FAILED", "The name could not be read.");
			if (res.state === "site") return {
				...asked(input, name),
				name,
				state: "site",
				recordName: res.recordName,
				url: res.destination,
				registered: true
			};
			return {
				...asked(input, name),
				name,
				state: "none",
				recordName: null,
				url: null,
				registered: res.registered
			};
		});
	}
};
/** The keys `records` asks for when none are given. */
var DEFAULT_RECORD_KEYS = [
	"url",
	"description",
	"avatar",
	"email"
];
export { createRpcTransport as a, namehash as c, localChainFromFile as d, OnsError as f, DEFAULT_RPC_URL as i, normalizeName as l, OnsClient as n, validateUrlRecord as o, toOnsError as r, exactName as s, DEFAULT_RECORD_KEYS as t, MAINNET as u };
