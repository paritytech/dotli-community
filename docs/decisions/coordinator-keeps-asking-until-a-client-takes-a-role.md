# A coordinator keeps asking until a client takes a role

A long-lived context, such as a SharedWorker, coordinates several clients and needs one of them to hold a role, such as
providing a connection. When the holder goes silent, the coordinator asks a client to take over. A newly chosen holder
needs a moment before it shows up, and an asked client may ignore the ask, so the coordinator must keep asking until
some client takes the role. Another module in the same context already runs a periodic heartbeat. The question is what
drives the asks:

- a ticker of the coordinating module's own
- a per-beat callback on the other module's existing heartbeat, so the context keeps one clock
- events, such as the holder ending or a client joining, that schedule one delayed check and reschedule after each
  ignored ask

A second question follows once the coordinator must also check that the holder is still alive: does the probe travel on
the client's general link to the coordinator, or on the role's own dedicated channel, whose protocol another package
owns?

## How to resolve

1. Give the module that holds the role's state its own interval ticker.
2. On each tick, check whether the role was held at any point since the previous tick and whether any client is served.
   When the role was not held and a client is served, ask the next client in turn.
3. Pick an interval long enough for a just-chosen holder to show up within one tick, and short enough that a gap ends
   quickly. The interval is a setting of the change, not part of the rule.
4. Do not hang the asks on another module's heartbeat, and do not build an event-driven chain of delayed checks
   rescheduled after each ignored ask.
5. When the holder's liveness must be checked too, run the probe from the same ticker. Send it, and its answer, as
   `kind`-tagged control messages on the holder's general link to the coordinator, beside the asks, handled by the
   coordinating module and the client's module that takes the role. An unanswered probe by the next tick ends the role.
6. Do not put the probe into the role's dedicated channel as a message of its package's protocol with a clock passed in.

The owner chose this without stating a reason. A ticker that checks the state on every tick keeps asking with no
reschedule bookkeeping, and the module that owns the state owns its clock. For the probe, the owner picked the option
that keeps it with the module that owns the ticker and knows the holder, again without stating a reason.

## Example

```ts
// the module that tracks who holds the role
const ticker = createTicker({ intervalMs: ASK_INTERVAL_MS, onTick, timers });

function onTick(): void {
  const heldSinceLastTick = heldSinceTick;
  heldSinceTick = holder !== null;
  if (heldSinceLastTick || clients.length === 0) return;
  askNext(); // the next client in turn
}

// probe on the holder's general link, beside the asks
function probeHolder(): void {
  if (holder === null) return;
  if (holder.probePending) return endRole(holder); // unanswered since the last tick
  holder.probePending = true;
  holder.link.postMessage({ kind: 'probe' });
}
```

Not this:

```ts
createLifecycle({ onBeat: () => roles.checkHolder() }); // borrows another module's clock

pool.run(async () => {
  await delay(GRACE_MS);
  if (!held) askNextAndReschedule(); // event-driven, rescheduled after each ignored ask
});

// a probe inside the role's own channel protocol, with the app's clock passed into the package
createRoleChannel({ port, clock, probeIntervalMs });
```

## Cases

- A protocol SharedWorker that holds no WebRTC lender while tabs are linked asks one tab to steal the election lock. Its
  lend-holding module got its own interval ticker that asks the next tab in turn when no lender was held since the last
  tick, over the lifecycle module's 20 s heartbeat exposed per beat and over event-driven grace checks through the task
  pool. The owner asked for a shorter interval than the heartbeat's, around 10 s.
  (docs/\_plans/webrtc-lend-steal-retry-design.md, branch lrubasze/webrtc-lender-tab, PR
  paritytech/dotli-community#546)
- The same SharedWorker probes the tab that lends it the WebRTC dialer every few seconds, and an unanswered probe by the
  next tick ends the lend. Probe and answer went as tagged control messages on the tab's worker port, handled by the
  worker's lend acceptor and the tab's election, over messages of the lend port's protocol in the chains package.
  (docs/\_plans/webrtc-lend-steal-retry-design.md, branch lrubasze/webrtc-lender-tab, PR
  paritytech/dotli-community#546)

Related: [cap-how-often-readings-reach-state](cap-how-often-readings-reach-state.md) also keeps a timer in the feature
that owns the state rather than on the task pool.

Status: active
