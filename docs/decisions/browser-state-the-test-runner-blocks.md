# A functional spec needs a browser state the test runner blocks

A developer writes a Playwright functional spec that must put a page into a real browser state, such as a frozen tab in
the page lifecycle. They notice that the runner's own setup for every page of the contexts it creates, such as focus
emulation that keeps each page visible, stops the browser from ever entering that state. The question is whether to
get around the runner's setup, fake the state another way or drop the end-to-end check.

## How to resolve

1. Keep the end-to-end check of the real browser state. Do not replace it with a stand-in that only looks like the state
   from the page's side, and do not move its coverage to unit specs alone.
2. Have the spec launch its own browser with a remote debugging port.
3. Connect to that browser over the port with the runner's option that applies no context defaults, and run the spec in
   the browser's default context, which the runner's per-context setup never touched.
4. Where the suite's shared setup helper builds its own context, give it a way to use a context the spec passes in, so
   the spec reuses the shared setup in its own browser.

The owner chose the spec's own browser without stating a reason. It won over a stand-in, a long busy loop that stalls the
tab and may stall other tabs sharing its renderer, and over dropping the check to unit specs.

## Example

```ts
test('As a user, I freeze a tab and another tab takes over', async () => {
  // Given
  const browser = await launchWithDebugPort(); // own process, remote debugging port
  const connected = await chromium.connectOverCDP(browser.endpoint, { noDefaults: true });
  const context = connected.contexts()[0]; // default context, no runner emulation
  const page = await openApp({ context }); // shared helper takes the given context
  // When
  await freezePage(page);
  // Then
  await expect(otherTab.getByTestId('status')).toHaveAttribute('data-state', 'active');
});
```

Not this:

```ts
// a stand-in: the tab is busy, not frozen, and may stall its renderer's other tabs
await page.evaluate(() => { const end = Date.now() + 30_000; while (Date.now() < end); });
```

## Cases

- A WebRTC lend spec needed a lending tab frozen, and the runner's focus emulation kept every page visible. The owner
  chose a browser the spec launches with a debugging port, connected with no defaults and run in its default context,
  with the shared setup helper taking a given context. It won over a busy loop in the tab's frame and over unit specs
  only. (branch dotli_leader_tab, docs/_plans/webrtc-lend-freeze-test-design.md)

Status: active
