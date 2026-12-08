# ADR 0001: PolkaVM application runtime ABI stays at version 1

- Status: accepted
- Date: 2026-09-07
- Applies to: `packages/resolver`, `apps/sandbox`

## Context

An App v2 manifest declares two independent version numbers:

```json
{
  "$v": 2,
  "runtime": { "kind": "polkavm", "abiVersion": 1 }
}
```

`$v` versions the manifest document. `runtime.abiVersion` selects the guest
boundary: the imports, records, and memory rules a PolkaVM application is
compiled against. They move independently, and conflating them has now caused
two production incidents on `westendli.dev`.

Two numbering claims were in circulation:

- **ABI 1.** The only application contract the runtime repository publishes is
  [`docs/runtime/polkavm-app-abi-v1.md`](https://github.com/paritytech/polkavm-host-runtime/blob/main/docs/runtime/polkavm-app-abi-v1.md),
  whose own example manifest declares `"abiVersion": 1`. `polkavm-app-kit`
  enforces 1 in `scripts/prepare-app.mjs` and asserts it in
  `tests/manifest-v2.test.mjs`, so every App the kit has ever packaged declares
  1.
- **ABI 2 (rejected).** An earlier, unpublished
  `@useragent-kit/polkavm-runtime` distribution recorded `abi.runtime: 2` in
  its `SOURCE.json`, while an unmerged runtime PR proposed versioning a future
  breaking contract as App ABI v2.

A Host that requires 2 refuses every App the kit publishes. A Host that requires 1 refuses products republished
for the strict-2 Host. Each gate change stranded whichever half of the fleet did not republish alongside it.

## Decision

**The PolkaVM application runtime ABI is version 1. Hosts accept
`runtime.abiVersion === 1` and nothing else.**

ABI 1 is the established pre-1.0 contract. Breaking changes remain inside v1 until the project intentionally adopts
a stability guarantee. A new integer does not version implementation changes.

`abi.runtime` in a runtime distribution's `SOURCE.json` attests the contract the package implements. It does not
define that contract. It MUST agree with the published guest ABI document and App manifests.

The vendored browser runtime tracks `paritytech/polkavm-host-runtime` through
`@parity/polkavm-browser-runtime`. The package pin, full provenance, and
per-file digests are recorded in `scripts/polkavm-runtime.lock.json`.

### Background host servicing

Menu and visibility inactivity use the worker's `background` control, not its
hard `pause` control. Background updates service bounded host-response work
with frozen execution time, without stopping or restarting active follows.
This is not a general guest-state freeze: a guest can change state in response
to network traffic even when its elapsed-time argument is unchanged.

The browser gates presentation, sound, gameplay input, and interactive output
until the matching foreground acknowledgment. Stateful Tri2D and GPU commands
still execute offscreen. Returning to the foreground presents the retained surface rather than replaying command
streams. Already submitted GPU work can finish at the transition.

These controls and the runtime's pending-response queue query are private Host
implementation contracts, not a new guest ABI. Worker and WASM artifacts must come from the same package.
The application ABI remains 1.

## Consequences

- `packages/resolver/src/validateAppV2.ts` accepts only `runtime.abiVersion === 1`.
  `apps/sandbox/src/polkavm-runtime.ts` requires the same value when it loads an App v2 manifest. The capability ABIs
  (`audio`, `deviceInput`, `fileInput`, `graphics`) stay at 1 and are
  unaffected.
- `apps/host/tests/smoke/polkavm-products.spec.ts` asserts the published
  products declare runtime ABI 1, so a regression fails the post-deploy smoke
  instead of the next person's phone.
- Moving to ABI 2 requires, in this order: a published v2 contract document
  upstream, a Host that accepts both during the transition, every product
  republished, and this ADR superseded. Flipping the Host gate alone causes an outage, not a migration.

## References

- `packages/resolver/src/validateExecutableManifest.spec.ts`, App v2 manifest validation.
