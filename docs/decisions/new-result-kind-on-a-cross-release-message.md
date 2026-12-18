# A new kind of result on a message between separately deployed sides

A developer works on a message between two sides that deploy apart, such as two pages on different origins talking by
postMessage through a shared wire package. The two sides can run different releases for a while after a deploy, so the
wire allows only an optional field or a new message type, never a rename or a retype. A message reports how something
ended through a result field that is a closed string union, such as loaded or failed. The developer adds a new kind of
end that the receiver must tell apart, such as a failure the receiver records under a telemetry outcome of its own. The
question is whether the new kind widens the union with a value of its own, or keeps an existing value while something
else tells it apart, such as an optional field or a token in a field the message already has.

## How to resolve

1. Find the existing result value the new kind is a case of, such as failed for an end where the load could not finish.
2. Keep sending that value, so a receiver on an older release still reads the end the way it already handles it.
3. Add an optional field that classifies the end, such as a reason token, as its own closed union. Do not widen the
   result union, and do not overload a field that means something else.
4. Let the receiver map the new field to what it does differently, such as its own telemetry outcome, and fall back to
   the existing handling of the result value when the field is absent.

The owner chose an existing result value plus a reason field without stating a reason. It keeps the wire additive, so a
receiver on an older release still records the end as a failure rather than dropping a value it does not know.

## Example

```ts
// The wire type: the result stays a closed union, and the new kind rides an optional field.
type TaskOutcome = 'finished' | 'failed';
type TaskFailureReason = 'missing-capability';

interface TaskDone {
  type: 'task-done';
  outcome: TaskOutcome;
  failedStep?: TaskStep;
  reason?: TaskFailureReason;
}

// The receiver.
const metricOutcome = (done: TaskDone) =>
  done.outcome === 'finished' ? 'ok' : done.reason === 'missing-capability' ? 'unsupported' : 'error';
```

Not this:

```ts
// Widening the union: an older receiver meets a value it does not know.
type TaskOutcome = 'finished' | 'failed' | 'unsupported';
```

## Cases

- A sandbox's done message carried a loaded or failed outcome plus an optional failed step, and a new end, the
  visitor's browser lacking a capability the load needs, had to be told apart by the host and recorded under its own
  telemetry outcome. Offered a third outcome value, failed plus a new optional reason field, or a dedicated failed-step
  token, the owner chose failed plus a reason field. (docs/\_plans/sw-unsupported-browser-design.md, change "sw_store
  unsupported browser")

Related: [failure-kind-holds-causes-handled-differently](failure-kind-holds-causes-handled-differently.md) gives a new
cause a kind of its own when the kinds never cross a wire between separately deployed sides.

Status: active
