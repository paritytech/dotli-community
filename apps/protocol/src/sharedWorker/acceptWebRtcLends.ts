// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The worker's side of a WebRTC lend: it hears each tab's hand-over beside the tab's transport, lends the relay the
// tab's dialer, and ends the lend once the lender's page goes away, which frees the lock the lender held, or once the
// worker lets go of the port the tab handed it over on, whichever comes first. On each tick it probes its lender on the
// tab's port, and ends the lend once a probe goes unanswered until the next tick, since a suspended page never frees
// its lock. While it holds no lend, it asks the tabs it serves, one in turn on each tick, to take the election by force
// and lend.

import type { RelayWebRtcDialer } from '@dotli/chains';
import { createReporter } from '@dotli/metrics';

import {
  isWebRtcLendHandOver,
  isWebRtcLendProbeAnswer,
  toLenderLockName,
  WEBRTC_LEND_ASK,
  WEBRTC_LEND_PROBE,
  type WebRtcLendAsk,
  type WebRtcLendHandOver,
  type WebRtcLendProbe,
} from '../kit/webRtcLendHandOver.js';
import { webRtcLendMetric } from '../kit/webRtcLendMetric.js';
import type { Ticker } from '../telemetry/createIntervalTicker.js';
import type { WorkerPort } from './createWorkerLifecycle.js';
import { WORKER_LOG_TAG } from './workerLogTag.js';

const report = createReporter({ flow: 'protocol' });

/**
 * A tab's worker port, on which the tab hands over its lend and answers probes, and the worker asks for a lend and
 * probes its lender. A `MessagePort` is one.
 */
type TabPort = WorkerPort & { postMessage(message: WebRtcLendAsk | WebRtcLendProbe): void };

/** A tab that connects to the worker, with its port first. */
type TabConnectEvent = { readonly ports: readonly TabPort[] };

type Params = {
  /** The worker global, which hands the worker each tab's port. */
  scope: {
    addEventListener(type: 'connect', listener: (event: TabConnectEvent) => void): void;
    removeEventListener(type: 'connect', listener: (event: TabConnectEvent) => void): void;
  };
  /** The dialer the light client dials through, which holds the lend. */
  relay: Pick<RelayWebRtcDialer, 'lend'>;
  /** Grants the worker a lender's lock once the lender's page lets it go. */
  locks: Pick<LockManager, 'request'>;
  /** Paces the probes of the lender and the asks for a lend. */
  startTicker: Ticker;
};

/** A lend the relay may still hold, with the port its tab handed it over on. */
type HeldLend = {
  tabPort: TabPort;
  release: () => boolean;
  /** Whether the probe posted on the last tick still waits for the lender's answer. */
  probed: boolean;
};

/**
 * Lends `relay` the dialer of each tab that hands one over, until that tab's page goes away, the worker lets go of the
 * tab's port, the lender leaves a probe unanswered from one tick of `startTicker` to the next, or another tab lends. On
 * each tick with no lend held since the tick before, and on the tick that ends a silent lender's lend, asks the next tab
 * in turn for one. Throws what `startTicker` throws.
 */
export function acceptWebRtcLends({ scope, relay, locks, startTicker }: Params) {
  const stopHearing = new AbortController();
  /** The last lend handed over, until it is released. The relay holds at most this one. */
  let current: HeldLend | null = null;
  /** Whether a lend was held at any point since the last tick. */
  let heldSinceTick = false;
  /** Each tab the worker serves, with how to ask it, in the order the next asks go. */
  const tabs = new Map<WorkerPort, () => void>();

  scope.addEventListener('connect', hearTab);
  const stopTicker = startTicker(onTick);

  return { endLendOf, dispose };

  /**
   * Ends the lend `tabPort` handed over, as the worker lets go of that port, and asks that tab for no more. Ends no lend
   * for a port that handed over none, or whose lend already ended or was replaced. Safe to repeat.
   */
  function endLendOf(tabPort: WorkerPort): void {
    tabs.delete(tabPort);
    if (current?.tabPort !== tabPort) {
      return;
    }
    // A lend already ended was counted as it ended.
    if (release(current)) {
      webRtcLendMetric.count({ outcome: 'ended', reason: 'port_let_go' });
    }
  }

  /** Stops hearing tabs and their hand-overs and stops asking for a lend. Leaves every lend as it is. Safe to repeat. */
  function dispose(): void {
    scope.removeEventListener('connect', hearTab);
    stopHearing.abort();
    stopTicker();
  }

  function hearTab(event: TabConnectEvent): void {
    const tabPort = event.ports[0];
    if (tabPort === undefined) {
      return;
    }
    tabs.set(tabPort, () => {
      tabPort.postMessage(WEBRTC_LEND_ASK);
    });
    // A tab's port also carries byte frames, so only a hand-over's or an answer's `kind` is acted on.
    tabPort.addEventListener(
      'message',
      ({ data }) => {
        if (isWebRtcLendHandOver(data)) {
          lend(tabPort, data);
        } else if (isWebRtcLendProbeAnswer(data) && current?.tabPort === tabPort) {
          current.probed = false;
        }
      },
      { signal: stopHearing.signal },
    );
  }

  /**
   * Probes the lender, or ends its lend and asks another tab once it left the last probe unanswered. With no lend held
   * since the last tick, asks the next tab in turn. A just-chosen lender needs a moment to hand over, and an asked tab
   * may ignore the ask, so each tick with no lend asks again.
   */
  function onTick(): void {
    const held = heldSinceTick;
    heldSinceTick = current !== null;
    if (current === null) {
      if (!held) {
        askNextTab(null);
      }
      return;
    }
    if (!current.probed) {
      current.probed = true;
      current.tabPort.postMessage(WEBRTC_LEND_PROBE);
      return;
    }
    // A page that runs answers from the message event even while hidden, so a lender silent for a whole tick is
    // suspended or stuck, and its lend is known dead.
    const silent = current;
    if (release(silent)) {
      webRtcLendMetric.count({ outcome: 'ended', reason: 'lender_silent' });
    }
    askNextTab(silent.tabPort);
  }

  /** Asks the next tab in turn for a lend, passing over `skipped` while another tab is served. */
  function askNextTab(skipped: WorkerPort | null): void {
    const served = [...tabs];
    const next = served.find(([tabPort]) => tabPort !== skipped) ?? served[0];
    if (next === undefined) {
      return;
    }
    const [tabPort, ask] = next;
    // To the back of the turn.
    tabs.delete(tabPort);
    tabs.set(tabPort, ask);
    ask();
  }

  /** Lends the relay the dialer `tabPort` handed over, holds it as the current lend, and watches its lender's lock. */
  function lend(tabPort: TabPort, { lenderId, port, certificateSha256 }: WebRtcLendHandOver): void {
    const { replaced, release: releaseLend } = relay.lend({
      port,
      certificateSha256: new Uint8Array(certificateSha256),
    });
    const held: HeldLend = { tabPort, release: releaseLend, probed: false };
    current = held;
    heldSinceTick = true;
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
