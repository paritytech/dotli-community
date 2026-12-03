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
import { createStateMachine, type MachineTypes, type Transition } from '@dotli/shared';

import { FRAME_LOG_TAG } from '../kit/frameLogTag.js';
import { toElectionLockName, toLenderLockName, type WebRtcLendHandOver } from '../kit/webRtcLendHandOver.js';
import { webRtcLendMetric } from '../kit/webRtcLendMetric.js';
import type { WorkerStatus } from './watchWorkerStatus.js';

const report = createReporter({ flow: 'protocol' });

/**
 * Where the tab stands in the election. A withdrawn stand still ends before the tab stands again, so its own outcome
 * decides whether it was final: `withdrawing` is frozen and `rejoining` is resumed while it ends.
 */
type ElectionState =
  | { kind: 'standing'; stand: AbortController }
  | { kind: 'withdrawing'; thaw: AbortController }
  | { kind: 'rejoining' }
  | { kind: 'frozen'; thaw: AbortController }
  | { kind: 'out' };

/** How a stand ended: it withdrew as its signal fired, or it is out for good. */
type StandOutcome = { kind: 'withdrew' } | { kind: 'steppedDown' };

type ElectionEvent = { kind: 'froze' } | { kind: 'resumed' } | { kind: 'linkEnded' } | StandOutcome;

type ElectionMachine = MachineTypes<ElectionState, ElectionEvent>;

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

  const firstStand = new AbortController();
  const machine = createStateMachine<ElectionMachine>({
    initial: { kind: 'standing', stand: firstStand },
    handlers: {
      standing: {
        // A frozen tab cannot run its lend, and holding the lock would keep every other tab off WebRTC until it thaws.
        froze({ stand }, _event, transition) {
          freeze(transition);
          stand.abort();
        },
        linkEnded({ stand }, _event, { emitState }) {
          emitState({ kind: 'out' });
          stand.abort();
        },
        steppedDown: leave,
      },
      withdrawing: {
        resumed(_state, _event, { emitState }) {
          emitState({ kind: 'rejoining' });
        },
        withdrew({ thaw }, _event, { emitState }) {
          emitState({ kind: 'frozen', thaw });
        },
        // The stand ended for good before the freeze withdrew it.
        steppedDown: leaveFrozen,
        linkEnded: leaveFrozen,
      },
      rejoining: {
        froze(_state, _event, transition) {
          freeze(transition);
        },
        withdrew: standAgain,
        steppedDown: leave,
        linkEnded: leave,
      },
      frozen: {
        resumed: standAgain,
        linkEnded: leaveFrozen,
      },
      out: null,
    },
    onError: error => {
      report.defect(error, {
        step: 'transition',
        metric: webRtcLendMetric,
        reason: 'transition',
        message: `${FRAME_LOG_TAG} A transition of the WebRTC lend election failed`,
      });
    },
  });

  const stopWatchingLink = workerStatus.onEnd(() => {
    machine.update({ kind: 'linkEnded' });
  });
  page.addEventListener(
    'freeze',
    () => {
      machine.update({ kind: 'froze' });
    },
    { signal: listening.signal },
  );
  machine.update(standOnce(firstStand.signal));

  try {
    // Each phase but `out` waits on its stand or its thaw, so the machine settles only once the tab is out for good.
    await machine.await();
  } finally {
    listening.abort();
    stopWatchingLink();
  }

  /** Stands again at the back of the queue, with a new lender. */
  function standAgain(
    _state: ElectionState,
    _event: ElectionEvent,
    { emitState, update }: Transition<ElectionMachine>,
  ): void {
    const stand = new AbortController();
    emitState({ kind: 'standing', stand });
    update(standOnce(stand.signal));
  }

  /** Waits for the page to resume, while the stand the freeze withdrew still ends. */
  function freeze({ emitState, update }: Transition<ElectionMachine>): void {
    const thaw = new AbortController();
    update(waitForResume(thaw.signal));
    emitState({ kind: 'withdrawing', thaw });
  }

  /** Resolves once the page resumes, or once `signal` fires, which the `out` state ignores. */
  function waitForResume(signal: AbortSignal): Promise<ElectionEvent> {
    return new Promise(resolve => {
      const options = { once: true, signal };
      page.addEventListener('resume', () => resolve({ kind: 'resumed' }), options);
      signal.addEventListener('abort', () => resolve({ kind: 'resumed' }), { once: true });
    });
  }

  /** Stands once for the election, until the tab is out of it or `signal` fires. */
  async function standOnce(signal: AbortSignal): Promise<StandOutcome> {
    try {
      return await locks.request(electionLock, { signal }, () => holdElection(signal));
    } catch (error: unknown) {
      // Only the request itself rejects, as the tab withdraws while it waits for the lock. An engine may reject it with
      // an error of its own rather than the signal's reason.
      if (signal.aborted) {
        return { kind: 'withdrew' };
      }
      reportLendFailure(error);
      return { kind: 'steppedDown' };
    }
  }

  /**
   * Holds the election lock until the lend ends or `signal` fires. A withdrawal frees the lock at once, even while the
   * lender loads or makes its certificate, and the work left running stops before any hand-over. Whichever ends first
   * is the stand's outcome, so a lend that fails once the tab withdrew is no failure.
   */
  function holdElection(signal: AbortSignal): Promise<StandOutcome> {
    // A signal that fired after the lock was granted, before this ran, fires no `abort` for the race below.
    if (signal.aborted) {
      return Promise.resolve({ kind: 'withdrew' });
    }
    const withdrawn = new Promise<StandOutcome>(resolve => {
      signal.addEventListener(
        'abort',
        () => {
          resolve({ kind: 'withdrew' });
        },
        { once: true },
      );
    });
    const lent = lend(signal).then((): StandOutcome => ({ kind: 'steppedDown' }));
    return Promise.race([lent, withdrawn]).catch((error: unknown): StandOutcome => {
      reportLendFailure(error);
      return { kind: 'steppedDown' };
    });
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

function reportLendFailure(error: unknown): void {
  report.defect(error, {
    step: 'lend',
    metric: webRtcLendMetric,
    reason: 'lend',
    message: `${FRAME_LOG_TAG} Could not lend the worker this tab's WebRTC dialer`,
  });
}

/** Leaves the election for good while the page is frozen, so the wait for its resume goes too. */
function leaveFrozen(
  { thaw }: Extract<ElectionState, { kind: 'withdrawing' | 'frozen' }>,
  _event: ElectionEvent,
  { emitState }: Transition<ElectionMachine>,
): void {
  emitState({ kind: 'out' });
  thaw.abort();
}

function leave(_state: ElectionState, _event: ElectionEvent, { emitState }: Transition<ElectionMachine>): void {
  emitState({ kind: 'out' });
}
