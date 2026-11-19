// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The tab's side of a WebRTC lend: of the tabs linked to one worker, the one that gets the election lock lends the
// worker its browser dialer over a port of its own, until its page goes away, its link to the worker ends or the worker
// ends the lend. A tab makes its dialer only once it holds the lock, so a tab that never lends never pays for a
// certificate.

import type { WebRtcLenderModule } from '@dotli/chains';
import type { Network } from '@dotli/config/fixed';
import { createReporter, defineCount } from '@dotli/metrics';
import { createDeferred } from '@dotli/shared';

import { FRAME_LOG_TAG } from '../kit/frameLogTag.js';
import { toElectionLockName, toLenderLockName, type WebRtcLendHandOver } from '../kit/webRtcLendHandOver.js';
import type { WorkerStatus } from './watchWorkerStatus.js';

/** A tab that won the election but could not lend, its lender chunk failing to load included. */
const webRtcLenderElectionMetric = defineCount<'error'>('webrtc.lender_election');

const report = createReporter({ flow: 'protocol' });

type Params = {
  locks: Pick<LockManager, 'request'>;
  /** The tab's port to the worker, which the hand-over travels on. */
  workerPort: { postMessage(handOver: WebRtcLendHandOver, transfer: Transferable[]): void };
  /** The link's status, whose end ends the lend, since the lend belongs to that worker. */
  workerStatus: Pick<WorkerStatus, 'onEnd'>;
  /** The network of the worker. */
  network: Network;
  /** The script URL the worker was built from. */
  workerUrl: string;
  loadLender: () => Promise<Pick<WebRtcLenderModule, 'createWebRtcDialer' | 'lendWebRtcDialer'>>;
  /** Names a lend, unique across the tabs of the origin. */
  createLenderId?: () => string;
};

/**
 * Stands this tab for the election of the worker's lender, and lends the worker this tab's dialer once elected, until
 * the link ends or the worker ends the lend. A tab whose dialer has no certificate, or whose lend the worker ended,
 * steps down for good, so the next tab tries.
 *
 * Resolves once the tab is out of the election: its lend ended, it had no certificate, it withdrew as the link ended,
 * or it failed, which is reported. Never rejects.
 */
export async function lendWebRtcToWorker({
  locks,
  workerPort,
  workerStatus,
  network,
  workerUrl,
  loadLender,
  createLenderId = () => crypto.randomUUID(),
}: Params): Promise<void> {
  const linkEnd = createDeferred<undefined>();
  const withdraw = new AbortController();
  const stopWatchingLink = workerStatus.onEnd(() => {
    linkEnd.resolve(undefined);
    withdraw.abort();
  });
  const { signal } = withdraw;

  try {
    await locks.request(toElectionLockName(network, workerUrl), { signal }, lend);
  } catch (error: unknown) {
    // A tab still waiting for the lock as its link ended withdrew, which is no failure.
    if (signal.aborted && error === signal.reason) {
      return;
    }
    report.defect(error, {
      step: 'lend',
      metric: webRtcLenderElectionMetric,
      message: `${FRAME_LOG_TAG} Could not lend the worker this tab's WebRTC dialer`,
    });
  } finally {
    stopWatchingLink();
  }

  /** Lends until the link or the lend ends, holding the election lock as long. */
  async function lend(): Promise<void> {
    let lender: Awaited<ReturnType<typeof loadLender>>;
    try {
      lender = await loadLender();
    } catch (error: unknown) {
      // The network or a deploy lost the chunk. Stepping down frees the lock, so the next tab tries.
      report.expected(error, {
        step: 'load_lender',
        metric: webRtcLenderElectionMetric,
        message: `${FRAME_LOG_TAG} Could not load the WebRTC lender, so this tab steps down`,
      });
      return;
    }
    const dialer = lender.createWebRtcDialer();
    const certificateSha256 = await dialer.waitForCertificateSha256();
    // The dialer reported why it has none, and a link that ended has no worker left to lend to.
    if (certificateSha256 === null || signal.aborted) {
      return;
    }
    const lenderId = createLenderId();
    // Held before the hand-over, so the worker's request for it waits until this page goes away or the lend ends.
    const lenderLockHeld = createDeferred<undefined>();
    const lendEnd = createDeferred<undefined>();
    const lenderLock = locks.request(toLenderLockName(lenderId), () => {
      lenderLockHeld.resolve(undefined);
      return lendEnd.promise;
    });
    await Promise.race([lenderLockHeld.promise, lenderLock]);

    const { port1, port2 } = new MessageChannel();
    const handOver: WebRtcLendHandOver = {
      kind: 'webrtc-lend',
      lenderId,
      certificateSha256: certificateSha256.slice().buffer,
      port: port2,
    };
    // A lend that fails to start frees the lender lock too.
    try {
      const lending = lender.lendWebRtcDialer({ dialer, port: port1 });
      try {
        workerPort.postMessage(handOver, [port2]);
        await Promise.race([linkEnd.promise, lending.ended]);
      } finally {
        lending.stop();
      }
    } finally {
      lendEnd.resolve(undefined);
    }
  }
}
