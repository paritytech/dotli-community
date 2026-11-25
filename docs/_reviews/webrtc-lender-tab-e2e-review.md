## Review: dotli_leader_tab, WebRTC lender tab level 2 network test (7475303f^..c96aff9b)

Scope: 7475303f, 38cf682f, c04a53be, a373f277, c96aff9b. Earlier commits on the branch (lender phases 1 to 3) and the
untracked address file are out of scope.

How the code was read: LSP reports "No LSP server available for file type: .ts", so symbol questions were answered with
grep. Checks run: `npm run knip` (clean), the vitest specs of `createLightClientDeps`, `createLightClient` and
`parseBootnodeFile` (52 and 4 passed), and the `printBootnodes` bundle under Node 24 against a sample file, an empty file
and a missing file. No build and no Playwright run.

### Intent

- Frame: "a functional spec of `apps/host`, run by hand, checks over the real paseo-next-v2 network that the tab lending
  the SharedWorker its WebRTC dialer connects to WebRTC peers, and that the next tab of the same app does once the first
  closes" (docs/_plans/webrtc-lender-tab-e2e-design.md).
- Goal, item by item, checked in the code at c96aff9b:
  - One npm script builds with the addresses of a named file and runs one spec in shared-worker mode, and the spec skips
    without the file. Met: `test:webrtc` in the root `package.json`, `test.skip(BOOTNODES_FILE === undefined, ...)` in
    `webRtcPeers.spec.ts:36`, `backend: 'smoldot-shared-worker'`.
  - The lending tab's connections reach `connected` and receive bytes. Met: `waitForPeerData(firstProtocol, ...)`.
  - After the lending tab closes, another tab of the same app takes the lend, its connections reach `connected` and
    receive bytes, and sync goes on. Met, with the owner's later decision "1 and 2": peer bytes that keep growing after
    the handover (`expect.poll(...).toBeGreaterThan(bytesAtHandover)`), and a name no tab opened (`browse`) loading with
    caches off. The same SharedWorker is asserted at the end.
  - The addresses reach the light client only through a build value that calls `addBootnodes`, no chain specification
    changes, and a build without the value has no code for it. Met in substance. OBSERVED in Vite 8.3.8's define plugin
    (`define["import.meta.env.*"] = "undefined"`): an unset `VITE_LIGHT_CLIENT_BOOTNODES` folds to `undefined`, so the
    branch and `parseBootnodes` drop out. What stays is the three-line loop over an empty record in
    `startTruapiProvider`, which the design's Interfaces put there.
  - A workflow is left for later. Met: no workflow file changed.
- Note on the bytes check, SPECULATED: `readPeerConnections` sums `transport` stats, which also count SCTP heartbeats and
  libp2p pings inside DTLS. Over a 45 s poll they could grow on a connection whose sync has stalled. The second check
  (the fresh name loading with caches off) covers sync independently, so this is not raised as a finding. Summing the
  `data-channel` reports would tighten it if the owner wants.
- Radius: 14 code and config files plus 4 docs, in 4 layers (`packages/chains`, `config/typescript`, `apps/host`, root).
  The design recorded about 9 files in the same 4 layers. The extras are specs, the vitest include and the
  `printBootnodes` entry, all peers of planned files. No contradiction with the frame.

### Design scope against implementation

- Out of scope, implemented anyway: none. No workflow, no committed addresses, no chain specification change, Chromium
  only.
- Files beyond the design's list: `apps/host/tests/functional/printBootnodes.ts`, `apps/host/vitest.config.ts` and the
  two unit specs, counted in the radius.
- The design's open question on how the spec shows sync going on still reads "decided in slice 3". The owner's answer
  ("1 and 2") is not written back into the design. No rule covers it, so it is noted here, not raised.

### Complexity (0)

- `bootnodes` travels `LightClientDeps` to `createLightClient`, which only forwards it to `start`. This is the forwarded
  value row's shape, but the design names it and the `dependency-for-a-lazily-started-engine` decision prescribes it,
  and the field is typed from its owner as `StartEngineParams['bootnodes']`. Not a finding.

### Code shape (1 major)

- **M1 major** apps/host/tests/functional/parseBootnodeFile.ts:15-48, a file with no heading at all parses to `{}`
  without an error, so the bad input the design names ("an empty list: the reader exits with a one-line error before
  the build") slips through. OBSERVED: `WEBRTC_BOOTNODES=<empty file> node printBootnodes.mjs` prints `{}` and exits 0,
  so `test:webrtc` builds and the spec then fails late on its `connected` wait, after three tries of up to
  `TIMEOUT_MS * 8`. The check catches a heading with no addresses but misses the file with no headings, one of the
  forms the failure arrives in (docs/claude/code-checklist.md § Code shape, docs/code/style.md § Throw errors, catch at
  the boundary).
  ```ts
  for (const [role, addresses] of addressesByRole) {
    if (addresses.size === 0) {
      throw new Error(`Heading '# ${role}' has no addresses`);
    }
  ```
  Fix: throw when `addressesByRole` is empty after the loop, naming the file as holding no `# <role>` heading, and add
  that case to the `it.each` of `parseBootnodeFile.spec.ts`.
  - Verified: confirmed. With no heading, `addressesByRole` stays empty, so the loop at line 42 never runs and line 48
    `return bootnodes;` returns `{}`. `printBootnodes.ts` then prints it and keeps exit code 0, and `test:webrtc` chains
    on with `&&`. That contradicts design line 59.

### Tests (1 minor)

- **m1 minor** apps/host/src/shell/__tests__/functional/webRtcPeers.spec.ts:94-101, the `// Then` block reads a baseline
  (`const bytesAtHandover = await readConnectedBytes(secondProtocol)`) between its assertions, so Then does more than
  assert (docs/claude/code-checklist.md § Tests, AGENTS.md § Code style, Tests:). Fix: give the spec a helper such as
  `waitForBytesToGrow(frame, tab)` that takes its own first sample and polls until the sum passes it, so Then holds only
  `waitForPeerData`, that helper and the remaining expects.

### Considered, not raised

- `recordPeerConnections` replaces the global `RTCPeerConnection` in every frame. The global-override row wants a fake
  through a parameter, but this spec must watch the real connections the shipped dialer makes over live nodes, and the
  design chose this to keep product code unchanged. No parameter path would observe the same thing.
- `printBootnodes.ts` is bundled with esbuild before Node runs it, because `@dotli/config`'s entries use `.js`
  relative imports Node cannot resolve to `.ts`. This is test tooling, not website build machinery. Its `mktemp -d`
  output is never removed, which no rule covers.
- `parseBootnodes` is exported from `createLightClientDeps.ts` only for its spec. It is the one helper of that module's
  main export, so keeping it in the file follows docs/code/style.md § One concept per file.
- `WEBRTC_BOOTNODES` set in a shell that then runs plain `npm run test:functional` would run the spec on a build
  without bootnodes. The `by-hand-spec-kept-out-of-ci` decision takes exactly this skip shape, so it is the owner's
  choice.

### Doc-update proposals

- docs/code/placement.md § Inside a package says functional tests live in `<pkg>/tests/` and suite helpers stay in the
  app's `tests/`, but not where a unit spec of suite tooling goes (here `tests/functional/parseBootnodeFile.spec.ts`,
  pulled into `host:unit` by a vitest include). Propose a line saying such a spec sits beside its module in `tests/` and
  the app's unit project includes it.
- docs/code/placement.md has no row for a Node entry that a root npm script runs and that imports workspace source,
  which needs a bundle step where `scripts/` files run on Node directly. Propose a row naming where such an entry lives
  and how it is run.

### Verdict

- 0 blocking, 1 major (M1), 1 minor (m1). Mergeable once both are fixed.

## Scoped re-review

### Re-review 1

Scope: 05a430c9 (`05a430c9^..05a430c9`), answering M1 and m1. Design: docs/_plans/webrtc-lender-tab-e2e-design.md.

How the code was read: LSP `findReferences` on `parseBootnodeFile` reports "No LSP server available for file type: .ts",
so its users were found with grep: `printBootnodes.ts` and `parseBootnodeFile.spec.ts`. `waitForBytesToGrow` is new and
local to `webRtcPeers.spec.ts`. Each of these files was read whole. Check run: the vitest spec of `parseBootnodeFile`
under Node 24, 5 passed. No build and no Playwright run.

- **M1** fixed. `parseBootnodeFile.ts:40-42` throws `No '# <role>' heading, expected one of ...` when `addressesByRole`
  is empty after the loop, so an empty or blank file now fails. `printBootnodes.ts` catches it, prefixes the path, prints
  one line and sets exit code 1, so the `&&` chain of `test:webrtc` stops before `build:test`, as design line 59 asks.
  The JSDoc names the new throw, and the spec's `it.each` gains the case `'a file with no heading'`.
- **m1** fixed. `webRtcPeers.spec.ts:64-72` adds `waitForBytesToGrow(frame, tab)`, which samples its own baseline and
  polls past it, so the `// Then` block at lines 104-109 holds only waits that assert and expects. Behaviour is the same:
  the baseline is still taken right after `waitForPeerData`, with the same timeout.

New findings: none. The diff also adds this review file, which no rule constrains.

### Verdict

- 0 blocking, 0 major, 0 minor new. M1 and m1 are fixed. Mergeable on these findings.

### Outcome

- Slices: 7475303f (bootnodes build value to `addBootnodes`), 38cf682f (address file reader, `test:webrtc`), c04a53be,
  a373f277 and c96aff9b (the spec, its peer connection helper and its sync checks). The owner allowed the slices to run
  with no stops. The owner asked for one change at a slice: the sync signal, answered "1 and 2", which became a373f277
  and c96aff9b.
- Questions to the owner: the setting's seam (recommended taken), how the spec stays out of CI (recommended taken), where
  the address list lives (recommended taken), a workflow now or later (recommended taken), the sync signal (asked by the
  main session, owner picked two options).
- Oracle `PRECEDENT` calls: none. Cited rule: `dependency-for-a-lazily-started-engine`. No overturns.
- Oracle dispatches: 6 (2 `ASK`, 3 `RECORD`, 1 more `RECORD` answered `NOT_KEPT`). Rules added:
  `test-only-setting-in-a-worker`, `by-hand-spec-kept-out-of-ci`.
- Findings: M1 confirmed by verification and fixed in 05a430c9. m1 fixed in 05a430c9. The scoped re-review raised none.
- Live runs on paseo-next-v2 with the owner's addresses: passed at c96aff9b (24.5s) and at 05a430c9 (24.7s).
- Time from the first message to the last commit: about 1 hour 10 minutes (first commit 10:22 after the design gate,
  last commit 11:06).
