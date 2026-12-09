// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it, onTestFinished } from 'vitest';
import { bindRecordingSentry, recordReports } from '@dotli/metrics/testing';
import { createDeferred } from '@dotli/shared';

import { isWorkerLifetimeLock } from '../kit/workerLifetimeLock.js';
import { holdLifetimeLock } from './holdLifetimeLock.js';

type ConnectListener = Parameters<Parameters<typeof holdLifetimeLock>[0]['scope']['addEventListener']>[1];

describe('holdLifetimeLock', () => {
  it('As a tab of the SharedWorker, I hear the name of the lock the worker holds only once it holds it, and the worker keeps holding it', async () => {
    // Given a worker whose lifetime lock is not granted yet, and a tab that connects meanwhile
    const worker = startWorker();
    const early = worker.connect('early');

    // When the lock is granted, and another tab connects after
    worker.locks.grant();
    const late = worker.connect('late');
    await Promise.all([early.heard, late.heard]);

    // Then each tab heard the lock's name after the grant, and the lock is still held
    const name = 'dotli-protocol-worker-lifetime:worker-1';
    expect(worker.log).toEqual([`granted ${name}`, `early ${name}`, `late ${name}`]);
    expect(worker.locks.released()).toBe(false);
  });

  it('As a tab of the SharedWorker, I hear no lock name when the worker cannot take its lifetime lock, and the failure is reported', async () => {
    // Given a worker whose lock request fails
    const failure = new Error('locks unavailable');
    const reports = recordReports({ onFinished: onTestFinished });
    const worker = startWorker({ lockFailure: failure });

    // When a tab connects, and the failure is heard
    worker.connect('tab');
    await worker.locks.settled();

    // Then no tab heard a name, and the failure was reported and counted
    expect(worker.log).toEqual([]);
    expect(reports.exceptions).toMatchObject([{ step: 'lifetime_lock', error: failure }]);
    expect(worker.metrics.counted('protocol.worker_lifetime_lock')).toEqual([{ outcome: 'error', reason: 'Error' }]);
  });
});

type StartWorkerParams = { lockFailure?: Error };

function startWorker({ lockFailure }: StartWorkerParams = {}) {
  const connectListeners = new Set<ConnectListener>();
  /** What happened, in order: the grant and each tab hearing a name. */
  const log: string[] = [];
  const locks = createFakeLocks(log, lockFailure);
  const metrics = bindRecordingSentry({ onFinished: onTestFinished });

  holdLifetimeLock({
    scope: {
      addEventListener: (_type, listener) => {
        connectListeners.add(listener);
      },
    },
    locks: locks.manager,
    createId: () => 'worker-1',
  });

  return {
    log,
    locks,
    metrics,
    /** Connects the tab `name`, and returns when it hears a lock name. */
    connect(name: string) {
      const heard = createDeferred<undefined>();
      const port = {
        postMessage: (data: unknown) => {
          if (isWorkerLifetimeLock(data)) {
            log.push(`${name} ${data.name}`);
            heard.resolve(undefined);
          }
        },
      };
      for (const listener of connectListeners) {
        listener({ ports: [port] });
      }
      return { heard: heard.promise };
    },
  };
}

/** Web Locks with one lock, granted when the test says so. */
function createFakeLocks(log: string[], failure: Error | undefined) {
  let pending: { name: string; callback: () => unknown } | null = null;
  let released = false;
  const failed: Promise<unknown>[] = [];

  const manager = {
    request: ((name: string, callback: () => unknown) => {
      if (failure !== undefined) {
        const rejected = Promise.reject(failure);
        failed.push(rejected.catch(() => undefined));
        return rejected;
      }
      pending = { name, callback };
      return new Promise(() => undefined);
    }) as LockManager['request'],
  };

  return {
    manager,
    /** Grants the requested lock, and watches whether its holder lets it go. */
    grant() {
      if (pending === null) {
        throw new Error('No lock was requested');
      }
      log.push(`granted ${pending.name}`);
      void Promise.resolve(pending.callback()).finally(() => {
        released = true;
      });
    },
    /** Whether the holder let the lock go. */
    released: () => released,
    /** Waits for every failed request to be heard. */
    async settled() {
      await Promise.all(failed);
    },
  };
}
