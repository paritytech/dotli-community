// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The worker's side of a WebRTC lend: it hears each tab's hand-over beside the tab's transport, lends the relay the
// tab's dialer, and ends the lend once the lender's page goes away, which frees the lock the lender held, or once the
// worker lets go of the port the tab handed it over on, whichever comes first.

import type { RelayWebRtcDialer } from '@dotli/chains';
import { createReporter } from '@dotli/metrics';

import { isWebRtcLendHandOver, toLenderLockName, type WebRtcLendHandOver } from '../kit/webRtcLendHandOver.js';
import { webRtcLendMetric } from '../kit/webRtcLendMetric.js';
import type { ConnectEvent } from './createPortServer.js';
import type { WorkerPort } from './createWorkerLifecycle.js';
import type { WorkerScope } from './startProtocolWorker.js';
import { WORKER_LOG_TAG } from './workerLogTag.js';

const report = createReporter({ flow: 'protocol' });

type Params = {
  /** The worker global, which hands the worker each tab's port. */
  scope: Pick<WorkerScope, 'addEventListener' | 'removeEventListener'>;
  /** The dialer the light client dials through, which holds the lend. */
  relay: Pick<RelayWebRtcDialer, 'lend'>;
  /** Grants the worker a lender's lock once the lender's page lets it go. */
  locks: Pick<LockManager, 'request'>;
};

/** A lend the relay may still hold, with the port its tab handed it over on. */
type HeldLend = {
  tabPort: WorkerPort;
  release: () => boolean;
};

/**
 * Lends `relay` the dialer of each tab that hands one over, until that tab's page goes away, the worker lets go of the
 * tab's port, or another tab lends.
 */
export function acceptWebRtcLends({ scope, relay, locks }: Params) {
  const stopHearing = new AbortController();
  /** The last lend handed over, until it is released. The relay holds at most this one. */
  let current: HeldLend | null = null;

  scope.addEventListener('connect', hearTab);

  return { endLendOf, dispose };

  /**
   * Ends the lend `tabPort` handed over, as the worker lets go of that port. Does nothing for a port that handed over
   * none, or whose lend already ended or was replaced. Safe to repeat.
   */
  function endLendOf(tabPort: WorkerPort): void {
    if (current?.tabPort !== tabPort) {
      return;
    }
    // A lend already ended was counted as it ended.
    if (release(current)) {
      webRtcLendMetric.count({ outcome: 'ended', reason: 'port_let_go' });
    }
  }

  /** Stops hearing tabs and their hand-overs, and leaves every lend as it is. Safe to call twice. */
  function dispose(): void {
    scope.removeEventListener('connect', hearTab);
    stopHearing.abort();
  }

  function hearTab(event: ConnectEvent): void {
    const tabPort = event.ports[0];
    if (tabPort === undefined) {
      return;
    }
    // A tab's port also carries byte frames, so only a hand-over's `kind` is acted on.
    tabPort.addEventListener(
      'message',
      ({ data }) => {
        if (isWebRtcLendHandOver(data)) {
          lend(tabPort, data);
        }
      },
      { signal: stopHearing.signal },
    );
  }

  /** Lends the relay the dialer `tabPort` handed over, holds it as the current lend, and watches its lender's lock. */
  function lend(tabPort: WorkerPort, { lenderId, port, certificateSha256 }: WebRtcLendHandOver): void {
    const { replaced, release: releaseLend } = relay.lend({
      port,
      certificateSha256: new Uint8Array(certificateSha256),
    });
    const held: HeldLend = { tabPort, release: releaseLend };
    current = held;
    if (replaced) {
      webRtcLendMetric.count({ outcome: 'ended', reason: 'replaced' });
    }
    webRtcLendMetric.count({ outcome: 'started', reason: 'handed_over' });
    locks
      .request(toLenderLockName(lenderId), () => {
        // A lender already replaced was counted as it was replaced.
        if (release(held)) {
          webRtcLendMetric.count({ outcome: 'ended', reason: 'lender_gone' });
        }
      })
      .catch((error: unknown) => {
        // Unwatched, the lend would outlive its lender, so it ends now. The relay tells the lender, which steps down so
        // the next tab lends.
        report.defect(error, {
          step: 'lender_lock',
          metric: webRtcLendMetric,
          reason: 'lender_lock',
          message: `${WORKER_LOG_TAG} Could not watch the WebRTC lender's lock`,
        });
        release(held);
      });
  }

  /** Releases `held` and lets go of it, so no released lend stays held. Returns whether the relay's current lend ended. */
  function release(held: HeldLend): boolean {
    if (current === held) {
      current = null;
    }
    return held.release();
  }
}
