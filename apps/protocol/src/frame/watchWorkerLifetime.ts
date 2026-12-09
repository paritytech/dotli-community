// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The tab learns that its SharedWorker is gone, even when it died without a word. The worker names the Web Lock it holds
// for its whole life on the tab's port, and the browser grants the tab that lock only once the worker's own is freed.

import { createReporter } from '@dotli/metrics';

import { isWorkerLifetimeLock } from '../kit/workerLifetimeLock.js';
import { workerLifetimeLockMetric } from '../kit/workerLifetimeLockMetric.js';
import { FRAME_LOG_TAG } from '../kit/frameLogTag.js';

const report = createReporter({ flow: 'protocol' });

type Params = {
  /** The tab's port to the worker, which the worker names its lifetime lock on. */
  workerPort: {
    addEventListener(
      type: 'message',
      listener: (event: MessageEvent<unknown>) => void,
      options: AddEventListenerOptions,
    ): void;
  };
  /** Grants the tab the worker's lifetime lock once the worker is gone. */
  locks: Pick<LockManager, 'request'>;
  /** Hears that the worker is gone, at most once. */
  onWorkerGone: () => void;
};

/**
 * Waits on the lifetime lock the worker names on `workerPort`, and calls `onWorkerGone` once it is granted. The
 * listener ends after the first name. The lock is released as soon as `onWorkerGone` returns. A wait the browser refuses is reported, and
 * then the tab never hears that the worker is gone. It watches as long as the page lives.
 */
export function watchWorkerLifetime({ workerPort, locks, onWorkerGone }: Params): void {
  const listening = new AbortController();
  workerPort.addEventListener(
    'message',
    ({ data }) => {
      if (!isWorkerLifetimeLock(data)) {
        return;
      }
      listening.abort();
      // The callback returns at once, so the lock frees as soon as it is granted.
      locks.request(data.name, onWorkerGone).catch((error: unknown) => {
        report.defect(error, {
          step: 'lifetime_lock_watch',
          metric: workerLifetimeLockMetric,
          message: `${FRAME_LOG_TAG} Could not wait on the worker's lifetime lock`,
        });
      });
    },
    { signal: listening.signal },
  );
}
