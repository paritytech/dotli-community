// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The worker holds a Web Lock named for its own instance for as long as it lives, and tells each tab the name. The
// browser frees a dead worker's locks, so a tab that waits on the name is granted it once the worker is gone, even when
// the worker died without a word.

import { createReporter } from '@dotli/metrics';

import { toWorkerLifetimeLock, type WorkerLifetimeLock } from '../kit/workerLifetimeLock.js';
import { workerLifetimeLockMetric } from '../kit/workerLifetimeLockMetric.js';
import { WORKER_LOG_TAG } from './workerLogTag.js';

const report = createReporter({ flow: 'protocol' });

/** A tab's worker port, on which the worker names its lifetime lock. A `MessagePort` is one. */
type TabPort = { postMessage(message: WorkerLifetimeLock): void };

/** A tab that connects to the worker, with its port first. */
type TabConnectEvent = { readonly ports: readonly TabPort[] };

type Params = {
  /** The worker global, which hands the worker each tab's port. */
  scope: { addEventListener(type: 'connect', listener: (event: TabConnectEvent) => void): void };
  /** Grants the worker its lifetime lock. */
  locks: Pick<LockManager, 'request'>;
  /** Makes the id of this worker instance, which names its lock. */
  createId: () => string;
};

/**
 * Holds the worker's lifetime lock until the worker ends, and names it to each tab that connects, once the lock is
 * held. A tab that connects before then hears the name at the grant, since a tab that waited on the name earlier would
 * be granted it while the worker lives. A lock the worker cannot take is reported, and then no tab hears a name.
 */
export function holdLifetimeLock({ scope, locks, createId }: Params): void {
  const lock = toWorkerLifetimeLock(createId());
  const held = new Promise<boolean>(resolve => {
    locks
      .request(lock.name, () => {
        resolve(true);
        // Never settles, so the lock frees only as the worker ends.
        return new Promise<never>(() => undefined);
      })
      .catch((error: unknown) => {
        // Settles the wait, so each tab's reaction runs and lets go of its port.
        resolve(false);
        report.defect(error, {
          step: 'lifetime_lock',
          metric: workerLifetimeLockMetric,
          message: `${WORKER_LOG_TAG} Could not take the worker's lifetime lock`,
        });
      });
  });

  scope.addEventListener('connect', ({ ports }) => {
    const tabPort = ports[0];
    if (tabPort === undefined) {
      return;
    }
    void held.then(isHeld => {
      if (isHeld) {
        tabPort.postMessage(lock);
      }
    });
  });
}
