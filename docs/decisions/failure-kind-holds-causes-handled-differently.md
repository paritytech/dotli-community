# A failure kind holds causes that need different handling

A developer works on code that sorts each failure into a stable kind. The kind drives what the user sees, such as the
failure screen, and it is the tag telemetry groups by. A pure predicate over the failure's description already picks
some kinds for a reaction, such as an automatic reload. The developer notices that one existing kind covers two causes
that need different handling, such as a short-lived network failure and a deterministic configuration error, and only
one of them should get the reaction. What the user sees stays the same for both. The question is whether the cause
that needs the reaction gets a kind of its own, or keeps the shared kind while the difference rides elsewhere:

- a field on the description that the classifier sets and the predicate reads
- the predicate reading the original error, such as its message

## How to resolve

1. Give the cause that needs the different handling a kind of its own.
2. Sort it in the classifier, ahead of the shared kind, by what tells it apart, such as the error's message.
3. Let the predicate test kinds only. Add no field to the description for the difference, and keep the predicate off
   the original error.
4. Map the new kind to the same screen copy and actions as the shared kind when what the user sees does not change.
5. Before merging, check what reads the old kind in telemetry, such as a dashboard widget filtered on it, since the
   failures of the new kind no longer carry the old tag.

The owner chose the new kind without stating a reason. It keeps every decision about a failure a test of its kind, and
lets telemetry tell the two causes apart.

## Example

```ts
function describeFailure(error: Error): FailureDescription {
  if (isEngineFailure(error) && isNetworkMessage(error.message)) return { kind: 'engine-network', error };
  if (isEngineFailure(error)) return { kind: 'engine-fatal', error };
  // ...
}

const retriesOnce = (failure: FailureDescription) => failure.kind === 'engine-network' || failure.kind === 'stale-build';
```

Not this:

```ts
// The difference rides a field beside the shared kind.
return { kind: 'engine-fatal', transient: isNetworkMessage(error.message), error };
const retriesOnce = (failure) => failure.kind === 'engine-fatal' && failure.transient;

// The predicate reads the original error.
const retriesOnce = (failure) => failure.kind === 'engine-fatal' && isNetworkMessage(failure.error.message);
```

## Not when

- The kind travels in a message between two sides that deploy apart and can run different releases, and the field
  that carries it is a closed union the wire may not retype. Keep the existing value and classify the new cause in an
  optional field, as [new-result-kind-on-a-cross-release-message](new-result-kind-on-a-cross-release-message.md) says.

## Cases

- A page's load failure kind for its background protocol engine covered both a network failure while the engine
  downloaded its code or config and a configuration error, and only the network failure should reload the page once on
  its own. Offered a new kind, a field the classifier sets, or a predicate that reads the error's message, the owner
  chose the new kind. (docs/\_plans/journey-success-design.md, apps/host error description, change "keep the journey
  through a settings wipe and retry short-lived load failures once")

Related: [page-reloads-itself-once-for-a-failure](page-reloads-itself-once-for-a-failure.md) keeps the automatic reload
from looping.

Status: active
