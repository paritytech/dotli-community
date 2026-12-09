# One end of a dedicated port ends the link on its own

Two JS contexts, such as a tab and a worker, share a dedicated `MessagePort` for one link, such as a capability the tab
lends the worker. The other end holds something while the link lives, such as a lock that keeps other tabs from taking
the role. Now the end that does not hold it must end the link on its own, for example because it can no longer watch
the other side's liveness. `MessagePort` has no reliable close event on the target browsers, so closing one end tells
the other nothing. The question is how the other end learns, so it lets go of what it holds.

## How to resolve

1. Add a `kind`-tagged end message to the port's message union.
2. The end that ends the link posts the end message whenever it ends the link, and drops its own state for the link.
   It does not close the port.
3. The other end handles the end message: it stops its side of the link, closes the port and releases what it held,
   such as its role lock, so the next candidate can take over.
4. Do not keep a link the ending side can no longer watch just to avoid the message. Do not close right after posting
   and rely on the message arriving first, unless the other end has a second signal (see Not when).

The owner chose this without stating a reason. The option carried it as the way the failure reaches the side that holds
the lock, so the system recovers instead of leaving that side holding a role no one uses.

## Example

```ts
type LinkMessage = { kind: 'open'; id: number } | { kind: 'end' };

// Borrowing side: tells the holder, keeps the port open for it to close.
function endLink(link: Link): void {
  link.port.postMessage({ kind: 'end' } satisfies LinkMessage);
  links.delete(link.id);
}

// Holding side: on `end`, it closes the port and frees its lock.
port.addEventListener('message', (event: MessageEvent<LinkMessage>) => {
  if (event.data.kind !== 'end') return;
  stopLending();
  port.close();
  linkEnded.resolve(); // the lock callback returns, so the lock is released
});
```

Not this:

```ts
// The holder never learns, so it keeps its lock and no one else can take the role.
function endLink(link: Link): void {
  link.port.close();
  links.delete(link.id);
}
```

## Not when

The other end learns of the end without the message, such as by watching a lock the ending end releases. Then the
message only makes the reset prompt, so the ending end posts it and closes the port at once, with a comment that the post
may be lost and the second signal covers that. The owner chose this over keeping the port open for the other end's
reply.

```ts
// Lock-holding side ends the session itself.
function endSession(): void {
  port.postMessage({ kind: 'reset' } satisfies LinkMessage);
  // The post may be lost on close. The worker also watches our lock and resets pending calls once it is released.
  port.close();
  sessionEnded.resolve(); // releases the lock
}
```

## Cases

- A SharedWorker that borrows a tab's WebRTC dialer over a dedicated port fails to watch the tab's lock. It posts an
  `end` on the lend port and drops the lend. The tab stops lending, closes the port and releases its election lock so
  the next tab tries. (branch dotli_leader_tab, docs/_reviews/webrtc-lender-tab-phase3-review.md finding B1,
  docs/_plans/webrtc-lender-tab-phase3-design.md)
- The tab that holds the session's Web Lock ends the session itself and posts a last reset. The worker watches that
  lock and resets every pending call once it is released, so the tab closes the port at once and comments why, instead
  of waiting for the worker's `end`. (branch lrubasze/webrtc-lender-tab,
  docs/_plans/webrtc-lend-review-fixes-design.md)

Status: active
