# @onsworks/ons

A **read-only** command line and library for One Name Service (ONS): resolve a name, read its
records, find an address's primary name, check an expiry, ask whether an address has an oMail
mailbox. It holds no key, signs nothing and sends no transaction. It is written for programs
(stable `--json` output, documented exit codes, one request at a time) and works as well for a
person at a terminal.

ONS is an ENS v1 fork on Ethereum mainnet where anyone can mint a top-level name; see
[ons.works](https://ons.works). The guide for agents is at <https://ons.works/agents>.

> **The default endpoint is a shared, rate-limited relay** (`https://ons.works/rpc`), so the
> pause between requests cannot go below 150 ms there. Heavy users pass `--rpc <url>` (or set
> `ONS_RPC_URL`) with their own endpoint.

> **Using it:** take the packed file `onsworks-ons-0.1.0.tgz` from <https://ons.works/agents> (its
> SHA-256 is shown there) or the built `dist/` folder. The sources in `src/` import shared code from
> the One Name Service repository (the web app's name and lookup code and the browser's `url` record
> rule), so this folder does not build on its own; `dist/` is self-contained.

> Status: **0.1.0 preview.** Tested against a local anvil chain with the repository's own
> deployment and against fake endpoints; **never run against mainnet or the public relay by its
> author** (one optional manual check is below). The package name is a placeholder; it is not on
> npm.

## Install

From the One Name Service repository (the build bundles the web app's own read code, so
`web/node_modules` must exist):

```sh
cd sdk/ons
npm run pack                      # builds dist/ and writes onsworks-ons-0.1.0.tgz
npm install -g ./onsworks-ons-0.1.0.tgz      # or: npm install ./onsworks-ons-0.1.0.tgz
ons --help
```

Node 20 or newer. Runtime dependencies: `viem` and `@adraffy/ens-normalize`, pinned to the same
versions as the web app (a test fails if they drift). Everything else is bundled.

## Names: normalised, like the web app

ENS and ONS contracts hash whatever bytes they are given. **They do not normalise.** `Alice.one`
and `alice.one` are two different names on chain, and so is a look-alike spelling; the apps solve
this by normalising every name with [ENSIP-15](https://docs.ens.domains/ensip/15) *before*
hashing, and only ever looking up the normalised form. This package does exactly the same, with
the web app's own code (`web/src/lib/names.ts`, imported, not copied), so `ons resolve Alice.ONE`
reads `alice.one`, and a name that does not normalise (empty label, mixed scripts, invisible
characters, over 255 bytes) is refused with exit code 2 before any request. Do the same if you
use the raw contracts: read the normalised name or you read another name.

### `exactName`: the explicit case-sensitive helper

`exactName(input)` (from `web/src/lib/names.ts`, re-exported) returns the name exactly as typed
when it differs from its normalised form by ASCII capitals only (at least two labels, a
lower-case ending), and refuses look-alikes and everything else. It exists because on-chain names
are case-sensitive (`Terry.one` and `terry.one` are two names), while every ONS app normalises;
One Browser desktop offers an opt-in setting for it (see `Architecture.md`, "Name normalisation:
in the apps, NOT in the contracts"). No command and no `OnsClient` method uses it: normalised is
the only default, and you call `exactName` yourself, knowingly.

## Command line

```
ons [options] <command> [arguments]

normalize <name>              the ENSIP-15 normalised name (no request)
resolve <name>                the address a name points to
records <name> [key...]       text records (default: url, description, avatar, email)
reverse <address>             the primary name of an address (confirmed both ways)
owner <name>                  registry owner and NFT holder
expiry <name>                 when the registration ends
available <name>              can this second-level name be registered now
mailbox <name|address>        has this address published oMail keys (no key is shown)
site <name> [rest]            where One Browser would open the name

--json            one JSON document on stdout
--rpc <url>       your own Ethereum JSON-RPC endpoint (also ONS_RPC_URL)
--delay-ms <n>    pause between requests (default 150; at least 150 on the default relay)
--timeout-ms <n>  per request (default 20000)
--chain-file <p>  a local test chain's config; never for mainnet
```

Text records: the web app reads no `contenthash`, so neither does this package.

### Exit codes

| code | meaning |
| --- | --- |
| 0 | answered |
| 1 | answered "no": no address, no primary name, no mailbox, not available, not registered, no site |
| 2 | bad command line or input (a name that does not normalise, a bad address, an invalid endpoint address) |
| 3 | the endpoint failed (timeout, HTTP error, rate limit) or is the wrong chain |
| 4 | anything else (a read the library does not trust, ONS Mail not deployed on the chain) |

`1` is not an error: the answer is printed (and, with `--json`, is `ok: true`).

### `--json`

Always one line on stdout, `{"ok":true,"command":<name>,"result":{...}}`, or on failure
`{"ok":false,"command":<name>,"error":{"code":<code>,"message":<text>}}` (also for exit codes 2 to
4). Error codes: `USAGE`, `INVALID_NAME`, `INVALID_ADDRESS`, `INVALID_RPC_URL`, `RPC_UNAVAILABLE`,
`WRONG_CHAIN`, `NOT_DEPLOYED`, `READ_FAILED`, `INTERNAL`. Without `--json` the answer is plain text
and errors go to stderr as `ons: <message>`. Fields only ever get added; none changes meaning.
`block` and `timestamp` (unix seconds) say which block an answer was read at. A name command adds
`input` (what you typed) whenever it differs from the normalised `name`.

```sh
$ ons --json resolve bob.one
{"ok":true,"command":"resolve","result":{"name":"bob.one","address":"0x90F7…b906","resolver":"0xa513…C853","expired":false,"inGrace":false,"warnings":[],"block":41,"timestamp":1766000000}}
```

| command | `result` fields |
| --- | --- |
| `normalize` | `input`, `name`, `labels` |
| `resolve` | `name`, `address` (null if none), `resolver`, `expired`, `inGrace`, `warnings`, `block`, `timestamp` |
| `records` | `name`, `resolver`, `records` (key to raw value, "" when unset), `url` (`value`, `valid`, `href`), the url judged by the One Browser rule |
| `reverse` | `address`, `name` (null unless confirmed both ways), `storedName`, `forwardConfirmed`, `expired`, `inGrace`, `warnings`, `block`, `timestamp` |
| `owner` | `name`, `level` (1 TLD, 2 name, 3+ subname), `registryOwner`, `tokenOwner`, `tldHolder`, `registered`, `expired`, `inGrace`, `block`, `timestamp` |
| `expiry` | `name`, `applies`, `registration`, `expires`, `expiresAt`, `expired`, `inGrace`, `graceEndsAt`, `block`, `timestamp` |
| `available` | `name`, `available` (true, false, or null for anything but a second-level name), `reason`, `block`, `timestamp` |
| `mailbox` | `input`, `name`, `address`, `hasMailbox`, `keysVersion`, `keysBlock`, `warnings`, `block`, `timestamp` |
| `site` | `name`, `state` (`site` or `none`), `recordName`, `url`, `registered` |

**An expired name still has its records on chain.** `resolve`, `reverse`, `owner` and `expiry` say
`expired` and `inGrace` and add a warning; do not rely on an address of an expired name.

**`records` and `site` and the `url` record.** A `url` record is used only if it is an absolute
`https:` address without credentials, not pointing at `localhost`, an IP address, a one-label host
or a local suffix. `records` reports that verdict; `site` also walks up from a subname to its
parents, only for live registered names. Both use One Browser's own code (`browser/core/`), and the
tests run the browser's shared vectors (`browser/core/vectors/urlRecord.json`) through it. The
library never offers a looser rule.

**`mailbox`** reads `OneKeyRegistry.keysOf` at the head block. It answers whether an address has
published keys; it returns **no key material** and does not decrypt or read mail. (The server
mailbox library is `sdk/omail`, `@onsworks/omail`.) One mailbox is held by one program: an address
that the web app or One Browser runs must not also be run by that library.

## Endpoint and limits

The default endpoint is the public relay, `https://ons.works/rpc`, the one the web app reads
through. It is shared by every visitor and answers read methods only, with per-address rate limits
(see <https://ons.works/agents>). This package therefore sends **one request at a time**, pauses
150 ms between them, and gives up after 20 s per request. It sends only `eth_chainId`,
`eth_blockNumber`, `eth_call`, `eth_getCode` and `eth_getBlockByNumber`; a test compares them with
the relay's allow-list. A lookup of one name takes a handful of requests (the chain's Multicall3
batches the reads).

For volume, or to be independent of ons.works, use your own endpoint: `--rpc <url>`, or the
environment variable `ONS_RPC_URL` (preferred: the URL often holds an API key, and a command line
shows up in the process list). `https` is required; `http` is accepted only for `127.0.0.1`,
`localhost` and `[::1]`. No error message or output of this package contains the endpoint. The
endpoint's chain id is checked once (`WRONG_CHAIN` otherwise).

## Library

```ts
import { OnsClient } from "@onsworks/ons";

const ons = new OnsClient({ rpcUrl: process.env.ONS_RPC_URL }); // default: the public relay
const r = await ons.resolve("Alice.ONE");   // { name: "alice.one", address, expired, ... }
const rec = await ons.records("alice.one", ["url", "description"]);
const who = await ons.reverse("0x...");
const mb = await ons.mailbox("alice.one");  // { hasMailbox, ... }
```

Every method resolves to the `result` object above and rejects with an `OnsError`
(`error.code` as listed). `normalize` is synchronous and makes no request. Options: `rpcUrl`,
`delayMs`, `timeoutMs`, `fetch`, `chain` (default Ethereum mainnet). `exactName`, `normalizeName`,
`namehash`, `validateUrlRecord` and `MAINNET` are re-exported from the shared code.

## How it stays in step with the web app

Nothing here is a copy. `src/lib.ts` is the one file that names shared code, by relative import
of the web app's `web/src/lib/` (names, read layer, errors, ABIs), `web/src/config/chains.ts`
(the mainnet addresses) and the browser's `browser/core/urlRecord.ts` and `resolver.ts`; the build
bundles them into `dist/`, as `sdk/omail` bundles the web app's mail code. `test/shared.test.ts`
fails if a second normaliser, hash or relative import appears, if the dependencies drift from the
web app's, or if the browser's shared `url` vectors do not pass.

## Tests

```sh
cd sdk/ons
npx vitest run                    # unit tests, fake endpoints, 127.0.0.1 only; run `npm run build` first for the dist tests
npm run test:chain                # starts a plain local anvil (no fork) on 127.0.0.1:8545 with the repo's own deployment, runs
                                  # test/chain.test.ts against it (golden outputs in test/golden/), and stops it again
```

Tests never contact mainnet or ons.works. Port 8545 is shared by the web and browser tests: run
`one-machine-free` first, never two chains at once. The build refuses to run while
`web/src/config/local.generated.json` exists (a local chain's configuration must not be bundled).

One manual smoke check against the real relay (not run by any test; two requests):
`ons --json resolve <a name you know exists>`.

## Where registration lives

Not here: this package is read-only. Registering, renewing and managing names is done in the web
app at <https://ons.works>, and later through the browser's agent interface (in development).

## Distribution

Not published by its author. Whether it is released to npm, or only distributed from the GitHub
repository, and under which name, is the owner's decision; `@onsworks/ons` is a placeholder.

## License

MIT. Copyright (c) 2026 One Name Service contributors.
