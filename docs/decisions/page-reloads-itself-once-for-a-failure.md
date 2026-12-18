# A page reloads itself once for a failure

A developer makes a page reload itself automatically when loading an item fails in a way a reload usually cures, such
as a short-lived network failure, before the failure screen shows. The page loads one item per page load, and the
reload must happen at most once, or a failure that persists would reload the page in a loop. The question is how the
reloaded page knows it already tried, and when that memory ends so a later failure may retry again.

## How to resolve

1. Remember the automatic reload as a claim in the tab's session storage, read and written through a stored atom
   ([code-reads-or-writes-web-storage](code-reads-or-writes-web-storage.md)).
2. Key the claim by the item being loaded, so one item's retry never spends another item's.
3. Set the claim before the automatic reload, in the side effect of the reload's own state
   ([new-outcome-in-an-existing-flow](new-outcome-in-an-existing-flow.md)).
4. When the load fails and the claim for its item is already held, show the failure screen instead of reloading.
5. Clear the claim once the item reaches the screen, so a later failure of the same item earns one automatic retry
   again.
6. Do not use the reason the reload records for the next load as the memory, and do not key the claim by an id of the
   tab's run of attempts.

The owner chose the claim per item over a reload reason that grants one retry per manual reload and over a claim keyed
by a run of attempts, without stating a reason.

## Example

```ts
// The item whose automatic reload is claimed, or '' when none is.
const $retried = createStoredAtom({ key: 'retry-claim', storage: tabStorage, initial: '' });

// The retry state's side effect.
retrying: ({ item, error }, update) => {
  if ($retried.get() === item) return update({ type: 'retryRefused', error });
  $retried.set(item);
  reloadPage();
},

// The item reached the screen.
shown: ({ item }) => {
  if ($retried.get() === item) $retried.set('');
},
```

Not this:

```ts
// The next load reads how it was entered, so every manual reload earns another automatic one.
if (entryReason() !== 'auto_retry') reloadPage('auto_retry');
else showFailureScreen(error);
```

## Cases

- Short-lived product load failures joined the update reload as a second class that reloads the page once on its own.
  Offered a claim per product cleared when the product shows, a reload reason with no stored claim, or a claim keyed by
  the telemetry's run of attempts, the owner chose the claim per product. (docs/_plans/journey-success-design.md,
  change "keep the journey through a settings wipe and retry short-lived load failures once")

Status: active
