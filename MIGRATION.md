# dotli host layer migration to TrUAPI

This document records the current dotli host cutover state. The old `@novasamatech/*` host-container path is no longer
part of the runtime design: dotli launches products through the Rust-backed TrUAPI host bridge and keeps only its own
`.dot` resolution/smoldot protocol outside that boundary.

## Current integration

dotli still has two protocol layers:

1. Host-product API frames, handled by TrUAPI.
2. dotli's internal host-smoldot protocol in `packages/protocol/`, which owns `.dot` resolution and is not replaced by
   TrUAPI.

The active launch path is `apps/host/src/features/productRuntime/core/bridge.ts`:

- imports `@parity/truapi-host/web` and `@parity/truapi-host/worker-runtime?worker`
- starts a Web Worker that owns the `truapi-server` WASM core
- creates the worker runtime with `createWebWorkerPairingHostRuntime(...)`
- supplies typed callbacks from `apps/host/src/features/productRuntime/callbacks/createHostCallbacks.ts`
- creates a product-scoped provider with `runtime.createProvider({ productId })`
- calls `createIframeHost(...)` with the product URL, sandbox policy, allowed origin, and the worker-backed provider.

Product frames enter the Rust core through the iframe `MessageChannel`. Account, signing, statement-store, SSO pairing,
restore, and logout are core-owned and do not cross the JS host callback boundary as Nova-specific routes.

## Existing Chat and profile state

The local signing runtime keeps native Chat records, profile disclosures, received profile references and host-channel
peer keys in shared custody for the active account. Profile and peer keys include their root identity and People
network. Chat grants additionally bind the account and network because their native storage key does not include them.

On first access, an existing profile record moves from the product's storage into custody. A newer custody value wins.
Migration persists the destination before retiring the source, and a durable tombstone prevents another product's stale
copy from restoring a withdrawn record. Reads, writes and clears for one slot are serialized through the shared task
pool. An absent source does not retire that slot, so opening Chat before the profile product does not prevent migration.

Old Chat grants have no account or network binding. Their bytes are retained, but they do not grant access in the new
scope. The Chat product asks for fresh consent. Existing conversation history and profile records are not reset.

Host-channel qualification must distinguish direct delivery from the older Chat relay. Pair two accounts in Chat, then
leave Chat and share, update and withdraw a profile through Seity. Check the receiving host's
`host channel reference recorded from a contact` trace and the visible profile. Reopen the receiving host after
withdrawal to check that replay does not restore it. The native host-channel regression suite separately exercises
delivery with no Chat relay, including replay, peer and network isolation.

## dotli callback boundary

dotli still supplies platform primitives that are host policy or browser UI:

| Area                      | Files                                                                                                                                        |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| navigation                | `apps/host/src/features/productRuntime/callbacks/createNavigateTo.ts`                                                                        |
| notifications             | `apps/host/src/features/productRuntime/callbacks/createNotificationAdapters.ts`                                                              |
| device/remote permissions | `apps/host/src/features/productRuntime/callbacks/createPromptPermission.ts`, `apps/host/src/features/permissions/policy/permissionPolicy.ts` |
| feature support           | `apps/host/src/features/productRuntime/callbacks/getFeatureSupport.ts`                                                                       |
| product storage           | `apps/host/src/features/productRuntime/callbacks/createLocalStorageCallbacks.ts`                                                             |
| session persistence       | `apps/host/src/features/account/session/createCoreStorage.ts`, `createSessionState.ts`                                                       |
| pairing presentation      | `apps/host/src/features/account/session/createAuthStateChanged.ts`                                                                           |
| user confirmations        | `apps/host/src/features/productRuntime/callbacks/createUserConfirmationAdapters.ts`                                                          |
| preimage lookup UI        | `apps/host/src/features/productRuntime/callbacks/createPreimageAdapters.ts`                                                                  |
| theme subscription        | `apps/host/src/features/productRuntime/callbacks/createThemeSubscribe.ts`                                                                    |
| chain backend connection  | `apps/host/src/features/productRuntime/callbacks/createChainConnect.ts`                                                                      |

These callbacks must remain generic host primitives. They should not re-add Nova package imports, wallet-specific JS
channels, or statement-store request routing that belongs inside the Rust core.

## Dependencies

The root and `apps/host/package.json` resolve the matching vendored TrUAPI client and host:

```jsonc
"@parity/truapi": "file:vendor/truapi",
"@parity/truapi-host": "file:vendor/truapi-host"
```

`vendor/truapi-host.lock.json` pins the native PolkaVM runtime branch revision and records the client and WebAssembly
checksums. `scripts/build-vendored-truapi-host.sh` regenerates the matched vendor packages and both WebAssembly bundles.
Standalone installs and CI use these artifacts. `npm run link:truapi` still points development at a local build.

The runtime manifests and source must not depend on or import the removed `@novasamatech/*` runtime packages.

## Media state and permission refresh

The Media layer uses the current local signer and native Chat custody from its parent. It does not restore the retired
experimental-wallet owner or storage protocol. Wallet creation and submission behavior remain a separate feature layer
that joins the release umbrella.

Core storage compare-exchange distinguishes an absent record from an empty byte array. Encrypted custody serializes the
complete read, decrypt and write operation, including overlapping operations within one lease and lease handover. Shared
session writes, clears and compare-exchange use the same cross-document slot lock.

An explicit permission change waits for active cores to refresh their policy. Consent callbacks still return their
decision to the core and do not write a separate setting. When upgrading to TrUAPI 0.33, the first browser core removes
old Calling grants before it reads or writes permissions. An app that used one of those grants asks again on its next
call. Grants outside the reused tag are not reset.

## Nested dApps

The old `setupNestedBridgeDetector` path created extra JS bridges for nested iframe sources. TrUAPI v1 does not create
separate nested Rust runtimes, sessions, product identities, or storage namespaces. If nested traffic is forwarded
later, it must use the shared top-level Rust core/provider context.

The future usefulness of independent nested-product semantics is tracked in the parent TrUAPI design note
`docs/design/host-contract-and-core-impl/I - nested-dapps.md`.

## Non-TrUAPI dotli layers

These areas remain dotli-owned and are intentionally outside the host-product replacement:

- `apps/host/src/shell/main.ts` and the product loader: the route, `.dot` resolution and sandbox mounting.
- `apps/sandbox/src/main.ts`: content renderer.
- `packages/protocol/`: smoldot protocol client/broker/session plumbing.
- `packages/resolver/`: `.dot` name resolution.
- `packages/bitswap/`, `packages/content/` and `packages/storage/`: block fetch and relay, archive fetch and cache.
- `packages/config/`, `packages/metrics/`, and `packages/shared/`: support libraries.

When auditing the migration, treat Nova runtime imports/dependencies as a regression, but do not confuse dotli's
internal `packages/protocol/` with the removed host-product protocol.
