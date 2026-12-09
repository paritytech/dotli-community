# A call throws inside an object that reports outcomes through events

A developer builds or hardens an object whose methods return at once and report what happens through callbacks or events
for each unit of work, such as a connection, one of them saying that unit ended. A method calls something that can throw
synchronously, such as a browser API. The object has more than one caller: one calls it directly and may already catch a
throw, another runs it for a remote side, such as a receiver in another JS context that runs call messages from a port
and posts the events back, and catches nothing. The question is who catches the throw. The object may catch its own
throws. Each caller may wrap the calls it makes. Or both may.

## How to resolve

1. Catch the throw inside the object's method that made the call.
2. End the unit of work the call belonged to, and report that end through the unit's own events, as any other end is
   reported.
3. Report the error through the object's reporter.
4. Leave the callers as they are. Neither the direct caller nor the remote-side runner wraps the calls for this.

The owner chose this without stating a reason. It keeps the object's promise, that outcomes arrive as events and the
method never throws, inside the object, so every caller gets it, including one that forgets to catch. It applies the
AGENTS.md rule that a guarantee belongs to the object, not to a wrapper every caller must remember.

## Example

```ts
function open(id: LinkId, events: LinkEvents) {
  try {
    links.set(id, startNativeLink(id)); // a browser API that may throw
  } catch (error) {
    links.delete(id);
    events.onReset(id);
    report.defect('open', error);
  }
}
```

Not this, a catch at each caller:

```ts
// in the remote-side runner
try {
  linker[message.method](...message.args);
} catch {
  port.postMessage({ type: 'reset', id: message.id });
}
```

## Cases

- A package's WebRTC dialer, used directly by a host library whose adapter resets the connection on a throw, and
  through a relay whose receiver in another JS context catches nothing, was offered: the dialer catches its own browser
  throws, the receiver wraps each call, or both. The owner chose that the dialer catches, ends the connection, reports
  the reset through its events and reports the error. (docs/\_plans/webrtc-lend-hardening-design.md, branch
  dotli_leader_tab)

Status: active
