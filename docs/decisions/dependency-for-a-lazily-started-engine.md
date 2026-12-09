# A dependency for an engine that a factory starts lazily

A composition root builds a mid-level factory and hands it an injectable `start(params)` that loads and starts an engine
on first use. Tests pass their own `start`. The engine now needs one more optional dependency from the composition root,
but the factory in between never reads it. The developer notices that threading it through the factory adds a field the
factory only passes on, and that binding it into the `start` the root passes would avoid that field. The question is
which path the value takes.

## How to resolve

1. Add the dependency as an optional field of the factory's `deps` type.
2. Add the same optional field to the engine's `start` params.
3. Let the factory forward it to `start`, the same way it forwards the engine's other settings.
4. Do not bind the value into the `start` the root passes, and do not give the real starter a second options argument.
   The `start` seam keeps taking one params object.

The owner chose the forwarded field without stating a reason, and accepted the pass-through field a probe flagged over
binding the value into the test-facing `start` seam. The engine's inputs then all arrive one way, through the params the
factory builds.

## Example

```ts
type WidgetDeps = {
  logLevel?: LogLevel;
  transport?: Transport; // the new dependency, forwarded only
  start?: (params: EngineParams) => Promise<Engine>;
};

const createWidget = ({ logLevel, transport, start = startEngine }: WidgetDeps) => {
  const engine = lazy(() => start({ logLevel, transport }));
  // ...
};

// Composition root
createWidget({ logLevel, transport });
```

Not this:

```ts
createWidget({ start: params => startEngine(params, { transport }) });
```

## Cases

- A WebRTC dialer for the TrUAPI engine went through the light client's deps as an optional field forwarded to the
  engine's `start`, beside the log level and debug flag it already forwarded. (branch dotli_leader_tab,
  docs/_plans/webrtc-lender-tab.md phase 1)

Status: active
