// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it, onTestFinished } from 'vitest';
import { bindRecordingSentry, recordReports } from '@dotli/metrics/testing';

import { toWorkerLifetimeLock } from '../kit/workerLifetimeLock.js';
import { watchWorkerLifetime } from './watchWorkerLifetime.js';

const LOCK = toWorkerLifetimeLock('worker-1');

describe('watchWorkerLifetime', () => {
  it('As a tab whose worker named its lifetime lock, I hear the worker is gone once the lock is granted, and let the lock go at once', async () => {
    // Given a tab that heard the worker's lock name, with the worker still alive
    const tab = startTab();
    tab.deliver(LOCK);
    expect(tab.log).toEqual([]);

    // When the worker dies and the tab is granted the lock
    const held = tab.locks.grant();

    // Then the tab heard the worker is gone, and its hold already ended
    expect(tab.log).toEqual(['gone']);
    await expect(held).resolves.toBeUndefined();
  });

  it('As a tab whose worker names its lifetime lock again, I wait on the first name only', () => {
    // Given a tab that heard the worker's lock name
    const tab = startTab();
    tab.deliver(LOCK);

    // When the port names a lock again
    tab.deliver(toWorkerLifetimeLock('worker-2'));

    // Then the tab waits on the first name alone
    expect(tab.locks.requested).toEqual([LOCK.name]);
  });

  it('As a tab whose browser refuses the wait on the lifetime lock, I never hear the worker is gone, and the failure is reported', async () => {
    // Given a tab whose lock requests fail
    const failure = new Error('locks unavailable');
    const reports = recordReports({ onFinished: onTestFinished });
    const tab = startTab({ lockFailure: failure });

    // When the worker names its lock, and the failure is heard
    tab.deliver(LOCK);
    await tab.locks.settled();

    // Then the tab heard nothing, and the failure was reported and counted
    expect(tab.log).toEqual([]);
    expect(reports.exceptions).toMatchObject([{ step: 'lifetime_lock_watch', error: failure }]);
    expect(tab.metrics.counted('protocol.worker_lifetime_lock')).toEqual([{ outcome: 'error', reason: 'Error' }]);
  });
});

type StartTabParams = { lockFailure?: Error };

function startTab({ lockFailure }: StartTabParams = {}) {
  const port = new EventTarget();
  /** What the tab heard of the worker's death. */
  const log: string[] = [];
  const locks = createFakeLocks(lockFailure);
  const metrics = bindRecordingSentry({ onFinished: onTestFinished });

  watchWorkerLifetime({
    workerPort: {
      addEventListener: (type, listener, options) => {
        port.addEventListener(
          type,
          event => {
            if (event instanceof MessageEvent) {
              listener(event);
            }
          },
          options,
        );
      },
    },
    locks: locks.manager,
    onWorkerGone: () => {
      log.push('gone');
    },
  });

  return {
    log,
    locks,
    metrics,
    /** Delivers `data` on the tab's worker port, as the worker posted it. */
    deliver(data: unknown) {
      port.dispatchEvent(new MessageEvent('message', { data }));
    },
  };
}

/** Web Locks that grant the first request when the test says so. */
function createFakeLocks(failure: Error | undefined) {
  const requested: string[] = [];
  let pending: (() => unknown) | null = null;
  const failed: Promise<unknown>[] = [];

  const manager = {
    request: ((name: string, callback: () => unknown) => {
      requested.push(name);
      if (failure !== undefined) {
        const rejected = Promise.reject(failure);
        failed.push(rejected.catch(() => undefined));
        return rejected;
      }
      pending ??= callback;
      return new Promise(() => undefined);
    }) as LockManager['request'],
  };

  return {
    manager,
    requested,
    /** Grants the first requested lock, and returns what its holder holds it for. */
    grant() {
      if (pending === null) {
        throw new Error('No lock was requested');
      }
      return Promise.resolve(pending());
    },
    /** Waits for every failed request to be heard. */
    async settled() {
      await Promise.all(failed);
    },
  };
}
