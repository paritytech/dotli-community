// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it, onTestFinished } from 'vitest';
import type { WebRtcLender } from '@dotli/chains';
import { bindRecordingSentry, recordReports } from '@dotli/metrics/testing';
import { createDeferred } from '@dotli/shared';

import {
  isWebRtcLendAsk,
  isWebRtcLendProbe,
  toLenderLockName,
  WEBRTC_LEND_PROBE_ANSWER,
  type WebRtcLendHandOver,
} from '../kit/webRtcLendHandOver.js';
import { createTestTicker } from '../telemetry/createIntervalTicker.fake.js';
import { acceptWebRtcLends } from './acceptWebRtcLends.js';

type MessageListener = (event: { readonly data: unknown }) => void;

type ConnectListener = Parameters<Parameters<typeof acceptWebRtcLends>[0]['scope']['addEventListener']>[1];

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

  it('As a SharedWorker that was disposed, I take no lend from a tab connected before or after, and ask none for one', () => {
    // Given a tab connected to a worker that accepts lends
    const worker = startWorker();
    const earlier = worker.connect('a');

    // When the worker is disposed, each tab then hands over its dialer, and a tick passes
    worker.dispose();
    earlier.post(handOver('a'));
    worker.connect('b').post(handOver('b'));
    worker.tick();

    // Then nothing is lent, and no tab is asked
    expect(worker.calls).toEqual([]);
    expect(worker.asks).toEqual([]);
  });

  it('As a SharedWorker with no lend, I ask the tabs I serve for one once a whole tick passed, the next in turn on each tick', () => {
    // Given two tabs that lend nothing
    const worker = startWorker();
    worker.connect('a');
    worker.connect('b');

    // When four ticks pass since the worker started
    worker.tick();
    worker.tick();
    worker.tick();
    worker.tick();

    // Then the first tick asked no tab, and each tick after it asked the next tab
    expect(worker.asks).toEqual(['a@2', 'b@3', 'a@4']);
  });

  it('As a SharedWorker, I ask for no lend on a tick while one is held or after one ended since the tick before, and ask on the tick after', async () => {
    // Given a tab that lends
    const worker = startWorker();
    worker.connect('a').post(handOver('a'));

    // When a tick passes with the lend held, its lender's page then goes away, and two more ticks pass
    worker.tick();
    await worker.locks.free(toLenderLockName('a'));
    worker.tick();
    worker.tick();

    // Then only the tick after a full interval with no lend asked
    expect(worker.asks).toEqual(['a@3']);
  });

  it('As a SharedWorker, I no longer ask a tab whose port I let go of', () => {
    // Given two tabs that lend nothing, and the worker let go of the first one's port
    const worker = startWorker();
    const gone = worker.connect('a');
    worker.connect('b');
    worker.endLendOf(gone.port);

    // When three ticks pass
    worker.tick();
    worker.tick();
    worker.tick();

    // Then only the tab still served was asked
    expect(worker.asks).toEqual(['b@2', 'b@3']);
  });

  it('As a SharedWorker, I probe my lender on each tick and keep its lend while it answers', () => {
    // Given a tab that lends
    const worker = startWorker();
    const tab = worker.connect('a');
    tab.post(handOver('a'));

    // When three ticks pass, and the tab answers each probe before the next tick
    for (let tick = 0; tick < 3; tick += 1) {
      worker.tick();
      tab.post(WEBRTC_LEND_PROBE_ANSWER);
    }

    // Then each tick probed the lender, and the lend holds
    expect(worker.probes).toEqual(['a@1', 'a@2', 'a@3']);
    expect(worker.calls).toEqual([{ kind: 'lend', certificateSha256: [] }]);
  });

  it('As a SharedWorker whose lender leaves a probe unanswered until the next tick, I end its lend and ask another tab on that tick', () => {
    // Given a tab that lends, and another tab that lends nothing
    const worker = startWorker();
    worker.connect('a').post(handOver('a'));
    worker.connect('b');

    // When a tick probes the lender, which never answers, and the next tick passes
    worker.tick();
    worker.tick();

    // Then the lend ended as its lender went silent, and the other tab was asked at once
    expect(worker.calls).toEqual([
      { kind: 'lend', certificateSha256: [] },
      { kind: 'release', lend: 0 },
    ]);
    expect(worker.metrics.counted('webrtc.lend')).toEqual([
      { outcome: 'started', reason: 'handed_over' },
      { outcome: 'ended', reason: 'lender_silent' },
    ]);
    expect(worker.asks).toEqual(['b@2']);
  });

  it('As a SharedWorker whose only tab went silent as it lent, I ask that tab again', () => {
    // Given the only tab, which lends
    const worker = startWorker();
    worker.connect('a').post(handOver('a'));

    // When a tick probes it, which it never answers, and the next tick passes
    worker.tick();
    worker.tick();

    // Then the silent tab was asked, since no other tab is served
    expect(worker.asks).toEqual(['a@2']);
  });

  it('As a SharedWorker, I probe a new lender afresh, whatever the lender it replaced left unanswered', () => {
    // Given a tab that lends and leaves a probe unanswered
    const worker = startWorker();
    worker.connect('a').post(handOver('a'));
    worker.tick();

    // When another tab lends, and the next tick passes
    worker.connect('b').post(handOver('b'));
    worker.tick();

    // Then the new lender was probed and its lend holds
    expect(worker.probes).toEqual(['a@1', 'b@2']);
    expect(worker.calls).toEqual([
      { kind: 'lend', certificateSha256: [] },
      { kind: 'lend', certificateSha256: [] },
    ]);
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
  const connectListeners = new Set<ConnectListener>();
  const calls: RelayCall[] = [];
  /** Each ask, as the tab asked and the tick it was asked on. */
  const asks: string[] = [];
  /** Each probe, as the tab probed and the tick it was probed on. */
  const probes: string[] = [];
  const locks = createFakeLocks(lockFailure);
  const metrics = bindRecordingSentry({ onFinished: onTestFinished });
  const ticker = createTestTicker();
  let ticks = 0;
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
    startTicker: ticker.startTicker,
  });

  return {
    calls,
    asks,
    probes,
    locks,
    metrics,
    dispose,
    endLendOf,
    /** Passes one tick. */
    tick() {
      ticks += 1;
      ticker.tick();
    },
    /** Connects the tab `name`, and returns its worker port and how it posts on it. */
    connect(name = '') {
      const listeners = new Set<MessageListener>();
      const port = {
        addEventListener: (_type: string, listener: MessageListener, options?: { signal?: AbortSignal }) => {
          listeners.add(listener);
          options?.signal?.addEventListener('abort', () => listeners.delete(listener));
        },
        removeEventListener: (_type: string, listener: MessageListener) => {
          listeners.delete(listener);
        },
        postMessage: (data: unknown) => {
          if (isWebRtcLendAsk(data)) {
            asks.push(`${name}@${String(ticks)}`);
          }
          if (isWebRtcLendProbe(data)) {
            probes.push(`${name}@${String(ticks)}`);
          }
        },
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
