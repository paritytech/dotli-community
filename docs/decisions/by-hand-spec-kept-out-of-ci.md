# A by-hand spec that CI must not run

A developer writes a Playwright spec that is run by hand, not in CI, because it needs a special build or live
third-party network nodes that come and go. The developer notices three places it could live: in the existing
functional suite behind a skip, in a new project of the existing config that CI's command leaves out, or in a config of
its own with its own folder. The question is where the spec lives and how CI is kept from running it. A later question
is how much tooling and wiring the spec may carry, such as an extra build value or a production option that only the
spec sets, or a script that parses a hand-written input file into the build value so a bad file fails before the build.

## How to resolve

1. Put the spec in the existing functional suite, beside the feature's other functional specs.
2. Skip it with `test.skip` unless an env value is set, so the default run, CI's included, skips it.
3. Add an npm script that sets the env value, makes any special build the spec needs and runs only that spec file.
4. Do not add a Playwright project or a separate config for it.
5. Give the spec only the build inputs it needs to pass. Before adding a build value, or an option threaded through
   production factories, that only the spec sets, check whether the spec passes without it, for example because the
   product already finds what the input would supply. If it passes, leave the input out and remove its wiring.
6. Keep the spec's tooling slim. When the spec does need an input the developer supplies, have the developer write it
   in the shape the build already reads and pass it straight through in the npm script. Do not add a parser, a print
   script or a build step to turn a friendlier format into that shape.
7. Accept what the slim form costs: a bad input fails only after the build, and a failure may say less about its cause,
   such as not telling a missing precondition from the behaviour under test.

The owner chose the skip in the existing suite without stating a reason. With it, the suite's config and CI's command
stay as they are. The owner kept the by-hand spec but asked for it slimmed down, trading an early failure on a bad input
for far less code that only the spec needs. The owner then removed a build value and its production wiring that only
the spec set, once the spec passed without it, accepting a less specific failure over production code that ships for no
user.

## Example

```ts
// src/features/sync/__tests__/functional/liveRelay.spec.ts
test.skip(!process.env.LIVE_RELAY, 'by hand only, needs live relay nodes');

test('As a user, I sync over a live relay and see my data', async ({ page }) => {
  // ...
});
```

```json
"test:live-relay": "VITE_TEST_FORCE_RELAY=1 npm run build && LIVE_RELAY=1 playwright test liveRelay.spec.ts"
```

The spec passes on the relays the product discovers itself, so the build gets no relay list. Not this:

```ts
// a build value only the spec sets, threaded through production factories
createSyncClient({ relays: parseRelays(import.meta.env.VITE_RELAYS) });
```

And when the spec does need an input, the file is already the value the build reads, not this:

```text
scripts/
  parseRelayList.ts        turns a sectioned text file into the build value, checked before the build
  parseRelayList.spec.ts
  printRelays.ts
```

And not this:

```text
tests/
  playwright.config.ts          a third project matched by file name, left out of CI's command
  playwright.live.config.ts     or a config of its own with its own testMatch folder
```

## Cases

- A WebRTC lend test, run by hand against a separate build and live network nodes, went into the functional suite with
  `test.skip` unless an env value is set, and an npm script that sets it, makes the build and runs that file. It won over
  a third project in the functional config and over a config of its own. (branch dotli_leader_tab,
  docs/_plans/webrtc-lender-tab-e2e-design.md)
- The same WebRTC spec read its bootnodes from a role-headed text file that a Node script parsed before the build. In a
  simplification pass the owner kept the spec but slimmed it: the file became the JSON build value itself, passed
  straight to the build, and the parser, its spec, the print script and the bundling step went. It won over keeping the
  parser and over deleting the spec. Superseded by the next case, which removed the input. (branch shrink-leader-tab,
  reduce-complexity run)
- The same spec then passed every run on a build with no WebRTC bootnodes, because the light client finds WebRTC peers
  through the chain spec's nodes. The owner removed the bootnodes build value, its parser and the option threaded
  through the light client's factories, all added on the branch only for the spec and never shipped. It won over keeping
  them so a failure could tell no peer found from a broken handover. (branch shrink-leader-tab, reduce-complexity run)

Status: active
