// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The tab's side of a WebRTC lend: of the tabs linked to one worker, the one that gets the election lock lends the
// worker its browser dialer over a port of its own, until its page goes away, its link to the worker ends or the worker
// ends the lend. A stand that ends any other way than with the link stands again after a wait, which grows while its
// attempts fail in a row. A tab whose page freezes withdraws from the election and stands again once its page resumes.
// A tab that waits for the lock as the worker asks for a lend takes the lock by force, and a tab whose lock is taken so
// stands again at the back of the queue. While it lends, a tab answers each of the worker's probes. A tab makes its
// lender, and with it its dialer, only once it holds the lock, so a tab that never lends never pays for a certificate.

import type { WebRtcLenderModule } from '@dotli/chains';
import type { Network } from '@dotli/config/fixed';
import { createReporter } from '@dotli/metrics';
import {
  createAsyncTaskPool,
  createStateMachine,
  realTimers,
  type MachineTypes,
  type Timers,
  type Transition,
} from '@dotli/shared';

import { FRAME_LOG_TAG } from '../kit/frameLogTag.js';
import {
  isWebRtcLendAsk,
  isWebRtcLendProbe,
  toElectionLockName,
  toLenderLockName,
  WEBRTC_LEND_PROBE_ANSWER,
  type WebRtcLendHandOver,
  type WebRtcLendProbeAnswer,
} from '../kit/webRtcLendHandOver.js';
import { webRtcLendMetric } from '../kit/webRtcLendMetric.js';
import type { WorkerStatus } from './watchWorkerStatus.js';

const report = createReporter({ flow: 'protocol' });

// A stand tries again after this wait, which doubles with each attempt that fails in a row up to the cap.
const FIRST_RETRY_MS = 5_000;
const LAST_RETRY_MS = 5 * 60_000;

/**
 * Where the tab stands in the election. A stand `waiting` for the lock takes it by force once `steal` fires, and is
 * `standing` once it holds the lock or takes it, and while it waits to try again. A withdrawn stand still ends before
 * the tab stands again: `withdrawing` is frozen and `rejoining` is resumed while it ends.
 */
type ElectionState =
  | { kind: 'waiting'; stand: AbortController; steal: AbortController }
  | { kind: 'standing'; stand: AbortController }
  | { kind: 'withdrawing'; thaw: AbortController }
  | { kind: 'rejoining' }
  | { kind: 'frozen'; thaw: AbortController }
  | { kind: 'out' };

/** How a stand ended: it withdrew as its signal fired, another tab took its lock by force, or its lend ended. */
type StandOutcome = { kind: 'withdrew' } | { kind: 'stolen' } | { kind: 'lendEnded' };

/** How one attempt of a stand ended. A failed attempt was reported, or its dialer reported why it has no certificate. */
type AttemptOutcome = StandOutcome | { kind: 'failed' };

type ElectionEvent =
  | { kind: 'froze' }
  | { kind: 'resumed' }
  | { kind: 'linkEnded' }
  | { kind: 'asked' }
  | { kind: 'queued'; steal: AbortController }
  | { kind: 'elected' }
  | StandOutcome;

type ElectionMachine = MachineTypes<ElectionState, ElectionEvent>;

type StandParams = {
  /** Fires as the tab withdraws from the election. */
  stand: AbortSignal;
  update: Transition<ElectionMachine>['update'];
};

type Params = {
  locks: Pick<LockManager, 'request'>;
  /**
   * The tab's port to the worker, which the hand-over and the answers to probes travel on, and the worker's ask and
   * probes come in on.
   */
  workerPort: {
    postMessage(handOver: WebRtcLendHandOver, transfer: Transferable[]): void;
    postMessage(answer: WebRtcLendProbeAnswer): void;
    addEventListener(
      type: 'message',
      listener: (event: MessageEvent<unknown>) => void,
      options: AddEventListenerOptions,
    ): void;
  };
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
  /** The timers the waits between attempts run on. */
  timers?: Pick<Timers, 'setTimeout' | 'clearTimeout'>;
};

/**
 * Stands this tab for the election of the worker's lender, and lends the worker this tab's dialer once elected, until
 * the link ends. A stand that fails, whose dialer has no certificate or whose lend the worker ended frees the lock, so
 * the next tab tries, and stands again after a wait. The wait starts at 5 s and doubles up to 5 min while attempts fail
 * in a row, and starts again at 5 s once a lend ended.
 *
 * A tab whose page freezes withdraws, whether it waits for the lock, waits to try again, makes its lender or lends, and
 * stands again at once with a new lender once its page resumes. A tab that waits for the lock as the worker asks for a
 * lend takes the lock by force, and a tab whose lock another tab takes stops its lend and stands again at once at the
 * back of the queue. While it lends, the tab answers each of the worker's probes at once.
 *
 * Resolves once the link ends and the tab's stand has ended. Every failed attempt is reported.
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
  timers = realTimers,
}: Params): Promise<void> {
  const electionLock = toElectionLockName(network, workerUrl);
  // Removes the page's and the port's listeners once the tab is out for good.
  const listening = new AbortController();
  // A stand's attempts never overlap, even once a withdrawal abandons one that runs on.
  const stands = createAsyncTaskPool({
    poolSize: 1,
    retryCount: Number.POSITIVE_INFINITY,
    retryDelay: retry => Math.min(FIRST_RETRY_MS * 2 ** retry, LAST_RETRY_MS),
    holdSlotOnAbort: true,
    timers,
  });

  const firstStand = new AbortController();
  const machine = createStateMachine<ElectionMachine>({
    initial: { kind: 'standing', stand: firstStand },
    handlers: {
      waiting: {
        // The worker has no lend, so the holder ahead of this tab is suspended, orphaned or slow to lend.
        asked({ stand, steal }, _event, { emitState }) {
          emitState({ kind: 'standing', stand });
          steal.abort();
        },
        elected({ stand }, _event, { emitState }) {
          emitState({ kind: 'standing', stand });
        },
        queued: queueAttempt,
        froze: withdrawOnFreeze,
        linkEnded: leaveStand,
        stolen: standAgainAfterSteal,
        lendEnded: standAgainLater,
      },
      standing: {
        queued: queueAttempt,
        froze: withdrawOnFreeze,
        linkEnded: leaveStand,
        stolen: standAgainAfterSteal,
        lendEnded: standAgainLater,
      },
      withdrawing: {
        resumed(_state, _event, { emitState }) {
          emitState({ kind: 'rejoining' });
        },
        withdrew: endWithdrawal,
        // The stand ended on its own before the freeze withdrew it.
        stolen: endWithdrawal,
        lendEnded: endWithdrawal,
        linkEnded: leaveFrozen,
      },
      rejoining: {
        froze(_state, _event, transition) {
          freeze(transition);
        },
        withdrew: standAgain,
        stolen: standAgain,
        lendEnded: standAgainLater,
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
  workerPort.addEventListener(
    'message',
    ({ data }) => {
      if (isWebRtcLendAsk(data)) {
        machine.update({ kind: 'asked' });
      }
    },
    { signal: listening.signal },
  );
  machine.update(runStand({ stand: firstStand.signal, update: machine.update }, 0));

  try {
    // Each phase but `out` waits on its stand or its thaw, so the machine settles only once the tab is out for good.
    await machine.await();
  } finally {
    listening.abort();
    stopWatchingLink();
  }

  /** Stands again at the back of the queue, with a new lender. */
  function standAgain(_state: ElectionState, _event: ElectionEvent, transition: Transition<ElectionMachine>): void {
    startStand(transition, 0);
  }

  /** Stands again once the first wait passed, since a lend that ended has nothing left to retry at once. */
  function standAgainLater(
    _state: ElectionState,
    _event: ElectionEvent,
    transition: Transition<ElectionMachine>,
  ): void {
    startStand(transition, FIRST_RETRY_MS);
  }

  function startStand({ emitState, update }: Transition<ElectionMachine>, delay: number): void {
    const stand = new AbortController();
    emitState({ kind: 'standing', stand });
    update(runStand({ stand: stand.signal, update }, delay));
  }

  /** Stops the lend of a stand whose lock another tab took, whose callback runs on, and stands again at once. */
  function standAgainAfterSteal(
    state: Extract<ElectionState, { kind: 'waiting' | 'standing' }>,
    event: ElectionEvent,
    transition: Transition<ElectionMachine>,
  ): void {
    standAgain(state, event, transition);
    state.stand.abort();
  }

  function queueAttempt(
    { stand }: Extract<ElectionState, { kind: 'waiting' | 'standing' }>,
    { steal }: Extract<ElectionEvent, { kind: 'queued' }>,
    { emitState }: Transition<ElectionMachine>,
  ): void {
    emitState({ kind: 'waiting', stand, steal });
  }

  /** A frozen tab cannot run its lend, and holding the lock would keep every other tab off WebRTC until it thaws. */
  function withdrawOnFreeze(
    { stand }: Extract<ElectionState, { kind: 'waiting' | 'standing' }>,
    _event: ElectionEvent,
    transition: Transition<ElectionMachine>,
  ): void {
    freeze(transition);
    stand.abort();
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

  /**
   * Runs a stand after `delay`, trying again after each failed attempt, until its lend ends, another tab takes its lock
   * or `stand` fires.
   */
  function runStand(params: StandParams, delay: number): Promise<ElectionEvent> {
    return stands
      .call(() => standOnce(params), { signal: params.stand, delay })
      .catch(async () => {
        // With no limit on the attempts, the call rejects only as `stand` fires, at once, while an attempt it abandons
        // still runs on and holds the lock.
        await stands.settle();
        return { kind: 'withdrew' };
      });
  }

  /**
   * Stands once for the election, until the tab is out of it or `stand` fires. Sends `queued` as it asks for the lock
   * and `elected` as the lock is granted. Takes the lock by force once the `steal` it queued with fires while it still
   * waits for the lock. Rejects once the attempt failed, so the pool tries again.
   */
  async function standOnce({ stand, update }: StandParams): Promise<StandOutcome> {
    const steal = new AbortController();
    update({ kind: 'queued', steal });
    const outcome = await locks
      .request(electionLock, { signal: AbortSignal.any([stand, steal.signal]) }, () => {
        update({ kind: 'elected' });
        return holdElection(stand);
      })
      .catch((error: unknown) =>
        // `steal` fires only while the machine waits, and `elected` leaves that state as the lock is granted, so a
        // stand whose `steal` fired was never granted the lock.
        steal.signal.aborted && !stand.aborted ? stealElection(stand) : toEndedStand(error, stand),
      );
    if (outcome.kind === 'failed') {
      // The failure was reported where it happened, so this only tells the pool to try again.
      throw new Error(`${FRAME_LOG_TAG} A stand for the WebRTC lend ended without a lend`);
    }
    return outcome;
  }

  /** Takes the election lock by force, which is granted at once, so it needs no signal and an engine refuses one. */
  async function stealElection(stand: AbortSignal): Promise<AttemptOutcome> {
    try {
      return await locks.request(electionLock, { steal: true }, () => holdElection(stand));
    } catch (error: unknown) {
      return toEndedStand(error, stand);
    }
  }

  /** How a stand whose lock request rejected with `error` ended. Reports any end but a withdrawal or a steal. */
  function toEndedStand(error: unknown, stand: AbortSignal): AttemptOutcome {
    // The tab withdrew while it waited for the lock. An engine may reject with an error of its own rather than the
    // signal's reason.
    if (stand.aborted) {
      return { kind: 'withdrew' };
    }
    // Another tab took the lock by force. The engine rejects the holder's request while its callback runs on.
    if (error instanceof DOMException && error.name === 'AbortError') {
      return { kind: 'stolen' };
    }
    reportLendFailure(error);
    return { kind: 'failed' };
  }

  /**
   * Holds the election lock until the lend ends or `signal` fires. A withdrawal frees the lock at once, even while the
   * lender loads or makes its certificate, and the work left running stops before any hand-over. Whichever ends first
   * is the stand's outcome, so a lend that fails once the tab withdrew is no failure.
   */
  function holdElection(signal: AbortSignal): Promise<AttemptOutcome> {
    // A signal that fired after the lock was granted, before this ran, fires no `abort` for the race below.
    if (signal.aborted) {
      return Promise.resolve({ kind: 'withdrew' });
    }
    const withdrawn = new Promise<AttemptOutcome>(resolve => {
      signal.addEventListener(
        'abort',
        () => {
          resolve({ kind: 'withdrew' });
        },
        { once: true },
      );
    });
    const lent = lend(signal).then((handedOver): AttemptOutcome => ({ kind: handedOver ? 'lendEnded' : 'failed' }));
    return Promise.race([lent, withdrawn]).catch((error: unknown): AttemptOutcome => {
      reportLendFailure(error);
      return { kind: 'failed' };
    });
  }

  /**
   * Lends until the link or the lend ends or `signal` fires, holding the lender lock as long. Resolves with whether the
   * hand-over went out. Rejects as making the lender or lending fails.
   */
  async function lend(signal: AbortSignal): Promise<boolean> {
    let lenderModule: Awaited<ReturnType<typeof loadLender>>;
    try {
      lenderModule = await loadLender();
    } catch (error: unknown) {
      // The network or a deploy lost the chunk. Ending the attempt frees the lock, so the next tab tries, and a later
      // attempt may load the chunk.
      report.expected(error, {
        step: 'load_lender',
        metric: webRtcLendMetric,
        reason: 'load_lender',
        message: `${FRAME_LOG_TAG} Could not load the WebRTC lender, so this attempt to lend ends`,
      });
      return false;
    }
    // A tab that withdrew meanwhile already gave up the election, so it makes no lender.
    if (signal.aborted) {
      return false;
    }
    const lender = lenderModule.createWebRtcLender();
    const certificateSha256 = await lender.certificateSha256;
    // The dialer reported why it has none.
    if (certificateSha256 === null) {
      return false;
    }
    const lenderId = createLenderId();
    // The hand-over goes out while this tab holds its lender lock, so the worker's request for it waits until this page
    // goes away or the lend ends. A lend that fails to start frees it too.
    return locks.request(toLenderLockName(lenderId), async () => {
      // A tab that withdrew while it made its certificate or waited for this lock hands nothing over.
      if (signal.aborted) {
        return false;
      }
      const { port1, port2 } = new MessageChannel();
      const handOver: WebRtcLendHandOver = {
        kind: 'webrtc-lend',
        lenderId,
        certificateSha256: certificateSha256.slice().buffer,
        port: port2,
      };
      // A hidden page runs its timers about once a minute but handles a message at once, so the answer comes from the
      // probe's own event.
      const lending = new AbortController();
      workerPort.addEventListener(
        'message',
        ({ data }) => {
          if (isWebRtcLendProbe(data)) {
            workerPort.postMessage(WEBRTC_LEND_PROBE_ANSWER);
          }
        },
        { signal: AbortSignal.any([signal, lending.signal]) },
      );
      workerPort.postMessage(handOver, [port2, handOver.certificateSha256]);
      try {
        await lender.lend(port1, { signal });
      } finally {
        lending.abort();
      }
      return true;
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

/** Waits for the page to resume, now that the stand the freeze withdrew has ended. */
function endWithdrawal(
  { thaw }: Extract<ElectionState, { kind: 'withdrawing' }>,
  _event: ElectionEvent,
  { emitState }: Transition<ElectionMachine>,
): void {
  emitState({ kind: 'frozen', thaw });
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

/** Leaves the election for good, and ends the stand. */
function leaveStand(
  { stand }: Extract<ElectionState, { kind: 'waiting' | 'standing' }>,
  _event: ElectionEvent,
  { emitState }: Transition<ElectionMachine>,
): void {
  emitState({ kind: 'out' });
  stand.abort();
}
