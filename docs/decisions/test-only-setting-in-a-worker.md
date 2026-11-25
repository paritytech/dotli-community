# A test-only setting for code that runs in a worker

A developer writes a by-hand or end-to-end test that needs a setting the shipped product must never act on, such as a
forced transport or a fake endpoint. The code that reads it runs in a worker, often a SharedWorker, which has no session
storage and no page globals. The developer notices three ways in: a build value, a global the test's injected script
sets in the worker behind a build flag, or a message from the page that carries the setting from its own storage. The
question is which path the setting takes.

## How to resolve

1. Hold the setting in a `VITE_*` build value.
2. Read it as a static `import.meta.env.X` where the worker builds the dependencies that use it, so a build that leaves
   it unset drops the branch.
3. Make a separate build with the value set for the test. Production builds leave it unset.
4. Do not set a worker global from an injected test script, and do not send the setting from the page over the port.

The owner chose the build value without stating a reason. With it, production code carries no path at all by which the
setting could reach the worker at runtime.

## Example

```ts
// Where the worker builds the engine's deps
const dialer = import.meta.env.VITE_TEST_FORCE_RELAY ? createRelayOnlyDialer() : createDialer();
```

Not this:

```ts
const dialer = import.meta.env.VITE_TEST_HOOKS && self.__testForceRelay ? createRelayOnlyDialer() : createDialer();
// or: port.onmessage = ({ data }) => data.forceRelay && useRelayOnlyDialer();
```

## Cases

- A WebRTC lend test needed a setting inside the SharedWorker that builds the engine. A `VITE_*` value read where the
  engine's deps are built, with a separate build for the by-hand test, won over a worker global set by a prepended
  script and over the tab sending the setting from its session storage on connect. (branch dotli_leader_tab,
  docs/_plans/webrtc-lender-tab-e2e-design.md)

Status: active
