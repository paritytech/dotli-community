// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// How the SharedWorker tells a tab the name of the Web Lock it holds for its whole life. The message travels on the
// tab's worker port beside the transport's byte frames, so only its `kind` tells it apart. Both ends ship in one build,
// so it has no version field and the tab trusts its shape.

/** The tag that picks the worker's lifetime lock out of what else the tab's worker port carries. */
const KIND = 'worker-lifetime-lock';

/** Names the lock a worker holds while it lives. */
const LOCK_PREFIX = 'dotli-protocol-worker-lifetime';

/** The name of the lock the worker holds while it lives, which a tab is granted only once the worker is gone. */
export type WorkerLifetimeLock = { kind: typeof KIND; name: string };

/** The lifetime lock of the worker instance `workerId`, unique to it since Web Locks are shared by the whole origin. */
export function toWorkerLifetimeLock(workerId: string): WorkerLifetimeLock {
  return { kind: KIND, name: `${LOCK_PREFIX}:${workerId}` };
}

/** Whether `data`, a message from the tab's worker port, names the worker's lifetime lock. */
export function isWorkerLifetimeLock(data: unknown): data is WorkerLifetimeLock {
  return typeof data === 'object' && data !== null && 'kind' in data && data.kind === KIND;
}
