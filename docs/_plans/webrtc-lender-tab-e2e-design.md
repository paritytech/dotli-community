# WebRTC lender tab: the level 2 network test

Follows `docs/_plans/webrtc-lender-tab.md`, whose phases 1 to 3 are done on this branch.

## Frame and goal

Frame: a functional spec of `apps/host`, run by hand, checks over the real paseo-next-v2 network that the tab lending
the SharedWorker its WebRTC dialer connects to WebRTC peers, and that the next tab of the same app does once the first
closes.

Owner's words: "verifying this change top to bottom (e2e) manually in the browser is quite complicated. the best would
be to have it in CI, but i am not sure if it is applicable. if not applicable in CI we should have at least an option to
spawn such test by hand in the real environment", then "level 2 first" and "A" (`addBootnodes`).

Goal, as checks against the code:

- One npm script builds dot.li with the WebRTC addresses of a file the owner names, and runs one Playwright spec
  against paseo-next-v2 in shared-worker mode. Without the file the spec skips, so CI never runs it.
- The spec checks that the lending tab's `RTCPeerConnection`s reach `connected` and receive bytes.
- It closes the lending tab and checks that another tab of the same app takes the lend, that its connections reach
  `connected` and receive bytes, and that sync goes on.
- The addresses reach the light client only through a build value that makes it call `addBootnodes`. No chain
  specification changes, and a build without the value has no code for it.
- A workflow is left for later. Owner: "option 1" (after truapi-provider's release).

## Size

- Radius: about 9 files in 4 layers. Measured with grep, since no TS language server runs here.
  - `packages/chains`: deps factory, light client deps, engine start, README.
  - `config/typescript`: the env type.
  - `apps/host`: the spec, a peer connection helper, the address file reader.
  - root: `package.json`.
- Braid: one optional field on `LightClientDeps` and the engine's start params. This is how
  `dependency-for-a-lazily-started-engine` says an engine dependency travels.

## Placement

- `packages/chains`: `createLightClientDeps` reads `import.meta.env.VITE_LIGHT_CLIENT_BOOTNODES` statically, and
  `startTruapiProvider` calls `addBootnodes` for each chain before `build()` (`test-only-setting-in-a-worker`).
- `apps/host/src/shell/__tests__/functional/`: the spec, beside `webRtcLend.spec.ts`, skipped unless
  `WEBRTC_BOOTNODES` is set (`by-hand-spec-kept-out-of-ci`).
- `apps/host/tests/functional/`: the address file reader and the peer connection helper (placement.md: suite helpers
  stay in the app's `tests/`).
- Root `package.json`: the script that reads the file, builds and runs the spec.

## Interfaces

- The address file: the owner's format, one `# <role>` heading (`relay`, `assethub`, `bulletin`, `people`) over its
  multiaddrs. Owner: "option 1". The reader maps each role to its genesis on `NETWORK` through `@dotli/config` and
  prints one JSON object, genesis to addresses, which is the build value.
- Light client deps: `bootnodes`, genesis to addresses, absent unless the build value is set. The engine start adds
  each entry before it builds.
- The spec watches peer connections through an init script in every frame that subclasses `RTCPeerConnection`. The
  dialer calls `new RTCPeerConnection` on the global at each dial, so no product code changes. Bytes come from
  `getStats()`.

## Failure paths

- No file, or an unknown heading or an empty list: the reader exits with a one-line error before the build.
- A malformed build value throws where the deps are built, so the worker fails to start. `addBootnodes` rejecting a
  genesis makes the engine start reject, and the light client turns fatal. Either shows in the spec as a failed load,
  never as a silent run with no WebRTC.
- No listed node answers: the spec fails on its `connected` wait, naming the addresses it tried. It is a by-hand check
  of live nodes, so that failure is the expected report.

## Out of scope

- A workflow, and any CI gate.
- Committed addresses, and any change to the bundled chain specifications.
- Other browsers. Chromium only, as the functional suite runs.

## Open questions

- How the spec shows that sync goes on after the handover, for example a chain bar of the network panel moving, or
  the second tab's peer bytes growing: decided in slice 3.

## Slices

1. `bootnodes` from the build value through the deps to `addBootnodes`, with specs, the env type and the README.
2. The address file reader with its test, and the npm script.
3. The peer connection helper and the spec.
