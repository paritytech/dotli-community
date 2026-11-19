// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The worker's side of a WebRTC lend: it hears each tab's hand-over beside the tab's transport, lends the relay the
// tab's dialer, and ends the lend once the lender's page goes away, which frees the lock the lender held.

import type { RelayWebRtcDialer } from '@dotli/chains';
import { createReporter, defineCount } from '@dotli/metrics';

import { isWebRtcLendHandOver, toLenderLockName, type WebRtcLendHandOver } from '../kit/webRtcLendHandOver.js';
import type { ConnectEvent } from './createPortServer.js';
import type { WorkerPort } from './createWorkerLifecycle.js';
import type { WorkerScope } from './startProtocolWorker.js';
import { WORKER_LOG_TAG } from './workerLogTag.js';

/** A lend starting, a lend ending with its reason, or a lender whose lock could not be watched. */
const webRtcLendMetric = defineCount<'started' | 'ended' | 'error'>('webrtc.lend');

const report = createReporter({ flow: 'protocol' });

type Params = {
  /** The worker global, which hands the worker each tab's port. */
  scope: Pick<WorkerScope, 'addEventListener' | 'removeEventListener'>;
  /** The dialer the light client dials through, which holds the lend. */
  relay: Pick<RelayWebRtcDialer, 'lend' | 'release'>;
  /** Grants the worker a lender's lock once the lender's page lets it go. */
  locks: Pick<LockManager, 'request'>;
};

/**
 * Lends `relay` the dialer of each tab that hands one over, until that tab's page goes away or another tab lends. Its
 * `dispose` stops hearing tabs and their hand-overs, and is safe to call twice.
 */
export function acceptWebRtcLends({ scope, relay, locks }: Params): { dispose: () => void } {
  // Mirrors the relay's one lend, so a lend ends once in the count however it ends.
  let currentLenderId: string | null = null;
  const heardPorts: WorkerPort[] = [];

  scope.addEventListener('connect', hearTab);

  return { dispose };

  function hearTab(event: ConnectEvent): void {
    const port = event.ports[0];
    if (port === undefined) {
      return;
    }
    // The transport's own listener on the same port ignores the hand-over, and this one ignores the transport's frames.
    port.addEventListener('message', hearHandOver);
    heardPorts.push(port);
  }

  function hearHandOver({ data }: { readonly data: unknown }): void {
    if (isWebRtcLendHandOver(data)) {
      lend(data);
    }
  }

  function dispose(): void {
    scope.removeEventListener('connect', hearTab);
    for (const port of heardPorts.splice(0)) {
      port.removeEventListener('message', hearHandOver);
    }
  }

  function lend({ lenderId, port, certificateSha256 }: WebRtcLendHandOver): void {
    if (currentLenderId !== null) {
      webRtcLendMetric.count({ outcome: 'ended', reason: 'replaced' });
    }
    currentLenderId = lenderId;
    relay.lend({ lenderId, port, certificateSha256: new Uint8Array(certificateSha256) });
    webRtcLendMetric.count({ outcome: 'started', reason: 'handed_over' });
    locks
      .request(toLenderLockName(lenderId), () => {
        // A lender already replaced was counted as it was replaced.
        if (endLend(lenderId)) {
          webRtcLendMetric.count({ outcome: 'ended', reason: 'lender_gone' });
        }
      })
      .catch((error: unknown) => {
        // Unwatched, the lend would outlive its lender, so it ends now. The relay tells the lender, which steps down so
        // the next tab lends.
        report.defect(error, {
          step: 'lender_lock',
          metric: webRtcLendMetric,
          message: `${WORKER_LOG_TAG} Could not watch the WebRTC lender's lock`,
        });
        endLend(lenderId);
      });
  }

  /** Ends the lend of `lenderId`, and tells whether it was still the current one. */
  function endLend(lenderId: string): boolean {
    if (currentLenderId !== lenderId) {
      return false;
    }
    currentLenderId = null;
    relay.release(lenderId);
    return true;
  }
}
