// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The worker's side of a WebRTC lend: it hears each tab's hand-over beside the tab's transport, lends the relay the
// tab's dialer, and ends the lend once the lender's page goes away, which frees the lock the lender held, or once the
// worker lets go of the port the tab handed it over on, whichever comes first. On each tick it probes its lender on the
// tab's port, and ends the lend once a probe goes unanswered until the next tick, since a suspended page never frees
// its lock. Once it held no lend for a whole tick, it asks the tabs it serves, one in turn on each tick, to take the
// election by force and lend.

import type { RelayWebRtcDialer } from '@dotli/chains';
import { createReporter } from '@dotli/metrics';
import { createStateMachine, type HandlerOf, type MachineTypes, type Transition } from '@dotli/shared';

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
type HeldLend = { tabPort: TabPort; release: () => boolean };

/**
 * The worker's lend. `waiting` held a lend since the last tick, or the worker just started, so it asks no tab until a
 * whole tick passes with no lend. `asking` asks a tab on each tick. `lent` probes its lender on each tick, and `probe`
 * says whether the last probe still waits for its answer.
 */
type LendState =
  | { kind: 'waiting' }
  | { kind: 'asking' }
  | { kind: 'lent'; held: HeldLend; probe: 'none' | 'sent' }
  | { kind: 'disposed' };

type LendEvent =
  | { kind: 'ticked' }
  | { kind: 'handedOver'; held: HeldLend; lenderId: string }
  | { kind: 'answered'; tabPort: WorkerPort }
  | { kind: 'lenderGone'; held: HeldLend }
  | { kind: 'lockUnwatched'; held: HeldLend }
  | { kind: 'portLetGo'; tabPort: WorkerPort }
  | { kind: 'disposed' };

type LendMachine = MachineTypes<LendState, LendEvent>;

/**
 * Lends `relay` the dialer of each tab that hands one over, until that tab's page goes away, the worker lets go of the
 * tab's port, the lender leaves a probe unanswered from one tick of `startTicker` to the next, or another tab lends. On
 * each tick that follows a whole tick with no lend, and on the tick that ends a silent lender's lend, asks the next tab
 * in turn for one. Throws what `startTicker` throws.
 */
export function acceptWebRtcLends({ scope, relay, locks, startTicker }: Params) {
  const stopHearing = new AbortController();
  /** Each tab the worker serves, with how to ask it, in the order the next asks go. */
  const tabs = new Map<WorkerPort, () => void>();

  const lendTo: HandlerOf<LendMachine, 'waiting' | 'asking' | 'lent', 'handedOver'> = (
    _state,
    { held, lenderId },
    { emitState, update },
  ) => {
    emitState({ kind: 'lent', held, probe: 'none' });
    watchLender(held, lenderId, update);
  };
  const endGoneLender: HandlerOf<LendMachine, 'waiting' | 'asking' | 'lent', 'lenderGone'> = (
    state,
    { held },
    transition,
  ) => {
    // A lender already replaced or let go was counted as it ended.
    if (endHeld(state, held, transition)) {
      webRtcLendMetric.count({ outcome: 'ended', reason: 'lender_gone' });
    }
  };
  // Unwatched, the lend would outlive its lender, so it ends now. The relay tells the lender, which steps down so the
  // next tab lends.
  const endUnwatched: HandlerOf<LendMachine, 'waiting' | 'asking' | 'lent', 'lockUnwatched'> = (
    state,
    { held },
    transition,
  ) => {
    endHeld(state, held, transition);
  };
  const toDisposed: HandlerOf<LendMachine, 'waiting' | 'asking' | 'lent', 'disposed'> = (
    _state,
    _event,
    { emitState },
  ) => {
    emitState({ kind: 'disposed' });
  };

  const machine = createStateMachine<LendMachine>({
    initial: { kind: 'waiting' },
    handlers: {
      waiting: {
        ticked(_state, _event, { emitState }) {
          emitState({ kind: 'asking' });
        },
        handedOver: lendTo,
        lenderGone: endGoneLender,
        lockUnwatched: endUnwatched,
        disposed: toDisposed,
      },
      asking: {
        // A just-chosen lender needs a moment to hand over, and an asked tab may ignore the ask, so each tick asks again.
        ticked() {
          askNextTab(null);
        },
        handedOver: lendTo,
        lenderGone: endGoneLender,
        lockUnwatched: endUnwatched,
        disposed: toDisposed,
      },
      lent: {
        ticked({ held, probe }, _event, { emitState }) {
          switch (probe) {
            case 'none':
              emitState({ kind: 'lent', held, probe: 'sent' });
              held.tabPort.postMessage(WEBRTC_LEND_PROBE);
              return;
            case 'sent':
              // A page that runs answers from the message event even while hidden, so a lender silent for a whole tick
              // is suspended or stuck, and its lend is known dead.
              emitState({ kind: 'waiting' });
              if (held.release()) {
                webRtcLendMetric.count({ outcome: 'ended', reason: 'lender_silent' });
              }
              askNextTab(held.tabPort);
              return;
          }
        },
        answered({ held }, { tabPort }, { emitState }) {
          if (held.tabPort === tabPort) {
            emitState({ kind: 'lent', held, probe: 'none' });
          }
        },
        portLetGo({ held }, { tabPort }, { emitState }) {
          if (held.tabPort !== tabPort) {
            return;
          }
          emitState({ kind: 'waiting' });
          // A lend already ended was counted as it ended.
          if (held.release()) {
            webRtcLendMetric.count({ outcome: 'ended', reason: 'port_let_go' });
          }
        },
        handedOver: lendTo,
        lenderGone: endGoneLender,
        lockUnwatched: endUnwatched,
        disposed: toDisposed,
      },
      disposed: null,
    },
    onError: error => {
      report.defect(error, {
        step: 'transition',
        metric: webRtcLendMetric,
        reason: 'transition',
        message: `${WORKER_LOG_TAG} A transition of the WebRTC lend failed`,
      });
    },
  });

  scope.addEventListener('connect', hearTab);
  const stopTicker = startTicker(() => {
    machine.update({ kind: 'ticked' });
  });

  return { endLendOf, dispose };

  /**
   * Ends the lend `tabPort` handed over, as the worker lets go of that port, and asks that tab for no more. Ends no lend
   * for a port that handed over none, or whose lend already ended or was replaced. Safe to repeat.
   */
  function endLendOf(tabPort: WorkerPort): void {
    tabs.delete(tabPort);
    machine.update({ kind: 'portLetGo', tabPort });
  }

  /** Stops hearing tabs and their hand-overs and stops asking for a lend. Leaves every lend as it is. Safe to repeat. */
  function dispose(): void {
    scope.removeEventListener('connect', hearTab);
    stopHearing.abort();
    stopTicker();
    machine.update({ kind: 'disposed' });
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
        } else if (isWebRtcLendProbeAnswer(data)) {
          machine.update({ kind: 'answered', tabPort });
        }
      },
      { signal: stopHearing.signal },
    );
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

  /** Lends the relay the dialer `tabPort` handed over, and holds it as the current lend. */
  function lend(tabPort: TabPort, { lenderId, port, certificateSha256 }: WebRtcLendHandOver): void {
    const { replaced, release } = relay.lend({
      port,
      certificateSha256: new Uint8Array(certificateSha256),
    });
    if (replaced) {
      webRtcLendMetric.count({ outcome: 'ended', reason: 'replaced' });
    }
    webRtcLendMetric.count({ outcome: 'started', reason: 'handed_over' });
    machine.update({ kind: 'handedOver', held: { tabPort, release }, lenderId });
  }

  /** Tells the machine once the lender's page goes away, which frees its lock, or once its lock cannot be watched. */
  function watchLender(held: HeldLend, lenderId: string, update: Transition<LendMachine>['update']): void {
    locks
      .request(toLenderLockName(lenderId), () => {
        update({ kind: 'lenderGone', held });
      })
      .catch((error: unknown) => {
        report.defect(error, {
          step: 'lender_lock',
          metric: webRtcLendMetric,
          reason: 'lender_lock',
          message: `${WORKER_LOG_TAG} Could not watch the WebRTC lender's lock`,
        });
        update({ kind: 'lockUnwatched', held });
      });
  }
}

/**
 * Releases `held`, and stops holding it when it is the current lend. The relay leaves a lend it already let go of
 * alone. Returns whether the relay's current lend ended.
 */
function endHeld(state: LendState, held: HeldLend, { emitState }: Transition<LendMachine>): boolean {
  if (state.kind === 'lent' && state.held === held) {
    emitState({ kind: 'waiting' });
  }
  return held.release();
}
