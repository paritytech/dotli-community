// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it, onTestFinished } from 'vitest';
import type { WebRtcLender } from '@dotli/chains';
import { bindRecordingSentry, recordReports } from '@dotli/metrics/testing';
import { createDeferred } from '@dotli/shared';

import { toLenderLockName, type WebRtcLendHandOver } from '../kit/webRtcLendHandOver.js';
import { acceptWebRtcLends } from './acceptWebRtcLends.js';
import type { ConnectEvent } from './createPortServer.js';

type MessageListener = (event: { readonly data: unknown }) => void;

/** What the relay was asked, in order, with a release naming its lend by the order the lends came in. */
type RelayCall = { kind: 'lend'; certificateSha256: number[] } | { kind: 'release'; lend: number };

describe('acceptWebRtcLends', () => {
  it('As a light client in the SharedWorker, I dial through the tab that hands over its dialer, and stop once its page goes away', async () => {
    // Given a worker that accepts lends, and a tab that hands over its dialer
    const worker = startWorker();
    const tab = worker.connect();
    tab.post({
      kind: 'webrtc-lend',
      lenderId: 'a',
      certificateSha256: new Uint8Array([1, 2]).buffer,
      port: fakePort(),
    });

    // When the tab's page goes away
    await worker.locks.free(toLenderLockName('a'));

    // Then the relay held the lend until then, and the lend counted its start and end
    expect(worker.calls).toEqual([
      { kind: 'lend', certificateSha256: [1, 2] },
      { kind: 'release', lend: 0 },
    ]);
    expect(worker.metrics.counted('webrtc.lend')).toEqual([
      { outcome: 'started', reason: 'handed_over' },
      { outcome: 'ended', reason: 'lender_gone' },
    ]);
  });

  it('As a light client in the SharedWorker, I keep dialing through the newer lender when the page of one it replaced goes away', async () => {
    // Given a lend from one tab replaced by a lend from another
    const worker = startWorker();
    worker.connect().post(handOver('a'));
    worker.connect().post(handOver('b'));

    // When the first lender's page goes away
    await worker.locks.free(toLenderLockName('a'));

    // Then the relay was told to release the replaced lend, which it leaves alone, and the replaced one ended once
    expect(worker.calls).toEqual([
      { kind: 'lend', certificateSha256: [] },
      { kind: 'lend', certificateSha256: [] },
      { kind: 'release', lend: 0 },
    ]);
    expect(worker.metrics.counted('webrtc.lend')).toEqual([
      { outcome: 'started', reason: 'handed_over' },
      { outcome: 'ended', reason: 'replaced' },
      { outcome: 'started', reason: 'handed_over' },
    ]);
  });

  it('As a light client in the SharedWorker, I stop dialing through a tab once the worker lets go of its port, and its page going away later ends nothing more', async () => {
    // Given a tab that handed over its dialer
    const worker = startWorker();
    const tab = worker.connect();
    tab.post(handOver('a'));

    // When the worker lets go of the tab's port, and the tab's page then goes away
    worker.endLendOf(tab.port);
    await worker.locks.free(toLenderLockName('a'));

    // Then the lend was released at the let-go, and ended once
    expect(worker.calls).toEqual([
      { kind: 'lend', certificateSha256: [] },
      { kind: 'release', lend: 0 },
      { kind: 'release', lend: 0 },
    ]);
    expect(worker.metrics.counted('webrtc.lend')).toEqual([
      { outcome: 'started', reason: 'handed_over' },
      { outcome: 'ended', reason: 'port_let_go' },
    ]);
  });

  it('As a light client in the SharedWorker, I keep dialing through the newer lender when the worker lets go of the port of one it replaced', () => {
    // Given a lend from one tab replaced by a lend from another
    const worker = startWorker();
    const replaced = worker.connect();
    replaced.post(handOver('a'));
    worker.connect().post(handOver('b'));

    // When the worker lets go of the first tab's port
    worker.endLendOf(replaced.port);

    // Then the relay leaves the newer lend alone, and only the replaced one ended
    expect(worker.calls).toEqual([
      { kind: 'lend', certificateSha256: [] },
      { kind: 'lend', certificateSha256: [] },
    ]);
    expect(worker.metrics.counted('webrtc.lend')).toEqual([
      { outcome: 'started', reason: 'handed_over' },
      { outcome: 'ended', reason: 'replaced' },
      { outcome: 'started', reason: 'handed_over' },
    ]);
  });

  it('As a light client in the SharedWorker, I dial through a tab that hands over again on a port the worker let go of, and hold nothing of it once its page goes away', async () => {
    // Given a tab whose port the worker let go of, which then hands over its dialer again as it thaws
    const worker = startWorker();
    const tab = worker.connect();
    tab.post(handOver('a'));
    worker.endLendOf(tab.port);
    tab.post(handOver('b'));

    // When the tab's page goes away, and the worker lets go of its port again
    await worker.locks.free(toLenderLockName('b'));
    worker.endLendOf(tab.port);

    // Then the second lend ended with the page, and the later let-go found no lend to release
    expect(worker.calls).toEqual([
      { kind: 'lend', certificateSha256: [] },
      { kind: 'release', lend: 0 },
      { kind: 'lend', certificateSha256: [] },
      { kind: 'release', lend: 1 },
    ]);
    expect(worker.metrics.counted('webrtc.lend')).toEqual([
      { outcome: 'started', reason: 'handed_over' },
      { outcome: 'ended', reason: 'port_let_go' },
      { outcome: 'started', reason: 'handed_over' },
      { outcome: 'ended', reason: 'lender_gone' },
    ]);
  });

  it('As a SharedWorker, I let go of the port of a tab that lent nothing and the lend of another tab holds', () => {
    // Given a tab that lends, and a tab that never handed anything over
    const worker = startWorker();
    worker.connect().post(handOver('a'));
    const idle = worker.connect();

    // When the worker lets go of the idle tab's port
    worker.endLendOf(idle.port);

    // Then the lend was not released
    expect(worker.calls).toEqual([{ kind: 'lend', certificateSha256: [] }]);
  });

  it('As a SharedWorker, I ignore what else a tab posts on its port', () => {
    // Given a worker that accepts lends
    const worker = startWorker();
    const tab = worker.connect();

    // When the tab posts a transport frame and an object of another kind
    tab.post(new ArrayBuffer(4));
    tab.post({ kind: 'other' });

    // Then nothing is lent
    expect(worker.calls).toEqual([]);
  });

  it('As a SharedWorker that was disposed, I take no lend from a tab connected before or after', () => {
    // Given a tab connected to a worker that accepts lends
    const worker = startWorker();
    const earlier = worker.connect();

    // When the worker is disposed, and each tab then hands over its dialer
    worker.dispose();
    earlier.post(handOver('a'));
    worker.connect().post(handOver('b'));

    // Then nothing is lent
    expect(worker.calls).toEqual([]);
  });

  it('As a dotli operator, I see a lender lock that cannot be watched reported and counted, and the lend released', async () => {
    // Given a worker whose lock requests fail
    const failure = new DOMException('denied', 'SecurityError');
    const worker = startWorker({ lockFailure: failure });
    const reports = recordReports({ onFinished: onTestFinished });

    // When a tab hands over its dialer
    worker.connect().post(handOver('a'));
    await worker.locks.settled();

    // Then the failure is reported under the lend's count, and the lend is released
    expect(reports.exceptions).toMatchObject([{ step: 'lender_lock', error: failure }]);
    expect(worker.metrics.counted('webrtc.lend')).toEqual([
      { outcome: 'started', reason: 'handed_over' },
      { outcome: 'error', reason: 'lender_lock' },
    ]);
    expect(worker.calls).toEqual([
      { kind: 'lend', certificateSha256: [] },
      { kind: 'release', lend: 0 },
    ]);
  });
});

type StartWorkerParams = {
  /** What every lock request rejects with. Unset, each is granted once its holder frees it. */
  lockFailure?: Error;
};

function startWorker({ lockFailure }: StartWorkerParams = {}) {
  const connectListeners = new Set<(event: ConnectEvent) => void>();
  const calls: RelayCall[] = [];
  const locks = createFakeLocks(lockFailure);
  const metrics = bindRecordingSentry({ onFinished: onTestFinished });
  let lends = 0;
  let current: number | null = null;

  const { dispose, endLendOf } = acceptWebRtcLends({
    scope: {
      addEventListener: (_type, listener) => {
        connectListeners.add(listener);
      },
      removeEventListener: (_type, listener) => {
        connectListeners.delete(listener);
      },
    },
    relay: {
      lend: ({ certificateSha256 }: WebRtcLender) => {
        calls.push({ kind: 'lend', certificateSha256: [...certificateSha256] });
        const lend = lends;
        lends += 1;
        const replaced = current !== null;
        current = lend;
        return {
          replaced,
          release: () => {
            calls.push({ kind: 'release', lend });
            const ended = current === lend;
            if (ended) {
              current = null;
            }
            return ended;
          },
        };
      },
    },
    locks: locks.manager,
  });

  return {
    calls,
    locks,
    metrics,
    dispose,
    endLendOf,
    /** Connects a tab, and returns its worker port and how it posts on it. */
    connect() {
      const listeners = new Set<MessageListener>();
      const port = {
        addEventListener: (_type: string, listener: MessageListener, options?: { signal?: AbortSignal }) => {
          listeners.add(listener);
          options?.signal?.addEventListener('abort', () => listeners.delete(listener));
        },
        removeEventListener: (_type: string, listener: MessageListener) => {
          listeners.delete(listener);
        },
        postMessage: () => undefined,
        start: () => undefined,
        close: () => undefined,
      };
      for (const listener of connectListeners) {
        listener({ ports: [port] });
      }
      return {
        port,
        post(data: unknown) {
          for (const listener of listeners) {
            listener({ data });
          }
        },
      };
    },
  };
}

/** Web Locks where each lender's lock is held by its page until the test frees it. */
function createFakeLocks(failure: Error | undefined) {
  const held = new Map<string, { page: ReturnType<typeof createDeferred<undefined>>; granted: Promise<unknown> }>();
  const failed: Promise<unknown>[] = [];

  const manager = {
    request: ((name: string, callback: () => unknown) => {
      if (failure !== undefined) {
        const rejected = Promise.reject(failure);
        failed.push(rejected.catch(() => undefined));
        return rejected;
      }
      const page = createDeferred<undefined>();
      const granted = page.promise.then(callback);
      held.set(name, { page, granted });
      return granted;
    }) as LockManager['request'],
  };

  return {
    manager,
    /** Frees `name` as its holder's page goes away, and waits for the grant to run. */
    async free(name: string) {
      const lock = held.get(name);
      lock?.page.resolve(undefined);
      await lock?.granted;
    },
    /** Waits for every failed request to be heard. */
    async settled() {
      await Promise.all(failed);
    },
  };
}

function handOver(lenderId: string): WebRtcLendHandOver {
  return { kind: 'webrtc-lend', lenderId, certificateSha256: new ArrayBuffer(0), port: fakePort() };
}

function fakePort(): WebRtcLender['port'] {
  return {
    postMessage: () => undefined,
    addEventListener: () => undefined,
    start: () => undefined,
    close: () => undefined,
  };
}
