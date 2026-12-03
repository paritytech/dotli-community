// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The tab's side of a WebRTC lend: of the tabs linked to one worker, the one that gets the election lock lends the
// worker its browser dialer over a port of its own, until its page goes away, its link to the worker ends or the worker
// ends the lend. A tab whose page freezes withdraws from the election and stands again once its page resumes. A tab
// makes its lender, and with it its dialer, only once it holds the lock, so a tab that never lends never pays for a
// certificate.

import type { WebRtcLenderModule } from '@dotli/chains';
import type { Network } from '@dotli/config/fixed';
import { createReporter } from '@dotli/metrics';

import { FRAME_LOG_TAG } from '../kit/frameLogTag.js';
import { toElectionLockName, toLenderLockName, type WebRtcLendHandOver } from '../kit/webRtcLendHandOver.js';
import { webRtcLendMetric } from '../kit/webRtcLendMetric.js';
import type { WorkerStatus } from './watchWorkerStatus.js';

const report = createReporter({ flow: 'protocol' });

type Params = {
  locks: Pick<LockManager, 'request'>;
  /** The tab's port to the worker, which the hand-over travels on. */
  workerPort: { postMessage(handOver: WebRtcLendHandOver, transfer: Transferable[]): void };
  /** The link's status, whose end ends the lend, since the lend belongs to that worker. */
  workerStatus: Pick<WorkerStatus, 'onEnd'>;
  /** The page's event target, which fires `freeze` and `resume`. */
  page: Pick<EventTarget, 'addEventListener'>;
  /** The network of the worker. */
  network: Network;
  /** The script URL the worker was built from. */
  workerUrl: string;
  loadLender: () => Promise<Pick<WebRtcLenderModule, 'createWebRtcLender'>>;
  /** Names a lend, unique across the tabs of the origin. */
  createLenderId?: () => string;
};

/**
 * Stands this tab for the election of the worker's lender, and lends the worker this tab's dialer once elected, until
 * the link ends or the worker ends the lend. A tab whose dialer has no certificate, or whose lend the worker ended,
 * steps down for good, so the next tab tries.
 *
 * A tab whose page freezes withdraws, whether it waits for the lock, makes its lender or lends, and stands again with a
 * new lender once its page resumes.
 *
 * Resolves once the tab is out of the election for good: its lend ended, it had no certificate, it withdrew as the link
 * ended, or it failed, which is reported.
 */
export async function lendWebRtcToWorker({
  locks,
  workerPort,
  workerStatus,
  page,
  network,
  workerUrl,
  loadLender,
  createLenderId = () => crypto.randomUUID(),
}: Params): Promise<void> {
  const electionLock = toElectionLockName(network, workerUrl);
  // Removes the page's listeners once the tab is out for good.
  const listening = new AbortController();
  const link = new AbortController();
  let stand = new AbortController();
  // Resolves once the page resumes or the link ends, and at once while the page is not frozen.
  let thawed = Promise.resolve();

  const stopWatchingLink = workerStatus.onEnd(() => {
    link.abort();
    stand.abort();
  });
  // A frozen tab cannot run its lend, and holding the lock would keep every other tab off WebRTC until it thaws.
  page.addEventListener(
    'freeze',
    () => {
      thawed = new Promise(resolve => {
        const options = { once: true, signal: listening.signal };
        page.addEventListener('resume', () => resolve(), options);
        link.signal.addEventListener('abort', () => resolve(), options);
      });
      stand.abort();
    },
    { signal: listening.signal },
  );

  try {
    for (;;) {
      await thawed;
      if (link.signal.aborted) {
        return;
      }
      stand = new AbortController();
      await standOnce(stand.signal);
      // A stand whose signal fired withdrew, so the tab stands again unless its link ended. Any other end is final.
      if (!stand.signal.aborted) {
        return;
      }
    }
  } finally {
    listening.abort();
    stopWatchingLink();
  }

  /** Stands once for the election, until the tab is out of it or `signal` fires. */
  async function standOnce(signal: AbortSignal): Promise<void> {
    try {
      await locks.request(electionLock, { signal }, () => holdElection(signal));
    } catch (error: unknown) {
      // A tab that withdrew, whether it still waited for the lock or lent, did not fail. An engine may reject a queued
      // request with an error of its own rather than the signal's reason.
      if (signal.aborted) {
        return;
      }
      report.defect(error, {
        step: 'lend',
        metric: webRtcLendMetric,
        reason: 'lend',
        message: `${FRAME_LOG_TAG} Could not lend the worker this tab's WebRTC dialer`,
      });
    }
  }

  /**
   * Holds the election lock until the lend ends or `signal` fires. A withdrawal frees the lock at once, even while the
   * lender loads or makes its certificate, and the work left running stops before any hand-over.
   */
  function holdElection(signal: AbortSignal): Promise<void> {
    const withdrawn = new Promise<void>(resolve => {
      signal.addEventListener(
        'abort',
        () => {
          resolve();
        },
        { once: true },
      );
    });
    return Promise.race([lend(signal), withdrawn]);
  }

  /** Lends until the link or the lend ends or `signal` fires, holding the lender lock as long. */
  async function lend(signal: AbortSignal): Promise<void> {
    let lenderModule: Awaited<ReturnType<typeof loadLender>>;
    try {
      lenderModule = await loadLender();
    } catch (error: unknown) {
      // The network or a deploy lost the chunk. Stepping down frees the lock, so the next tab tries.
      report.expected(error, {
        step: 'load_lender',
        metric: webRtcLendMetric,
        reason: 'load_lender',
        message: `${FRAME_LOG_TAG} Could not load the WebRTC lender, so this tab steps down`,
      });
      return;
    }
    // A tab that withdrew meanwhile already gave up the election, so it makes no lender.
    if (signal.aborted) {
      return;
    }
    const lender = lenderModule.createWebRtcLender();
    const certificateSha256 = await lender.certificateSha256;
    // The dialer reported why it has none.
    if (certificateSha256 === null) {
      return;
    }
    const lenderId = createLenderId();
    // The hand-over goes out while this tab holds its lender lock, so the worker's request for it waits until this page
    // goes away or the lend ends. A lend that fails to start frees it too.
    await locks.request(toLenderLockName(lenderId), async () => {
      // A tab that withdrew while it made its certificate or waited for this lock hands nothing over.
      if (signal.aborted) {
        return;
      }
      const { port1, port2 } = new MessageChannel();
      const handOver: WebRtcLendHandOver = {
        kind: 'webrtc-lend',
        lenderId,
        certificateSha256: certificateSha256.slice().buffer,
        port: port2,
      };
      workerPort.postMessage(handOver, [port2, handOver.certificateSha256]);
      await lender.lend(port1, { signal });
    });
  }
}
