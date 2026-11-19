# A hand-over the port's transport cannot carry

A page already talks to a worker, such as a SharedWorker, over a port that a request and subscription transport owns.
The transport's port provider accepts only its own byte frames and ignores any other message data. The page now needs to
hand the worker something the transport cannot carry, such as a second, dedicated `MessagePort` with a small header. The
question is whether to send it on the existing port, open a second connection to the worker, or teach the transport to
carry transferables.

## How to resolve

1. Post the hand-over as one plain object message on the existing port, with the transferable in the transfer list.
2. Give the object a `kind` field that names the message, so a reader recognises it by that tag.
3. On the worker side, attach a second `message` listener to each connected port that reads only objects with that
   `kind` and ignores everything else.
4. Leave the transport untouched. Add no transport capability or schema method for the hand-over, and open no second
   connection that the worker's `connect` handling would have to tell apart.

The owner chose this without stating a reason. It keeps the transport and the worker's connect handling as they are,
and the `kind` tag makes the side message unambiguous on a port that carries other data.

## Example

```ts
// Page: the side message travels on the port the transport already uses.
const { port1, port2 } = new MessageChannel();
worker.port.postMessage({ kind: 'lend-channel', id, hash }, [port2]);
```

```ts
// Worker: a second listener beside the transport, reading only its own kind.
port.addEventListener('message', (event) => {
  const data: unknown = event.data;
  if (!isLendChannel(data)) return;
  const [channel] = event.ports;
  acceptChannel(data.id, data.hash, channel);
});
```

Not this:

```ts
// A second connection the connect handler must classify.
const lender = new SharedWorker(url);
lender.port.postMessage({ id, hash }, [port2]);

// Or a transport method that carries a transferable.
client.request('handOverPort', { id, hash, port: port2 });
```

## Cases

- A tab hands a SharedWorker a dedicated port plus an id and a 32-byte hash, beside the byte-framed transport that
  already serves the tab. It went as a tagged object on the existing port, read by a second listener. (branch
  dotli_leader_tab, docs/_plans/webrtc-lender-tab-phase3-design.md)

Status: active
