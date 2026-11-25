// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it, onTestFinished } from 'vitest';
import type { WebRtcLenderModule } from '@dotli/chains';
import { bindRecordingSentry, recordReports } from '@dotli/metrics/testing';
import { createDeferred } from '@dotli/shared';

import { toElectionLockName, toLenderLockName, type WebRtcLendHandOver } from '../kit/webRtcLendHandOver.js';
import type { WorkerEnd } from './watchWorkerStatus.js';
import { lendWebRtcToWorker } from './lendWebRtcToWorker.js';

const WORKER_URL = 'https://protocol.example/assets/protocolSharedWorker-abc123.js';
const ELECTION_LOCK = toElectionLockName('previewnet', WORKER_URL);
const LENDER_ID = 'lender-1';

type Lender = Pick<WebRtcLenderModule, 'createWebRtcDialer' | 'lendWebRtcDialer'>;

/** What the tab posted on its worker port, with the locks held as it posted. */
type Posted = { handOver: WebRtcLendHandOver; transfer: Transferable[]; heldLocks: string[] };

describe('lendWebRtcToWorker', () => {
  it('As a tab elected lender, I hand the worker my certificate and a port of my lend while I hold my lender lock', async () => {
    // Given a tab whose dialer has a certificate
    const tab = startTab({ certificateSha256: new Uint8Array([1, 2, 3]) });

    // When it is elected
    const { handOver, transfer, heldLocks } = await tab.posted;

    // Then the hand-over carries the certificate and the worker's end of the lend, and the lender lock was held first
    expect(handOver.kind).toBe('webrtc-lend');
    expect([...new Uint8Array(handOver.certificateSha256)]).toEqual([1, 2, 3]);
    expect(transfer).toHaveLength(2);
    expect(transfer.includes(handOver.port)).toBe(true);
    expect(transfer.includes(handOver.certificateSha256)).toBe(true);
    expect(tab.lends).toHaveLength(1);
    expect(tab.lends[0]?.port).not.toBe(handOver.port);
    expect(handOver.lenderId).toBe(LENDER_ID);
    expect(heldLocks).toEqual([ELECTION_LOCK, toLenderLockName(LENDER_ID)]);
  });

  it('As a tab elected lender, I stop lending and free both locks once my link to the worker ends', async () => {
    // Given a tab that lends
    const tab = startTab({ certificateSha256: new Uint8Array([1]) });
    await tab.posted;

    // When its link to the worker ends
    tab.endLink();
    await tab.done;

    // Then its lend stopped, and the next tab can be elected
    expect(tab.lends.map(lend => lend.stopped)).toEqual([true]);
    expect(tab.locks.held()).toEqual([]);
  });

  it('As a tab elected lender whose lend the worker ends, I stop lending and free both locks so the next tab can lend', async () => {
    // Given a tab that lends
    const tab = startTab({ certificateSha256: new Uint8Array([1]) });
    await tab.posted;

    // When the worker ends its lend
    tab.endLend();
    await tab.done;

    // Then its lend stopped, and the next tab can be elected
    expect(tab.lends.map(lend => lend.stopped)).toEqual([true]);
    expect(tab.locks.held()).toEqual([]);
  });

  it('As a tab whose dialer has no certificate, I step down so the next tab can lend', async () => {
    // Given a tab whose dialer has no certificate
    const tab = startTab({ certificateSha256: null });

    // When it is elected
    await tab.done;

    // Then it lent nothing, and the election lock is free
    expect(tab.lends).toEqual([]);
    expect(tab.locks.held()).toEqual([]);
  });

  it('As a tab out of the election, I stop hearing my link to the worker', async () => {
    // Given a tab whose dialer has no certificate
    const tab = startTab({ certificateSha256: null });

    // When it steps down
    await tab.done;

    // Then it no longer listens for its link's end
    expect(tab.linkWatchers).toBe(0);
  });

  it('As a tab waiting to lend whose link to the worker ends, I withdraw from the election and load nothing', async () => {
    // Given a tab that waits while another tab lends
    const tab = startTab({ certificateSha256: new Uint8Array([1]), electionHeldByAnother: true });
    const reports = recordReports({ onFinished: onTestFinished });

    // When its link to the worker ends, and then the other tab goes away
    tab.endLink();
    await tab.done;
    tab.releaseOther();

    // Then it never loaded its lender, holds no lock, and reported nothing
    expect(tab.loads).toBe(0);
    expect(tab.locks.held()).toEqual([]);
    expect(reports.exceptions).toEqual([]);
  });

  it('As a tab whose lender chunk fails to load, I count it as expected and step down so the next tab can lend', async () => {
    // Given a tab whose lender chunk fails to load
    const failure = new TypeError('Failed to fetch dynamically imported module');
    const metrics = bindRecordingSentry({ onFinished: onTestFinished });
    const tab = startTab({ certificateSha256: null, loadFailure: failure });
    const reports = recordReports({ onFinished: onTestFinished });

    // When it is elected
    await tab.done;

    // Then the failure is counted as expected under the lend's count, and the election lock is free
    expect(reports.expected).toMatchObject([{ step: 'load_lender', error: failure }]);
    expect(reports.exceptions).toEqual([]);
    expect(metrics.counted('webrtc.lend')).toEqual([{ outcome: 'error', reason: 'load_lender' }]);
    expect(tab.locks.held()).toEqual([]);
  });

  it('As a dotli operator, I see a tab whose lend failed to start reported, and both of its locks freed', async () => {
    // Given a tab whose lender throws as it starts
    const failure = new Error('lender broke');
    const metrics = bindRecordingSentry({ onFinished: onTestFinished });
    const tab = startTab({ certificateSha256: new Uint8Array([1]), lendFailure: failure });
    const reports = recordReports({ onFinished: onTestFinished });

    // When it is elected
    await tab.done;

    // Then the failure is reported as a defect under the lend's count, and the next tab can be elected
    expect(reports.exceptions).toMatchObject([{ step: 'lend', error: failure }]);
    expect(metrics.counted('webrtc.lend')).toEqual([{ outcome: 'error', reason: 'lend' }]);
    expect(tab.locks.held()).toEqual([]);
  });
});

type StartTabParams = {
  /** What the tab's dialer resolves its certificate with. */
  certificateSha256: Uint8Array | null;
  /** Another tab holds the election lock until the case releases it. */
  electionHeldByAnother?: boolean;
  /** What loading the lender rejects with. */
  loadFailure?: Error;
  /** What starting the lend throws. */
  lendFailure?: Error;
};

function startTab({ certificateSha256, electionHeldByAnother = false, loadFailure, lendFailure }: StartTabParams) {
  const locks = createFakeLocks();
  const releaseOther = electionHeldByAnother ? locks.occupy(ELECTION_LOCK) : () => undefined;
  const posted = createDeferred<Posted>();
  const lends: { port: unknown; stopped: boolean; end: () => void }[] = [];
  const linkEnds = new Set<(end: WorkerEnd) => void>();
  let loads = 0;

  const lender: Lender = {
    createWebRtcDialer: () => ({
      localCertificateSha256: () => certificateSha256,
      waitForCertificateSha256: () => Promise.resolve(certificateSha256),
      dial: () => undefined,
      openOutSubstream: () => undefined,
      send: () => undefined,
      closeSubstream: () => undefined,
      close: () => undefined,
      dispose: () => undefined,
    }),
    lendWebRtcDialer: ({ port }) => {
      if (lendFailure !== undefined) {
        throw lendFailure;
      }
      const ended = createDeferred<undefined>();
      const lend = {
        port,
        stopped: false,
        end: () => {
          ended.resolve(undefined);
        },
      };
      lends.push(lend);
      return {
        ended: ended.promise,
        stop: () => {
          lend.stopped = true;
        },
      };
    },
  };

  const done = lendWebRtcToWorker({
    locks: locks.manager,
    workerPort: {
      postMessage: (handOver: WebRtcLendHandOver, transfer: Transferable[]) => {
        posted.resolve({ handOver, transfer, heldLocks: locks.held() });
      },
    },
    workerStatus: {
      onEnd: listener => {
        linkEnds.add(listener);
        return () => {
          linkEnds.delete(listener);
        };
      },
    },
    network: 'previewnet',
    workerUrl: WORKER_URL,
    loadLender: () => {
      loads += 1;
      return loadFailure === undefined ? Promise.resolve(lender) : Promise.reject(loadFailure);
    },
    createLenderId: () => LENDER_ID,
  });

  return {
    locks,
    lends,
    /** How many listeners hear the link's end. */
    get linkWatchers() {
      return linkEnds.size;
    },
    /** How many times the tab loaded its lender. */
    get loads() {
      return loads;
    },
    /** Settles with the tab's first hand-over. */
    posted: posted.promise,
    /** Settles once the tab is out of the election. */
    done,
    releaseOther,
    /** Ends the tab's lend as the worker does. */
    endLend() {
      for (const lend of lends) {
        lend.end();
      }
    },
    /** Ends the tab's link to the worker. */
    endLink() {
      for (const listener of linkEnds) {
        listener({ kind: 'close', error: new Error('port closed') });
      }
    },
  };
}

/** Web Locks of one origin, granted in request order, where a holder keeps its lock until its callback settles. */
function createFakeLocks() {
  const held = new Set<string>();
  const waiting = new Map<string, (() => void)[]>();

  const request = (
    name: string,
    optionsOrCallback: LockOptions | (() => unknown),
    maybeCallback?: () => unknown,
  ): Promise<unknown> => {
    const [options, callback] =
      typeof optionsOrCallback === 'function' ? [{}, optionsOrCallback] : [optionsOrCallback, maybeCallback];
    return new Promise((resolve, reject) => {
      const grant = () => {
        held.add(name);
        Promise.resolve()
          .then(callback)
          .finally(() => {
            free(name);
          })
          .then(resolve, reject);
      };
      if (!held.has(name)) {
        grant();
        return;
      }
      const queue = waiting.get(name) ?? [];
      queue.push(grant);
      waiting.set(name, queue);
      const { signal } = options;
      signal?.addEventListener('abort', () => {
        const index = queue.indexOf(grant);
        // A request already granted holds its lock as an abort comes.
        if (index === -1) {
          return;
        }
        queue.splice(index, 1);
        // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- Web Locks reject with the signal's reason, whatever it is.
        reject(signal.reason);
      });
    });
  };

  function free(name: string): void {
    held.delete(name);
    waiting.get(name)?.shift()?.();
  }

  return {
    manager: { request: request as LockManager['request'] },
    /** The names held now, in the order they were taken. */
    held: () => [...held],
    /** Holds `name` for another tab, and returns its release. */
    occupy(name: string): () => void {
      held.add(name);
      return () => {
        free(name);
      };
    },
  };
}
