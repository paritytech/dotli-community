# Messages between two contexts that always ship in one build

A developer adds plain-object messages on a dedicated `MessagePort` between two JS contexts, such as a page and a worker
it started. Both ends always come from the same build, for example because the worker's script URL is content-hashed, so
a page can never talk to a worker from another release. The style guide asks every message that crosses a worker
boundary for a versioned format with a validator, because the two sides ship and update separately. The question is
whether these messages need a version field and a validate function, and what happens to one that fails the check.

## How to resolve

1. Confirm that both ends can only ever load from one build. A content-hashed script URL, or one bundle that holds both
   ends, settles it.
2. Type the messages as a union and give each a `kind` tag that names it.
3. Let the receiver switch on `kind` and trust the shape. Add no version field, no validate function and no count for a
   malformed message.

The owner chose types and a `kind` tag over a versioned, validated format. The reason the option carried is that both
ends ship in one build, so the style guide's reason for a versioned format, two sides that update separately, does not
hold.

## Example

```ts
type LenderMessage =
  | { kind: 'open'; id: number; address: string }
  | { kind: 'close'; id: number };

port.onmessage = (event: MessageEvent<LenderMessage>) => {
  const message = event.data;
  switch (message.kind) {
    case 'open':
      openPeer(message.id, message.address);
      break;
    case 'close':
      closePeer(message.id);
      break;
  }
};
```

Not this, for a port whose ends share one build:

```ts
const openV1 = object({ version: literal(1), kind: literal('open'), id: number(), address: string() });
port.onmessage = (event) => {
  const result = openV1.safeParse(event.data);
  if (!result.ok) return report.defect(result.error);
  // ...
};
```

## Cases

- A worker and a page exchange small `kind`-tagged objects over a channel the page handed to the worker, and the
  worker's script URL is content-hashed. Types and a `kind` tag only, no version or validator. (branch
  dotli_leader_tab, docs/_plans/webrtc-lender-tab-phase3-design.md)

Status: active
