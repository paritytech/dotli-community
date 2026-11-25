# A caller mirrors state another layer holds

A developer works on a caller in one layer that drives an object in another layer, such as handing it a lease and
ending it. The caller keeps its own copy of something that object already holds, beside it. It may keep a copy to act
once per change of the object's state, such as counting each end once. Or it may keep an id only so it can later name
its own item back to the object, such as ending its lease by id. The style guide says derive, don't store. Deriving
means widening the object's methods, which changes an interface between two layers, and the question is whether that
change is worth it or whether the caller's need belongs inside the object.

## How to resolve

1. Find what the caller's copy is used for, such as telling whether a call replaced or ended the current item, or
   naming its own item to end it later.
2. Have the owning object's methods return that fact, such as whether a call replaced the current item or ended it.
3. Where the copy is an id the caller keeps only to act on its own item later, have the call that starts the item
   return a handle for it instead, such as an idempotent `release` that ends that item only while it is current. Drop
   the id from both sides.
4. Let the caller act on those returns and drop its copy.
5. Keep the caller's own concern, such as a metric, in the caller. Do not move it into the owning object through a
   metric or callback parameter.

The owner chose this without stating a reason, over keeping the copy and over moving the counting into the owning
object, and again for swapping an id for a per-item handle. The interface change between the layers did not hold it
back where the methods were new in the same change and the caller was their only user.

## Example

```ts
// Before: the caller mirrors the slot's current holder, and names it by id to free it.
let currentHolder: string | null = null;
function hand(holder: Holder) {
  if (currentHolder !== null) countEnded();
  slot.take(holder);
  currentHolder = holder.id;
}
function drop(holder: Holder) {
  if (slot.free(holder.id)) countEnded();
}

// After: the slot says what changed, and hands back a release for this holder only.
function hand(holder: Holder) {
  const { replaced, release } = slot.take(holder);
  if (replaced) countEnded();
  return () => {
    if (release()) countEnded(); // true when it ended the current holder, and later calls do nothing
  };
}
```

Not this:

```ts
createSlot({ onEnded: countEnded });
```

## Cases

- An app module handed a package object its one current lease and ended it, and kept a mirrored current id to count
  each lease's end once. The object's lend and release, added in the same change with the module as their only user,
  were made to return whether they replaced or ended a lease. (branch dotli_leader_tab, phase 3 review finding m1)
- The relay's lend took a lender id that the lender kept so it could release by id. The lend now returns whether it
  replaced a lend and a per-lend idempotent release that ends that lend only while it is current, and the id went from
  both the lender and the relay. The methods were new, with one caller. (branch shrink-leader-tab, reduce-complexity
  run, question 4)

Status: active
