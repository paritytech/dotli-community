# An optional feature's lazy chunk fails after the page is ready

A page has a page-wide handler for failed asset loads, such as a `vite:preloadError` listener, that fails the page's
boot for good. A developer adds an optional feature that only adds a capability and loads its chunk lazily after the
page reported ready, possibly long after, such as once a deploy has replaced the chunks. They notice that a failed load
of that chunk would fail the whole page that is already serving. The question is whether the page-wide handler fails the
page, or the feature handles its own load failure.

## How to resolve

1. Let the page-wide handler fail the page only while the page boots, before it reported ready.
2. After ready, the handler leaves the failed import to its caller. It does not call `preventDefault`, so the loader
   rethrows the failure to the import.
3. The optional feature catches its own import's rejection, reports it as expected and ends that attempt at its role.
   Whether it tries the role again follows
   [optional-role-retries-after-failure](optional-role-retries-after-failure.md).
4. Do not have the handler tell the optional chunk apart from others, and do not move the optional load into boot just
   to make its failure a boot failure.

The owner chose this without stating more of a reason. A page that is already serving keeps serving when a feature that
only adds a capability cannot load.

## Example

```ts
// Before: any failed chunk fails the page, at any time.
window.addEventListener('vite:preloadError', () => failBoot());

// After: only a failure during boot fails the page.
window.addEventListener('vite:preloadError', () => {
  if (!isReady()) failBoot();
});

// The optional feature owns its load failure.
async function startExtraRole(): Promise<void> {
  try {
    const { runExtraRole } = await import('./extra-role.js');
    runExtraRole();
  } catch (error) {
    report.expected('load', { error });
    endThisAttempt(); // a later attempt may load the chunk
  }
}
```

## Cases

- A hidden frame page failed its boot on any failed lazy chunk. An optional feature that lends the frame a capability
  loads its chunk after ready, so the listener now fails the frame only before ready, and the feature reports its own
  load failure and gives up its role. (branch `dotli_leader_tab`, docs/_plans/webrtc-lender-tab-phase3-design.md)
- The same feature later kept retrying its role after any failed attempt, a chunk load failure included, so the
  feature ends only the failed attempt, not the role. (docs/\_plans/webrtc-lend-steal-retry-design.md, branch
  lrubasze/webrtc-lender-tab, PR paritytech/dotli-community#546)

Status: active
