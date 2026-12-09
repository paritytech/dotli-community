// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it, onTestFinished } from 'vitest';
import type { WebRtcLenderModule } from '@dotli/chains';
import { bindRecordingSentry, recordReports } from '@dotli/metrics/testing';
import { createDeferred } from '@dotli/shared';
import { createManualTimers } from '@dotli/shared/testing';

import {
  isWebRtcLendProbeAnswer,
  toElectionLockName,
  toLenderLockName,
  WEBRTC_LEND_ASK,
  WEBRTC_LEND_PROBE,
  type WebRtcLendHandOver,
  type WebRtcLendProbeAnswer,
} from '../kit/webRtcLendHandOver.js';
import type { WorkerEnd } from './watchWorkerStatus.js';
import { lendWebRtcToWorker } from './lendWebRtcToWorker.js';

const WORKER_URL = 'https://protocol.example/assets/protocolSharedWorker-abc123.js';
const ELECTION_LOCK = toElectionLockName('previewnet', WORKER_URL);
const LENDER_ID = 'lender-1';
const FIRST_RETRY_MS = 5_000;

type LenderModule = Pick<WebRtcLenderModule, 'createWebRtcLender'>;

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

    // Then its lend was withdrawn, and the next tab can be elected
    expect(tab.lends.map(lend => lend.withdrawn)).toEqual([true]);
    expect(tab.locks.held()).toEqual([]);
  });

  it("As a tab elected lender, I answer the worker's probe from its message, at once", async () => {
    // Given a tab that lends
    const tab = startTab({ certificateSha256: new Uint8Array([1]) });
    await tab.posted;

    // When the worker probes it
    tab.probe();

    // Then it answered before any task or timer ran
    expect(tab.answers).toBe(1);
  });

  it('As a tab whose lend the worker ended, I answer no probe while I wait to stand again', async () => {
    // Given a tab whose lend the worker ended
    const tab = startTab({ certificateSha256: new Uint8Array([1]) });
    await tab.posted;
    tab.endLend();
    await flushTasks();

    // When the worker probes it
    tab.probe();

    // Then it did not answer
    expect(tab.answers).toBe(0);
  });

  it('As a tab elected lender whose lend the worker ends, I free both locks so the next tab can lend, and lend again after 5 s', async () => {
    // Given a tab that lends
    const tab = startTab({ certificateSha256: new Uint8Array([1]) });
    await tab.posted;

    // When the worker ends its lend, and then 5 s pass
    tab.endLend();
    await flushTasks();
    const heldMeanwhile = tab.locks.held();
    await tab.timers.advance(FIRST_RETRY_MS);
    await tab.postedAt(1);

    // Then the next tab could be elected meanwhile, and it lends on a new lender
    expect(heldMeanwhile).toEqual([]);
    expect(tab.loads).toBe(2);
  });

  it('As a tab whose dialer has no certificate, I free the election lock so the next tab can lend, and stand again after 5 s', async () => {
    // Given a tab whose dialer has no certificate
    const tab = startTab({ certificateSha256: null });

    // When it is elected, and then 5 s pass
    await flushTasks();
    const heldMeanwhile = tab.locks.held();
    await tab.timers.advance(FIRST_RETRY_MS);

    // Then it lent nothing, the election lock was free meanwhile, and it loaded a lender again
    expect(tab.lends).toEqual([]);
    expect(heldMeanwhile).toEqual([]);
    expect(tab.loads).toBe(2);
  });

  it('As a tab whose attempts keep failing, I wait 5 s before the next and twice as long each time, up to 5 min', async () => {
    // Given a tab whose dialer has no certificate, whose first attempt failed
    const tab = startTab({ certificateSha256: null });
    await flushTasks();

    // When each wait passes but for its last millisecond, and then the last millisecond passes
    const loadsByWait: [number, number][] = [];
    for (const wait of [5_000, 10_000, 20_000, 40_000, 80_000, 160_000, 300_000, 300_000]) {
      const before = tab.loads;
      await tab.timers.advance(wait - 1);
      const early = tab.loads - before;
      await tab.timers.advance(1);
      loadsByWait.push([early, tab.loads - before]);
    }

    // Then each attempt came only once its whole wait passed
    expect(loadsByWait).toEqual(Array.from({ length: 8 }, () => [0, 1]));
  });

  it('As a tab whose lend ended after failed attempts, I stand again after 5 s rather than after the grown wait', async () => {
    // Given a tab whose first two attempts had no certificate, and whose third lends
    const tab = startTab({ certificateSha256: [null, null, new Uint8Array([1])] });
    await flushTasks();
    await tab.timers.advance(5_000);
    await tab.timers.advance(10_000);
    await tab.posted;

    // When the worker ends its lend, and then 5 s pass
    tab.endLend();
    await flushTasks();
    await tab.timers.advance(FIRST_RETRY_MS);
    await tab.postedAt(1);

    // Then it lends on its fourth lender
    expect(tab.loads).toBe(4);
  });

  it('As a tab waiting to try again whose page freezes, I do not try while frozen and stand again once my page resumes', async () => {
    // Given a tab whose first attempt had no certificate
    const tab = startTab({ certificateSha256: null });
    await flushTasks();

    // When its page freezes, its wait passes, and then its page resumes
    tab.freeze();
    await tab.timers.advance(FIRST_RETRY_MS);
    const loadsWhileFrozen = tab.loads;
    tab.resume();
    await flushTasks();

    // Then it tried only once its page resumed
    expect(loadsWhileFrozen).toBe(1);
    expect(tab.loads).toBe(2);
  });

  it('As a tab waiting to try again whose link to the worker ends, I leave the election and never try again', async () => {
    // Given a tab whose first attempt had no certificate
    const tab = startTab({ certificateSha256: null });
    await flushTasks();

    // When its link to the worker ends, and then its wait passes
    tab.endLink();
    await tab.done;
    await tab.timers.advance(FIRST_RETRY_MS);

    // Then it loaded no lender again, and holds no lock
    expect(tab.loads).toBe(1);
    expect(tab.locks.held()).toEqual([]);
  });

  it('As a tab out of the election, I stop hearing my link to the worker', async () => {
    // Given a tab that lends
    const tab = startTab({ certificateSha256: new Uint8Array([1]) });
    await tab.posted;

    // When its link to the worker ends
    tab.endLink();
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

  it('As a tab whose lender chunk fails to load, I count each attempt as expected and free the election lock so the next tab can lend', async () => {
    // Given a tab whose lender chunk fails to load
    const failure = new TypeError('Failed to fetch dynamically imported module');
    const metrics = bindRecordingSentry({ onFinished: onTestFinished });
    const tab = startTab({ certificateSha256: null, loadFailure: failure });
    const reports = recordReports({ onFinished: onTestFinished });

    // When it is elected, and then elected again after its wait
    await flushTasks();
    await tab.timers.advance(FIRST_RETRY_MS);

    // Then each failure is counted as expected under the lend's count, and the election lock is free
    expect(reports.expected).toMatchObject([
      { step: 'load_lender', error: failure },
      { step: 'load_lender', error: failure },
    ]);
    expect(reports.exceptions).toEqual([]);
    expect(metrics.counted('webrtc.lend')).toEqual([
      { outcome: 'error', reason: 'load_lender' },
      { outcome: 'error', reason: 'load_lender' },
    ]);
    expect(tab.locks.held()).toEqual([]);
  });

  it('As a dotli operator, I see a tab whose lend failed to start reported, and both of its locks freed', async () => {
    // Given a tab whose lender throws as it starts
    const failure = new Error('lender broke');
    const metrics = bindRecordingSentry({ onFinished: onTestFinished });
    const tab = startTab({ certificateSha256: new Uint8Array([1]), lendFailure: failure });
    const reports = recordReports({ onFinished: onTestFinished });

    // When it is elected
    await flushTasks();

    // Then the failure is reported as a defect under the lend's count, and the next tab can be elected
    expect(reports.exceptions).toMatchObject([{ step: 'lend', error: failure }]);
    expect(metrics.counted('webrtc.lend')).toEqual([{ outcome: 'error', reason: 'lend' }]);
    expect(tab.locks.held()).toEqual([]);
  });

  it('As a tab elected lender whose page freezes, I stop lending and free both locks, so a tab waiting behind me lends', async () => {
    // Given a tab that lends, and another tab that waits for the election lock
    const tab = startTab({ certificateSha256: new Uint8Array([1]) });
    await tab.posted;
    const other = tab.locks.queue(ELECTION_LOCK);

    // When the lending tab's page freezes
    tab.freeze();
    await other.granted;

    // Then its lend was withdrawn, and only the other tab holds a lock
    expect(tab.lends.map(lend => lend.withdrawn)).toEqual([true]);
    expect(tab.locks.held()).toEqual([ELECTION_LOCK]);
  });

  it('As a tab waiting to lend whose page freezes, I leave the queue for the election lock', async () => {
    // Given a tab that waits while another tab lends
    const tab = startTab({ certificateSha256: new Uint8Array([1]), electionHeldByAnother: true });
    await flushTasks();

    // When its page freezes, and then the other tab goes away
    tab.freeze();
    tab.releaseOther();
    await flushTasks();

    // Then it was not elected, and loaded nothing
    expect(tab.locks.held()).toEqual([]);
    expect(tab.loads).toBe(0);
  });

  it('As a tab whose page froze as it lent, I stand again with a new lender once my page resumes', async () => {
    // Given a tab whose page froze as it lent
    const tab = startTab({ certificateSha256: new Uint8Array([1]) });
    await tab.posted;
    tab.freeze();

    // When its page resumes
    tab.resume();
    await tab.postedAt(1);

    // Then it loaded a lender again, and lends on it while its first lend stays withdrawn
    expect(tab.loads).toBe(2);
    expect(tab.lends.map(lend => lend.withdrawn)).toEqual([true, false]);
  });

  it('As a tab whose page froze after its withdrawn lend ended, I stand again with a new lender once my page resumes', async () => {
    // Given a tab whose page froze as it lent, and whose withdrawn lend has ended
    const tab = startTab({ certificateSha256: new Uint8Array([1]) });
    await tab.posted;
    tab.freeze();
    await flushTasks();

    // When its page resumes
    tab.resume();
    await tab.postedAt(1);

    // Then it loaded a lender again, and lends on it
    expect(tab.loads).toBe(2);
    expect(tab.lends.map(lend => lend.withdrawn)).toEqual([true, false]);
  });

  it('As a tab whose page freezes just as I am elected, I lend nothing and stand again once my page resumes', async () => {
    // Given a tab that waits while another tab lends
    const tab = startTab({ certificateSha256: new Uint8Array([1]), electionHeldByAnother: true });
    await flushTasks();

    // When the other tab goes away, its page freezes before its election runs, and then its page resumes
    tab.releaseOther();
    tab.freeze();
    await flushTasks();
    tab.resume();
    await flushTasks();

    // Then it loaded a lender only once it stood again, and lends on it
    expect(tab.loads).toBe(1);
    expect(tab.lends.map(lend => lend.withdrawn)).toEqual([false]);
  });

  it('As a tab whose lend the worker ended just before my page froze, I stand again once my page resumes', async () => {
    // Given a tab that lends, and another tab whose election comes as the lend ends, as the page freezes
    const tab = startTab({ certificateSha256: new Uint8Array([1]) });
    await tab.posted;
    void tab.locks.manager.request(ELECTION_LOCK, () => {
      tab.freeze();
    });

    // When the worker ends its lend, and then its page resumes
    tab.endLend();
    await flushTasks();
    tab.resume();
    await flushTasks();

    // Then it loaded a new lender
    expect(tab.loads).toBe(2);
  });

  it('As a tab whose link to the worker ends while my page is frozen, I do not stand again on resume', async () => {
    // Given a tab whose page froze as it lent
    const tab = startTab({ certificateSha256: new Uint8Array([1]) });
    await tab.posted;
    tab.freeze();

    // When its link to the worker ends, and then its page resumes
    tab.endLink();
    await tab.done;
    tab.resume();
    await flushTasks();

    // Then it loaded no new lender, and holds no lock
    expect(tab.loads).toBe(1);
    expect(tab.locks.held()).toEqual([]);
  });

  it('As a tab whose page freezes while it loads its lender, I free the election lock at once and make no lender', async () => {
    // Given an elected tab whose lender still loads, and another tab that waits for the election lock
    const lenderLoad = createDeferred<undefined>();
    const tab = startTab({ certificateSha256: new Uint8Array([1]), lenderLoad: lenderLoad.promise });
    await tab.loading;
    const other = tab.locks.queue(ELECTION_LOCK);

    // When its page freezes, and then its lender loads
    tab.freeze();
    await other.granted;
    lenderLoad.resolve(undefined);
    await flushTasks();

    // Then it made no lender, so it pays for no certificate
    expect(tab.lenders).toBe(0);
  });

  it('As a tab whose page freezes while it makes its certificate, I hand the worker nothing once it is made', async () => {
    // Given an elected tab whose certificate is still being made
    const certificateMade = createDeferred<undefined>();
    const tab = startTab({ certificateSha256: new Uint8Array([1]), certificateMade: certificateMade.promise });
    await tab.certifying;

    // When its page freezes, and then its certificate is made
    tab.freeze();
    certificateMade.resolve(undefined);
    await flushTasks();

    // Then it handed the worker nothing
    expect(tab.posts).toEqual([]);
  });

  it('As a tab waiting to lend whose lock request the engine rejects with an error of its own, I report nothing once my link ends', async () => {
    // Given a tab that waits while another tab lends, on an engine that rejects an aborted request with a new error
    const tab = startTab({
      certificateSha256: new Uint8Array([1]),
      electionHeldByAnother: true,
      abortError: () => new DOMException('The request was aborted.', 'AbortError'),
    });
    await flushTasks();
    const reports = recordReports({ onFinished: onTestFinished });

    // When its link to the worker ends
    tab.endLink();
    await tab.done;

    // Then it reported nothing
    expect(reports.exceptions).toEqual([]);
  });

  it('As a tab waiting to lend whose worker asks for a lend, I take the election lock by force and lend', async () => {
    // Given a tab that waits while another tab holds the election lock
    const tab = startTab({ certificateSha256: new Uint8Array([1]), electionHeldByAnother: true });
    await flushTasks();

    // When the worker asks it for a lend
    tab.ask();
    const { heldLocks } = await tab.posted;

    // Then it lends while it holds the election lock
    expect(tab.lends.map(lend => lend.withdrawn)).toEqual([false]);
    expect(heldLocks).toEqual([ELECTION_LOCK, toLenderLockName(LENDER_ID)]);
  });

  it('As a tab that took the election lock by force, I stop lending and free both locks once my page freezes', async () => {
    // Given a tab that took the election lock by force and lends
    const tab = startTab({ certificateSha256: new Uint8Array([1]), electionHeldByAnother: true });
    await flushTasks();
    tab.ask();
    await tab.posted;

    // When its page freezes
    tab.freeze();
    await flushTasks();

    // Then its lend was withdrawn, and it holds no lock
    expect(tab.lends.map(lend => lend.withdrawn)).toEqual([true]);
    expect(tab.locks.held()).toEqual([]);
  });

  it("As a tab elected lender, I ignore the worker's ask and keep lending", async () => {
    // Given a tab that lends
    const tab = startTab({ certificateSha256: new Uint8Array([1]) });
    await tab.posted;

    // When the worker asks it for a lend
    tab.ask();
    await flushTasks();

    // Then it lends on its first lender
    expect(tab.loads).toBe(1);
    expect(tab.lends.map(lend => lend.withdrawn)).toEqual([false]);
  });

  it("As a tab waiting to lend whose page is frozen, I ignore the worker's ask", async () => {
    // Given a frozen tab that waited while another tab holds the election lock
    const tab = startTab({ certificateSha256: new Uint8Array([1]), electionHeldByAnother: true });
    await flushTasks();
    tab.freeze();
    await flushTasks();

    // When the worker asks it for a lend
    tab.ask();
    await flushTasks();

    // Then it loaded nothing, and only the other tab holds the election lock
    expect(tab.loads).toBe(0);
    expect(tab.locks.held()).toEqual([ELECTION_LOCK]);
  });

  it("As a tab waiting to try again, I ignore the worker's ask and lend only once my wait passes", async () => {
    // Given a tab whose first attempt had no certificate, and whose next one lends
    const tab = startTab({ certificateSha256: [null, new Uint8Array([1])] });
    await flushTasks();

    // When the worker asks it for a lend, and its wait then passes
    tab.ask();
    await tab.timers.advance(FIRST_RETRY_MS - 1);
    const loadsBeforeWaitPassed = tab.loads;
    await tab.timers.advance(1);
    await tab.posted;

    // Then it loaded no lender until its wait passed, and lends on its second lender
    expect(loadsBeforeWaitPassed).toBe(1);
    expect(tab.loads).toBe(2);
    expect(tab.lends.map(lend => lend.withdrawn)).toEqual([false]);
  });

  it('As a tab elected lender whose lock another tab takes by force, I stop lending, report nothing and lend again once it is free', async () => {
    // Given a tab that lends
    const tab = startTab({ certificateSha256: new Uint8Array([1]) });
    await tab.posted;
    const reports = recordReports({ onFinished: onTestFinished });

    // When another tab takes the election lock by force, and then lets it go
    const thief = tab.locks.steal(ELECTION_LOCK);
    await flushTasks();
    const heldWhileStolen = tab.locks.held();
    thief.release();
    await tab.postedAt(1);

    // Then its first lend was withdrawn and its lender lock freed, it lends again, and it reported nothing
    expect(heldWhileStolen).toEqual([ELECTION_LOCK]);
    expect(tab.lends.map(lend => lend.withdrawn)).toEqual([true, false]);
    expect(reports.exceptions).toEqual([]);
  });
});

type StartTabParams = {
  /** What the tab's dialer resolves its certificate with, or each lender's in turn, the last one for every later one. */
  certificateSha256: Uint8Array | null | (Uint8Array | null)[];
  /** Another tab holds the election lock until the case releases it. */
  electionHeldByAnother?: boolean;
  /** What loading the lender rejects with. */
  loadFailure?: Error;
  /** What starting the lend throws. */
  lendFailure?: Error;
  /** Settles before loading the lender does. */
  lenderLoad?: Promise<undefined>;
  /** Settles before the lender's certificate does. */
  certificateMade?: Promise<undefined>;
  /** What the lock engine rejects an aborted request with, instead of the signal's reason. */
  abortError?: () => unknown;
};

function startTab({
  certificateSha256,
  electionHeldByAnother = false,
  loadFailure,
  lendFailure,
  lenderLoad,
  certificateMade,
  abortError,
}: StartTabParams) {
  const locks = createFakeLocks(abortError);
  const timers = createManualTimers();
  const releaseOther = electionHeldByAnother ? locks.occupy(ELECTION_LOCK) : () => undefined;
  const page = new EventTarget();
  const posts: Posted[] = [];
  const postWaits: ReturnType<typeof createDeferred<Posted>>[] = [];
  const loading = createDeferred<undefined>();
  const certifying = createDeferred<undefined>();
  const lends: { port: unknown; withdrawn: boolean; end: () => void }[] = [];
  const linkEnds = new Set<(end: WorkerEnd) => void>();
  let loads = 0;
  let lenders = 0;
  let answers = 0;

  const lenderModule: LenderModule = {
    createWebRtcLender: () => {
      const certificate = Array.isArray(certificateSha256)
        ? (certificateSha256[Math.min(lenders, certificateSha256.length - 1)] ?? null)
        : certificateSha256;
      lenders += 1;
      certifying.resolve(undefined);
      return {
        certificateSha256: (async () => {
          await certificateMade;
          return certificate;
        })(),
        lend: (port, { signal }) => {
          if (lendFailure !== undefined) {
            throw lendFailure;
          }
          const ended = createDeferred<undefined>();
          const lend = {
            port,
            withdrawn: false,
            end: () => {
              ended.resolve(undefined);
            },
          };
          lends.push(lend);
          const withdraw = () => {
            lend.withdrawn = true;
            ended.reject(signal.reason);
          };
          signal.addEventListener('abort', withdraw);
          if (signal.aborted) {
            withdraw();
          }
          return ended.promise;
        },
      };
    },
  };

  const workerMessages = new EventTarget();

  const done = lendWebRtcToWorker({
    locks: locks.manager,
    workerPort: {
      postMessage: (message: WebRtcLendHandOver | WebRtcLendProbeAnswer, transfer: Transferable[] = []) => {
        if (isWebRtcLendProbeAnswer(message)) {
          answers += 1;
          return;
        }
        const handOver = message;
        const post = { handOver, transfer, heldLocks: locks.held() };
        waitForPost(posts.length).resolve(post);
        posts.push(post);
      },
      addEventListener: (type, listener, options) => {
        workerMessages.addEventListener(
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
    workerStatus: {
      onEnd: listener => {
        linkEnds.add(listener);
        return () => {
          linkEnds.delete(listener);
        };
      },
    },
    page,
    network: 'previewnet',
    workerUrl: WORKER_URL,
    loadLender: async () => {
      loads += 1;
      loading.resolve(undefined);
      await lenderLoad;
      if (loadFailure !== undefined) {
        throw loadFailure;
      }
      return lenderModule;
    },
    createLenderId: () => LENDER_ID,
    timers,
  });

  return {
    locks,
    timers,
    lends,
    /** How many listeners hear the link's end. */
    get linkWatchers() {
      return linkEnds.size;
    },
    /** How many lenders the tab made. */
    get lenders() {
      return lenders;
    },
    /** How many probes the tab answered. */
    get answers() {
      return answers;
    },
    /** How many times the tab loaded its lender. */
    get loads() {
      return loads;
    },
    /** Every hand-over the tab posted, in order. */
    posts,
    /** Settles with the tab's first hand-over. */
    posted: waitForPost(0).promise,
    /** Settles with the tab's hand-over at `index`. */
    postedAt: (index: number) => waitForPost(index).promise,
    /** Settles once the tab first loads its lender. */
    loading: loading.promise,
    /** Settles once the tab first makes its lender, whose certificate it then waits for. */
    certifying: certifying.promise,
    /** Settles once the tab is out of the election, which only the end of its link takes it out of. */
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
    /** Freezes the tab's page, as the browser does to a background tab. */
    freeze() {
      page.dispatchEvent(new Event('freeze'));
    },
    /** Resumes the tab's frozen page. */
    resume() {
      page.dispatchEvent(new Event('resume'));
    },
    /** Posts the worker's ask for a lend on the tab's worker port. */
    ask() {
      workerMessages.dispatchEvent(new MessageEvent('message', { data: WEBRTC_LEND_ASK }));
    },
    /** Posts the worker's probe of its lender on the tab's worker port. */
    probe() {
      workerMessages.dispatchEvent(new MessageEvent('message', { data: WEBRTC_LEND_PROBE }));
    },
  };

  function waitForPost(index: number) {
    postWaits[index] ??= createDeferred<Posted>();
    return postWaits[index];
  }
}

/** Settles once every microtask queued so far has run, since the fakes settle in microtasks only. */
function flushTasks(): Promise<void> {
  return new Promise(resolve => {
    setImmediate(resolve);
  });
}

/**
 * Web Locks of one origin, granted in request order, where a holder keeps its lock until its callback settles. An
 * aborted request rejects with `abortError()` when given, else with the signal's reason. A steal is granted at once,
 * and rejects the holder's request with an `AbortError` while its callback runs on.
 */
function createFakeLocks(abortError?: () => unknown) {
  // The holder of each held name, which a steal rejects.
  const holders = new Map<string, { stolen: (error: unknown) => void }>();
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
        const holder = { stolen: reject };
        holders.set(name, holder);
        Promise.resolve()
          .then(callback)
          .finally(() => {
            // A holder whose lock was stolen no longer holds it as its callback ends.
            if (holders.get(name) === holder) {
              free(name);
            }
          })
          .then(resolve, reject);
      };
      if (options.steal === true) {
        holders.get(name)?.stolen(new DOMException('The lock was stolen.', 'AbortError'));
        grant();
        return;
      }
      if (!holders.has(name)) {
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
        reject(abortError === undefined ? signal.reason : abortError());
      });
    });
  };

  function free(name: string): void {
    holders.delete(name);
    waiting.get(name)?.shift()?.();
  }

  return {
    manager: { request: request as LockManager['request'] },
    /** The names held now, in the order they were taken. */
    held: () => [...holders.keys()],
    /** Holds `name` for another tab, and returns its release. */
    occupy(name: string): () => void {
      const holder = { stolen: () => undefined };
      holders.set(name, holder);
      return () => {
        if (holders.get(name) === holder) {
          free(name);
        }
      };
    },
    /** Takes `name` by force for another tab, which holds it until it releases it. */
    steal(name: string): { release: () => void } {
      const released = createDeferred<undefined>();
      void request(name, { steal: true }, () => released.promise);
      return {
        release: () => {
          released.resolve(undefined);
        },
      };
    },
    /** Requests `name` for another tab, which holds it once granted until the case ends. */
    queue(name: string): { granted: Promise<undefined> } {
      const granted = createDeferred<undefined>();
      void request(name, () => {
        granted.resolve(undefined);
        return new Promise(() => undefined);
      });
      return { granted: granted.promise };
    },
  };
}
