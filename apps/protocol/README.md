# `@dotli/protocol-app`

The hidden protocol iframe. It holds the light client and answers the host's requests. It is the one place that talks to
the network for the host. Every page loads it from `/p/` on the root domain. See the root [README](../../README.md) for
the product as a whole.

## Responsibility

**Owns:**

- Running smoldot, or a trusted RPC gateway. Name, chain and block requests go to it.
- Serving the shared auth, mode and local wallet stores to host and landing origins.
- Sharing one light client across tabs through a SharedWorker.

**Does not own** the code behind what it runs. It only wires these:

- the protocol types
- the chain pool
- the light client
- the gateway providers
- the resolution logic

## Modes

The `?mode=` query picks the backend:

| `?mode=`        | What runs                           |
| --------------- | ----------------------------------- |
| `shared-worker` | smoldot in a cross-tab SharedWorker |
| `direct`        | smoldot in the iframe               |
| `rpc`           | trusted WSS RPC (gateway mode)      |
| none            | auth-only, no chains                |

## Design

The page entry composes the source, which is grouped by runtime responsibility:

- the frame
- the SharedWorker
- the shared stores
- the engine
- the light client
- telemetry
- a kit of shared helpers

- **Shared origin:** it sits under `/p/` beside the host's pages. It removes only its own keys and databases.
- **Safari:** a frame under a product keeps that product's own copy of the stores. Safari keys a frame's storage by the
  page that embeds it.
- **One link to the host:** a transport on a window provider that admits only its parent at an allowed origin.
- **Trust boundary:** the stores and the wallet are served to host and landing origins only, never product origins.
- **Nothing unsolicited:** readiness and failures reach the host on the frame status subscription. It ends typed, so the
  host's error screen tells failures apart.
- **Heartbeat:** answered at once, so the host can spot a silent frame.
- **No deadline crosses the wire.** A name read's sync budget is its method's budget, less a grace for the failure to
  cross back.
- **One engine** dispatches for every mode. A scope holds one tab's connections. Chains are shared.
- **One setup** starts the chains, idle leases and name resolver for the iframe and the SharedWorker alike.
- **Telemetry:** a byte meter where the light client runs feeds the host's speed readout. Auth-only and gateway mode
  serve an idle feed.
- **Pause:** the host pauses the network with `frame.pause`. In shared-worker mode the worker pauses only while every
  tab asks.
- **Tester knobs** come from session storage and never block startup.

### Shared-worker mode

- The iframe serves the stores and wallet itself. It forwards chain and name calls to the worker as raw bytes.
- The worker runs smoldot and serves each tab port with its own transport and engine scope.
- The worker beats each port. A port silent for too many beats is released, and its tab rebuilds the frame on thaw.
- A fatal light client ends every port's status, then the worker closes.
- The worker holds a Web Lock named for its own instance for as long as it lives, and tells each tab its name once it
  holds it. The browser frees a dead worker's locks, so a tab that waits on the name learns the worker is gone, even
  when it died without a word.
- Each tab waits on that name. The grant fails the tab's frame as fatal, so the host rebuilds the frame, and the new
  frame starts a fresh worker. A frame dropped this way frees its own locks, so it leaves the WebRTC election too.
- One tab lends the worker its browser's WebRTC dialer. The tab whose iframe gets the election Web Lock makes the dialer
  and hands the worker's relay a port of its own with the dialer's certificate hash. The lock's name carries the network
  and the worker's build, since Web Locks are shared by the whole origin.
- The lender holds a second lock for as long as it lends. The worker waits on it, and when it frees, the worker resets
  every lent connection and drops the lend. The next tab in line then gets the election lock and lends.
- The worker also drops the lend once it lets go of the port the lender handed it over on. It lets go of a port when the
  heartbeat releases it or its tab closes it, and of every port when the worker stops. Whichever end comes first drops
  the lend, and the other does nothing.
- A tab whose stand fails, whose dialer has no certificate or whose lend ended frees the election lock, so the next tab
  tries, and stands again after a wait. The wait starts at 5 s and doubles up to 5 min while attempts fail in a row,
  with no limit on the attempts. Only the end of the tab's link to the worker takes it out of the election for good. A
  tab whose page freezes withdraws from the election, since a frozen tab cannot lend, and stands again once its page
  resumes.
- The worker tells the lender on the lend's port whenever it drops a lend, such as one whose lock it cannot watch. The
  lender then stops, closes the port and frees the election lock, so the next tab lends.
- A suspended page never frees its locks, so the worker also probes its lender on the lender's tab port on each tick.
  The lender answers from the message event, which runs even in a hidden page. A probe still unanswered at the next tick
  drops the lend, and that tick asks another tab for a lend.
- Once the worker held no lend for a whole tick, it asks the next tab it serves in turn on each tick, until a lend
  arrives. A tab that holds the election lock with no lend may be suspended or slow, or may serve a worker that is gone.
- An asked tab that waits for the election lock takes it by force and lends. Every other asked tab ignores the ask, so a
  lost, late or repeated ask is harmless.
- A tab whose election lock another tab takes stops its lend, frees its lender lock and stands again at once.

**Trap:** the worker core may read only the fixed services config. The runtime network config never reaches a worker
that serves every tab. Lint enforces it.

```mermaid
flowchart LR
  host[host page] -- postMessage --> serving
  subgraph frame[protocol iframe]
    serving["transport, accepts the host"] --> stores["shared stores, local wallet"]
    serving -- direct or gateway --> engine --> pool[chain pool]
    pool --> smoldot
    serving -- shared worker --> relay["relay, forwards over its own transport that opens toward the worker"]
    serving -- shared worker --> election["WebRTC election, one tab by Web Lock"] --> lender["lender, the browser dialer"]
  end
  pool --> gateway[WSS gateway]
  relay -- port --> portServing
  lender -- own port --> webRtcRelay
  subgraph worker[SharedWorker]
    portServing["transport per port, accepts the tab"] --> scope[engine scope per port] --> workerPool[chain pool]
    workerPool --> workerSmoldot[smoldot]
    workerSmoldot -- dials WebRTC --> webRtcRelay["WebRTC relay, reset when the lender's lock frees, its port is let go or it goes silent"]
  end
```

## Entry points

- **Iframe page** at `/p/`. Dev server on port 4003, proxied at `/p/` by the host's dev server on the bare host.
- **SharedWorker**, for shared-worker mode.
- **Scripts**, each run with `npm run`:
  - `dev`
  - `build`
  - `build:prod`, which builds, then compresses
  - `typecheck`
  - `lint`
  - `test`
