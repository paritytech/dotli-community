# A sibling unit must hear what another unit lets go

A context's entry file, such as a worker's, wires two sibling units that each hear the same source, such as the
worker's `connect` events. One unit, often built inside a larger factory that starts the context, decides when to let
go of an item they both refer to, such as a client's port on silence, close or dispose. The other unit started work
tied to that item and must end it once the first lets go. The first unit already reports another fact upward through a
callback parameter. The question is how the second unit hears the let-go. The options are:

- a callback the entry wires
- a subscription the outer factory returns
- the outer factory building the second unit itself so it wires them inside

## How to resolve

1. Give the unit that lets go a callback parameter that hears each item it lets go, beside the callbacks it already
   takes.
2. Let the outer factory that builds it take a parameter of the same name and forward it, as it forwards its other
   settings.
3. Let the second unit return a method that ends the work an item carried.
4. Wire the callback to that method in the entry file, where both units are built.
5. Do not return a subscription from the outer factory for the second unit to take, and do not move the second unit's
   construction into the outer factory.

The owner chose this without stating a reason. It keeps the two units siblings that only the entry file joins, with
the fact flowing up through the same kind of callback the unit already reports through.

## Example

```ts
// entry file: the only place that knows both units
const sessions = trackSessions({ scope });
startHub({
  scope,
  onIdle: () => scheduleShutdown(),
  onPortReleased: (port) => sessions.endFor(port),
});

// startHub forwards the callback to the unit that lets go
const startHub = ({ scope, onIdle, onPortReleased }: HubDeps) => {
  createLifecycle({ onIdle, onPortReleased });
};
```

Not this:

```ts
const worker = startHub({ scope });
trackSessions({ scope, released: worker.portReleased }); // a subscription the factory returns

const startHub = ({ scope }: HubDeps) => {
  const sessions = trackSessions({ scope }); // the factory builds the sibling
  createLifecycle({ onPortReleased: (port) => sessions.endFor(port) });
};
```

## Cases

- A protocol SharedWorker's lifecycle machine, built inside the factory that starts the worker, lets a client port go
  on silence, close or dispose, and the lend acceptor beside it must end the lend that port handed over. Offered a
  forwarded callback wired in the entry to a method the acceptor returns, a subscription the factory returns, or the
  factory building the acceptor, the owner chose the forwarded callback. (docs/\_plans/webrtc-lend-hardening-design.md,
  branch dotli_leader_tab)

Related: [dependency-for-a-lazily-started-engine](dependency-for-a-lazily-started-engine.md) forwards a value through a
mid-level factory the same way.

Status: active
