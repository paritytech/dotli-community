# A by-hand spec that CI must not run

A developer writes a Playwright spec that is run by hand, not in CI, because it needs a special build or live
third-party network nodes that come and go. The developer notices three places it could live: in the existing
functional suite behind a skip, in a new project of the existing config that CI's command leaves out, or in a config of
its own with its own folder. The question is where the spec lives and how CI is kept from running it.

## How to resolve

1. Put the spec in the existing functional suite, beside the feature's other functional specs.
2. Skip it with `test.skip` unless an env value is set, so the default run, CI's included, skips it.
3. Add an npm script that sets the env value, makes any special build the spec needs and runs only that spec file.
4. Do not add a Playwright project or a separate config for it.

The owner chose the skip in the existing suite without stating a reason. With it, the suite's config and CI's command
stay as they are.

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

Not this:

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

Status: active
