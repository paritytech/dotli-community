# A caller mirrors state another layer holds

A developer works on a caller in one layer that drives an object in another layer, such as handing it a lease and
ending it. The caller needs to act once per change of that object's state, such as counting each end once. The object
already holds that state, but its methods return nothing, so the caller keeps its own copy beside it. The style guide
says derive, don't store. Deriving means widening the object's methods, which changes an interface between two layers,
and the question is whether that change is worth it or whether the caller's need belongs inside the object.

## How to resolve

1. Find what the caller's copy is used for, such as telling whether a call replaced or ended the current item.
2. Have the owning object's methods return that fact, such as whether a call replaced the current item or ended it.
3. Let the caller act on those returns and drop its copy.
4. Keep the caller's own concern, such as a metric, in the caller. Do not move it into the owning object through a
   metric or callback parameter.

The owner chose this without stating a reason, over keeping the copy and over moving the counting into the owning
object. The interface change between the layers did not hold it back where the methods were new in the same change and
the caller was their only user.

## Example

```ts
// Before: the caller mirrors the slot's current holder to count each end once.
let currentHolder: string | null = null;
function hand(holder: Holder) {
  if (currentHolder !== null) countEnded();
  slot.take(holder);
  currentHolder = holder.id;
}

// After: the slot says what changed, and the caller counts from it.
function hand(holder: Holder) {
  if (slot.take(holder)) countEnded(); // true when it replaced a holder
}
function drop(id: string) {
  if (slot.free(id)) countEnded(); // true when it ended the current holder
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

Status: active
