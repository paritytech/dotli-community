# A client's attempt at an optional role fails

A developer builds a client that takes on an optional role, such as lending a capability to a shared context, while
another path keeps the feature working without it. An attempt at the role can fail in many ways: a lazy chunk that does
not load, a missing prerequisite, the other side ending the role, or any other failure. Today a failed attempt takes the
client out of the role for good. The question is how long the client keeps trying:

- without limit, with a growing delay
- without limit for failures judged transient, leaving for good on one judged permanent
- a fixed number of times, then leaving for good

## How to resolve

1. Never leave the role for good after a failed attempt. Try again for as long as the client lives.
2. Space the attempts with a growing delay that starts short and stops growing at a cap. The start and the cap are
   settings of the change, not part of the rule.
3. Run the attempts and their delay through `createAsyncTaskPool`, not a hand-rolled retry timer.
4. Treat every failure alike. Do not sort failures into transient and permanent, and do not count attempts toward a
   limit.
5. Report each failed attempt as the failure it is, so the retries stay visible.

The owner chose unlimited retries with a capped growing delay without stating more of a reason. The role is best effort
and another path keeps the feature working, so a client that keeps trying costs little and recovers on its own once the
cause passes, with no failure classification to keep right.

## Example

```ts
const tasks = createAsyncTaskPool({
  retryCount: Infinity,
  retryDelay: (retry) => Math.min(BASE_MS * 2 ** retry, CAP_MS),
});

function standForRole(): void {
  // takeRole rejects on any failure, so the pool tries again after its delay
  void tasks.call(() => takeRole(), { pool: 'role' });
}
```

Not this:

```ts
try {
  await takeRole();
} catch (error) {
  if (isPermanent(error) || ++failures > MAX_FAILURES) leaveRoleForGood();
}
```

## Cases

- A tab that stands in a lock election to lend a WebRTC dialer to a SharedWorker left the election for good on any
  failed stand, such as a chunk load failure, no certificate or a lend the worker ended. WebSocket keeps sync working.
  The owner chose to retry without limit, 5 s doubling to a 5 min cap, through the task pool, over leaving on a failure
  judged permanent and over a fixed attempt count. (docs/\_plans/webrtc-lend-steal-retry-design.md, branch
  lrubasze/webrtc-lender-tab, PR paritytech/dotli-community#546)

Related: [optional-chunk-fails-after-the-page-is-ready](optional-chunk-fails-after-the-page-is-ready.md) has the feature
own its chunk's load failure, and this rule decides that the feature then tries the role again.

Status: active
