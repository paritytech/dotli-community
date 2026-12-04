# A collaborator of a lazily loaded unit

A developer works on a unit a package loads lazily, in its own chunk. The unit needs a collaborator from the same
package, such as a browser-backed object it drives. Today the caller builds the collaborator and passes it in, so the
package's lazy entry loads two modules at once and exports a composite type that names both. The developer notices that
only the unit uses the collaborator. The question is whether the unit builds and owns its collaborator, or the caller
keeps building it and injecting it.

## How to resolve

1. Have the unit build its collaborator by default, as an optional parameter with a production default.
2. Keep that parameter only as the spec's seam for a fake. Production callers pass nothing.
3. Have the unit own what it built: its stop or dispose ends the collaborator too.
4. Make the lazy entry one `import()` of the unit's module, and drop the composite type.
5. Accept the change to the package's public API that this brings.

The owner chose this when it was recommended, without stating a further reason, even though the package's public API
changed. The lazy entry then loads one module, and the unit that uses the collaborator is the one that ends it.

A dependency the composition root supplies and a mid-level factory only forwards to a lazily started engine follows
[dependency-for-a-lazily-started-engine](dependency-for-a-lazily-started-engine.md) instead.

## Example

```ts
// Before: the caller builds the collaborator, and the lazy entry joins two modules.
export function loadSyncer() {
  return Promise.all([import('./createUploader.js'), import('./createSyncer.js')]).then(
    ([{ createUploader }, { createSyncer }]) => ({ createUploader, createSyncer }),
  );
}
const { createUploader, createSyncer } = await loadSyncer();
const syncer = createSyncer({ uploader: createUploader() });

// After: the unit builds and owns it, and the lazy entry is one import.
export function createSyncer({ uploader = createUploader() }: Params = {}) {
  // ...
  function stop() {
    // ...
    uploader.dispose();
  }
}
export function loadSyncer() {
  return import('./createSyncer.js');
}
const { createSyncer } = await loadSyncer();
const syncer = createSyncer();
```

## Cases

- A lazily loaded WebRTC lender needed the browser dialer from its own package. The lazy entry joined two modules and
  exported a composite type, and the app built the dialer and passed it in. The lender now builds the dialer by
  default, disposes it in its stop, and loads through one import, with the parameter kept for its spec.
  (branch shrink-leader-tab, reduce-complexity run, question 1)

Status: active
