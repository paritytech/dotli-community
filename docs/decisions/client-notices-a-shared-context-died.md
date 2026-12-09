# A client must notice that the shared context it links to died

Several clients, such as tabs or their iframes, link to one long-lived shared context, such as a SharedWorker. The
shared context can die without sending anything, and a client that keeps using it hangs. A recovery already exists once
a client notices, such as failing the client's boot so the layer above rebuilds it with a fresh shared context. The
question is how the client notices the death:

- a lock the shared context holds for its lifetime, which the client waits on
- the shared context's periodic beats, with a run of missed beats read as death
- the port's `close` event

## How to resolve

1. The shared context takes a Web Lock under a name unique to its own instance and holds it for its whole life.
2. On each client's connect, it tells the client that name in a `kind`-tagged message beside the transport, as
   [hand-over-beside-a-port-transport](hand-over-beside-a-port-transport.md) does.
3. The client requests the same lock name. The grant means the shared context is gone.
4. On the grant, the client hands off to the existing recovery, such as failing its boot, and releases the lock at once.
5. Do not read death from missed beats on a client timer, and do not rely on the port's `close` event alone.

The owner chose this without stating a reason. The option carried it as the signal the browser itself gives when the
context ends, where a timer in a hidden, throttled client can misfire, a busy shared context can look dead, and the
`close` event fires only in some engines. A measurement in Chromium showed the client's lock granted within a few
milliseconds of the worker being closed.

## Example

```ts
// Shared context: holds its own lock for life and names it to each client.
const lockName = `shared-alive-${crypto.randomUUID()}`;
void navigator.locks.request(lockName, () => new Promise<never>(() => {}));

onConnect(port => {
  port.postMessage({ kind: 'alive-lock', name: lockName });
});
```

```ts
// Client: the grant means the shared context is gone.
port.addEventListener('message', event => {
  if (!isAliveLock(event.data)) return;
  void navigator.locks.request(event.data.name, () => {
    failBoot(new Error('shared context ended'));
  });
});
```

Not this:

```ts
// A missed-beat count on a timer a hidden tab throttles, and a busy context looks dead.
setInterval(() => {
  if (++missedBeats >= MAX_MISSED) failBoot(new Error('shared context silent'));
}, BEAT_MS);
```

## Cases

- Tabs' iframes link to one protocol SharedWorker that can die silently. The worker holds a Web Lock named for its own
  instance for its lifetime and sends each tab the name on connect, as a tagged message beside the transport. The tab
  requests the same name, and the grant fails the iframe's boot so the host's existing rebuild starts a fresh worker.
  Chosen over a count of missed 20 s beats and over the port's `close` event.
  (docs/\_plans/webrtc-lend-steal-retry-design.md, branch lrubasze/webrtc-lender-tab, PR paritytech/dotli-community#546)

Status: active
