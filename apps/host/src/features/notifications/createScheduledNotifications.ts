// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// Any tab on the product origin fires a past-due record, and the delete that claims it lets one tab only show it. A
// hidden tab lags by an offset so a visible sibling claims it first.

import type { ProductId } from '@parity/truapi';
import type { scheduledNotifications, ScheduledNotificationRecord } from '@dotli/storage';
import type { NotificationScope } from '@dotli/storage/notification-activations';
import { createReporter, defineCount } from '@dotli/metrics';
import {
  createStateMachine,
  log,
  listen,
  listenForDocumentVisible,
  realTimers,
  type HandlerOf,
  type MachineTypes,
  type Timers,
  type Transition,
  type VisibilitySource,
} from '@dotli/shared';
import type { ShowNotification } from '@dotli/ui';
import { pagePoll, type Poll } from '../../kit/pagePoll.js';
import { claimScheduledNotification } from './claimScheduledNotification.js';
import { createNotificationsPollReport, type PollStep } from './createNotificationsPollReport.js';

const report = createReporter({ flow: 'notifications' });

/** Count. A transition of the scheduler threw. Tagged `outcome` (error) and `reason` (the error's name). */
const notificationsTransitionMetric = defineCount<'error'>('notifications.transition');

export type ScheduleNotificationResult = { ok: true; id: number } | { ok: false; error: 'ScheduleLimitReached' };

type ScheduledPush = Extract<ScheduledNotificationRecord, { kind: 'push' }>;

type ScheduleRequest = {
  productId: ProductId;
  title: string;
  text: string;
  deeplink: string | null;
  activation?: ScheduledPush['activation'];
  scheduledAt: number | null;
};

type GameReminderRequest = Pick<ScheduleRequest, 'productId' | 'title' | 'text'> & { scheduledAt: number };

export type ScheduledNotificationStore = typeof scheduledNotifications;

export type ScheduledNotificationsParams = {
  /** Where scheduled notifications persist. */
  store: ScheduledNotificationStore;
  /** Shows a notification that is due. */
  show: ShowNotification;
  /** Whether this tab can claim a notification owned by an authenticated account. */
  canDeliver?: (scope: NotificationScope) => boolean;
  /** Displays a push whose route stays opaque to the host. */
  presentPush?: (record: Omit<ScheduledPush, 'hostId' | 'kind'>, browserNotification: boolean) => Promise<void>;
  /** Undefined where the browser has no Web Locks. */
  locks: Pick<LockManager, 'request'> | undefined;
  /** Opens a channel to the other tabs of this origin. */
  openChannel: (name: string) => WakeChannel;
  /** The document, whose visibility sets how late a due notification may show. */
  visibility: VisibilitySource;
  /** The window, whose `pagehide` stops the poller and whose restoring `pageshow` starts it again. */
  lifecycle: EventTarget;
  /** The clock that tells which notifications fell due. The page's own by default. */
  timers?: Pick<Timers, 'now'>;
  /** The poller's repeating tick. The page's interval by default. */
  poll?: Poll;
};

export type ScheduledNotifications = ReturnType<typeof createScheduledNotifications>;

/** The scheduler's channel to the other tabs. A `BroadcastChannel` is one. */
type WakeChannel = Pick<BroadcastChannel, 'postMessage' | 'close' | 'onmessage'>;

/** A round's step. A step's events carry the `Round` value they were started for. */
type Round =
  | { kind: 'removingStale' }
  | { kind: 'listing' }
  // Claims the first of `due`.
  | { kind: 'claiming'; due: readonly [ScheduledNotificationRecord, ...ScheduledNotificationRecord[]] };

type ClaimingRound = Extract<Round, { kind: 'claiming' }>;

/**
 * What the scheduler holds from `init` to `dispose`: its page listeners, and a lifetime that aborts on dispose, so a
 * claim in flight starts no delete.
 */
type Page = { stopListening: () => void; lifetime: AbortController };

/** A shown page holds the channel. */
type SchedulerState =
  | { kind: 'uninitialized' }
  | { kind: 'idle'; page: Page; channel: WakeChannel }
  | { kind: 'polling'; page: Page; channel: WakeChannel; stopPoll: () => void }
  | {
      kind: 'ticking';
      page: Page;
      channel: WakeChannel;
      stopPoll: () => void;
      round: Round;
      /**
       * A notification may have been scheduled meanwhile, here or in another tab, so the round's list may predate it and
       * an empty list does not stop the poller.
       */
      rescan: boolean;
    }
  | { kind: 'hidden'; page: Page }
  | { kind: 'disposed' };

type TickingState = Extract<SchedulerState, { kind: 'ticking' }>;

/** The kinds of a shown page. */
type AwakeState = Extract<SchedulerState, { kind: 'idle' | 'polling' | 'ticking' }>;

type SchedulerEvent =
  | { kind: 'initialized' }
  | { kind: 'ticked' }
  | { kind: 'woken' }
  | { kind: 'scheduled' }
  | { kind: 'pageHidden' }
  | { kind: 'pageRestored' }
  | { kind: 'disposed' }
  | { kind: 'staleRemoved'; round: Round }
  | { kind: 'staleRemoveFailed'; round: Round; error: unknown }
  | { kind: 'listed'; round: Round; records: readonly ScheduledNotificationRecord[] }
  | { kind: 'listFailed'; round: Round; error: unknown }
  | {
      kind: 'claimed';
      round: ClaimingRound;
      record: ScheduledNotificationRecord;
      removed: boolean;
      claimedAt: number;
    }
  | { kind: 'claimFailed'; round: ClaimingRound; error: unknown };

type SchedulerEffect =
  | { kind: 'started' }
  | { kind: 'stepSucceeded'; step: PollStep }
  | { kind: 'stepFailed'; step: PollStep; error: unknown }
  /** Shows `record`, with no OS notification when the user `missed` it. */
  | { kind: 'fired'; record: ScheduledNotificationRecord; missed: boolean }
  /** Wakes the other tabs, since a notification was scheduled. A cancel or a fire only shrinks the store. */
  | { kind: 'posted'; channel: WakeChannel }
  | { kind: 'channelClosed'; channel: WakeChannel }
  /** The poller or the page listeners let go of. */
  | { kind: 'stopped'; stop: () => void }
  | { kind: 'lifetimeEnded'; lifetime: AbortController };

type SchedulerMachine = MachineTypes<SchedulerState, SchedulerEvent, SchedulerEffect>;

export const SCHEDULED_NOTIFICATIONS_POLL_INTERVAL_MS = 1_000;

/** Builds the scheduler over `store`, showing each due notification through `show`. Building it never throws. */
export function createScheduledNotifications({
  store,
  show,
  canDeliver,
  presentPush,
  locks,
  openChannel,
  visibility,
  lifecycle,
  timers = realTimers,
  poll = pagePoll,
}: ScheduledNotificationsParams) {
  /** Moves the round on to listing once the stale records are gone. */
  const listAfterStale: HandlerOf<SchedulerMachine, 'ticking', 'staleRemoved'> = (state, { round }, transition) => {
    if (round !== state.round) {
      return;
    }
    transition.emitSideEffect({ kind: 'stepSucceeded', step: 'remove_stale' });
    runStep({ ...state, round: { kind: 'listing' } }, transition);
  };
  /** Moves the round on to listing anyway, so a failing delete never holds back the records that are due. */
  const listAfterStaleFailed: HandlerOf<SchedulerMachine, 'ticking', 'staleRemoveFailed'> = (
    state,
    { round, error },
    transition,
  ) => {
    if (round !== state.round) {
      return;
    }
    transition.emitSideEffect({ kind: 'stepFailed', step: 'remove_stale', error });
    runStep({ ...state, round: { kind: 'listing' } }, transition);
  };
  /** Claims the listed records that fell due. A tick that lists none stops the poller. */
  const claimListed: HandlerOf<SchedulerMachine, 'ticking', 'listed'> = (state, { round, records }, transition) => {
    if (round !== state.round) {
      return;
    }
    transition.emitSideEffect({ kind: 'stepSucceeded', step: 'list_pending' });
    const eligible = records.filter(record => record.kind !== 'push' || owns(record.activation));
    if (eligible.length === 0 && !state.rescan) {
      transition.emitState({ kind: 'idle', page: state.page, channel: state.channel });
      transition.emitSideEffect({ kind: 'stopped', stop: state.stopPoll });
      return;
    }
    // A hidden tab fires only records 300 ms past due, giving a visible tab first crack at the lock.
    const cutoff = timers.now() - (visibility.visibilityState === 'visible' ? 0 : 300);
    claimNext(
      state,
      eligible.filter(r => r.scheduledAt <= cutoff),
      transition,
    );
  };
  const endFailedList: HandlerOf<SchedulerMachine, 'ticking', 'listFailed'> = (state, { round, error }, transition) => {
    if (round !== state.round) {
      return;
    }
    transition.emitSideEffect({ kind: 'stepFailed', step: 'list_pending', error });
    endRound(state, transition);
  };
  /**
   * Shows a record this tab removed, whatever round claimed it and also once the scheduler is disposed, since the
   * delete is what claims it and the store no longer holds it for anyone else.
   */
  const fireClaimed: HandlerOf<SchedulerMachine, AwakeState['kind'] | 'hidden' | 'disposed', 'claimed'> = (
    _state,
    { record, removed, claimedAt },
    { emitSideEffect },
  ) => {
    if (!removed) {
      return;
    }
    // A hidden tab's throttled poller may wake only once a minute, so a record claimed within that minute counts as on
    // time, and one claimed later is one the user missed.
    emitSideEffect({ kind: 'fired', record, missed: claimedAt - record.scheduledAt > 60_000 });
  };
  /** Shows the claimed record, then claims the next due one when the claim is this round's. */
  const settleClaim: HandlerOf<SchedulerMachine, 'ticking', 'claimed'> = (state, event, transition) => {
    fireClaimed(state, event, transition);
    if (event.round !== state.round) {
      return;
    }
    const [, ...rest] = event.round.due;
    transition.emitSideEffect({ kind: 'stepSucceeded', step: 'claim' });
    claimNext(state, rest, transition);
  };
  /** Claims the next due record, leaving the one whose claim failed for a later round. */
  const skipFailedClaim: HandlerOf<SchedulerMachine, 'ticking', 'claimFailed'> = (
    state,
    { round, error },
    transition,
  ) => {
    if (round !== state.round) {
      return;
    }
    const [, ...rest] = round.due;
    transition.emitSideEffect({ kind: 'stepFailed', step: 'claim', error });
    claimNext(state, rest, transition);
  };
  /** Stops the poller, since IDB starts closing as the page unloads, and closes the channel, which a restore reopens. */
  const hide: HandlerOf<SchedulerMachine, AwakeState['kind'], 'pageHidden'> = (state, _event, transition) => {
    transition.emitState({ kind: 'hidden', page: state.page });
    stopWaking(state, transition);
  };
  const shutDown: HandlerOf<SchedulerMachine, AwakeState['kind'] | 'hidden', 'disposed'> = (
    state,
    _event,
    transition,
  ) => {
    transition.emitState({ kind: 'disposed' });
    transition.emitSideEffect({ kind: 'lifetimeEnded', lifetime: state.page.lifetime });
    transition.emitSideEffect({ kind: 'stopped', stop: state.page.stopListening });
    // A hidden page's poller and channel stopped as it hid.
    if (state.kind !== 'hidden') {
      stopWaking(state, transition);
    }
  };
  const pollReport = createNotificationsPollReport();
  const machine = createStateMachine<SchedulerMachine>({
    initial: { kind: 'uninitialized' },
    handlers: {
      uninitialized: {
        initialized(_state, _event, transition) {
          const page = { stopListening: listenForPage(transition.update), lifetime: new AbortController() };
          const channel = openWakeChannel(transition.update);
          transition.emitSideEffect({ kind: 'started' });
          startRound({ page, channel, stopPoll: startPoll(transition.update) }, transition);
        },
        disposed(_state, _event, { emitState }) {
          emitState({ kind: 'disposed' });
        },
      },
      idle: {
        woken(state, _event, transition) {
          startPolling(state, transition);
        },
        scheduled(state, _event, transition) {
          startPolling(state, transition);
          transition.emitSideEffect({ kind: 'posted', channel: state.channel });
        },
        claimed: fireClaimed,
        pageHidden: hide,
        disposed: shutDown,
      },
      polling: {
        ticked(state, _event, transition) {
          startRound(state, transition);
        },
        scheduled({ channel }, _event, { emitSideEffect }) {
          emitSideEffect({ kind: 'posted', channel });
        },
        claimed: fireClaimed,
        pageHidden: hide,
        disposed: shutDown,
      },
      // A tick while the round runs is ignored, so rounds never overlap.
      ticking: {
        staleRemoved: listAfterStale,
        staleRemoveFailed: listAfterStaleFailed,
        listed: claimListed,
        listFailed: endFailedList,
        claimed: settleClaim,
        claimFailed: skipFailedClaim,
        woken(state, _event, { emitState }) {
          emitState({ ...state, rescan: true });
        },
        scheduled(state, _event, { emitState, emitSideEffect }) {
          emitState({ ...state, rescan: true });
          emitSideEffect({ kind: 'posted', channel: state.channel });
        },
        pageHidden: hide,
        disposed: shutDown,
      },
      // A round the page hid in reports nothing, since its connection closes as the page unloads.
      hidden: {
        claimed: fireClaimed,
        pageRestored({ page }, _event, transition) {
          const channel = openWakeChannel(transition.update);
          startRound({ page, channel, stopPoll: startPoll(transition.update) }, transition);
        },
        disposed: shutDown,
      },
      // A claim whose delete was already running when the scheduler was disposed still shows what it removed.
      disposed: { claimed: fireClaimed },
    },
    onEffect(effect) {
      switch (effect.kind) {
        case 'started':
          log.debug('Scheduled notifications: init');
          return;
        case 'stepSucceeded':
          pollReport.succeeded(effect.step);
          return;
        case 'stepFailed':
          pollReport.failed(effect.step, effect.error);
          return;
        case 'fired': {
          const { record, missed } = effect;
          if (record.kind === 'push' && presentPush !== undefined) {
            void presentPush(record, !missed).catch((error: unknown) => {
              report.defect(error, {
                step: 'scheduled_notification',
                metric: notificationsTransitionMetric,
                message: 'Could not show a scheduled notification',
              });
            });
            return;
          }
          show({
            label: record.title,
            text: record.text,
            // An OS toast for an event the user was not around for is intrusive.
            browserNotification: !missed,
          });
          return;
        }
        case 'posted':
          effect.channel.postMessage({ kind: 'scheduled' });
          return;
        case 'channelClosed':
          effect.channel.close();
          return;
        case 'stopped':
          effect.stop();
          return;
        case 'lifetimeEnded':
          effect.lifetime.abort(new Error('The notification scheduler was disposed'));
          return;
      }
    },
    onError: error => {
      report.defect(error, {
        step: 'transition',
        metric: notificationsTransitionMetric,
        message: '[scheduled notifications] A transition of the scheduler threw:',
      });
    },
  });

  return {
    /**
     * Opens the channel, fires what fell due and starts the poller. Idempotent, never throws, and does nothing after
     * `dispose`.
     */
    init,
    /**
     * Schedules a notification. One due now (null or past `scheduledAt`) shows at once under a newly allocated id and
     * is not persisted, also before `init` and after `dispose`. Before `init` a later one starts no poller, and `init`
     * fires it once due. After `dispose` it still persists the notification for another tab or the next load to fire,
     * but starts no poller. Rejects when the store cannot allocate or write it, or when showing it throws.
     */
    schedule,
    /**
     * Idempotent, also after `dispose`. False when the record had already fired or never existed. Rejects when the
     * store cannot remove it.
     */
    cancel,
    /**
     * Holds the product's one game reminder for `scheduledAt`, a time in the future the caller has checked, and
     * replaces the one it held. It persists also before `init` and after `dispose`, and starts a poller only on a
     * started scheduler. Rejects when the store cannot write it.
     */
    holdGameReminder,
    /**
     * Drops the product's game reminder. Idempotent, also after `dispose`, and settles when the product held none.
     * Rejects when the store cannot remove it.
     */
    cancelGameReminder,
    /**
     * Stops the poller, closes the channel and stops hearing the page, so a round in flight claims nothing more, while
     * a claim whose delete is already running still shows the notification it removed. An `init` or a restore after it
     * starts nothing, a `schedule` or `cancel` still settles as the store answers, and it is safe to call twice or
     * after a failed round and never throws.
     */
    dispose,
    wake() {
      machine.update({ kind: 'woken' });
    },
  };

  function init(): void {
    machine.update({ kind: 'initialized' });
  }

  async function schedule(request: ScheduleRequest): Promise<ScheduleNotificationResult> {
    const now = timers.now();
    const { scheduledAt, activation, ...notification } = request;
    if (!owns(activation)) {
      throw new Error('The account changed before the notification was scheduled');
    }

    if (scheduledAt === null || scheduledAt <= now) {
      const id = await store.allocateId(request.productId);
      if (presentPush === undefined) {
        show({ label: request.title, text: request.text });
      } else if (owns(activation)) {
        await presentPush(
          {
            ...notification,
            ...(activation === undefined ? {} : { activation }),
            perProductId: id,
            scheduledAt: now,
          },
          true,
        );
      }
      return { ok: true, id };
    }

    const result = await store.schedule({
      ...notification,
      ...(activation === undefined ? {} : { activation }),
      scheduledAt,
    });

    if (result.ok) {
      machine.update({ kind: 'scheduled' });
    }
    return result;
  }

  function cancel(productId: ProductId, perProductId: number, scope?: NotificationScope): Promise<boolean> {
    return store.cancel(productId, perProductId, scope);
  }

  function owns(scope: NotificationScope | undefined): boolean {
    return scope === undefined || canDeliver?.(scope) === true;
  }

  async function holdGameReminder(request: GameReminderRequest): Promise<void> {
    await store.holdGameReminder(request);
    machine.update({ kind: 'scheduled' });
  }

  function cancelGameReminder(productId: ProductId): Promise<void> {
    return store.cancelGameReminder(productId);
  }

  function dispose(): void {
    machine.update({ kind: 'disposed' });
  }

  /** Starts a round, which removes the stale records first. */
  function startRound(
    { page, channel, stopPoll }: Pick<TickingState, 'page' | 'channel' | 'stopPoll'>,
    transition: Transition<SchedulerMachine>,
  ): void {
    runStep({ kind: 'ticking', page, channel, stopPoll, round: { kind: 'removingStale' }, rescan: false }, transition);
  }

  /** Moves to `state`, then starts the work of its round's step. */
  function runStep(state: TickingState, { emitState, update }: Transition<SchedulerMachine>): void {
    emitState(state);
    const { round } = state;
    switch (round.kind) {
      case 'removingStale':
        update(
          store.removeStale(timers.now()).then(
            () => ({ kind: 'staleRemoved', round }),
            (error: unknown) => ({ kind: 'staleRemoveFailed', round, error }),
          ),
        );
        return;
      case 'listing':
        update(
          store.listAll().then(
            records => ({ kind: 'listed', round, records }),
            (error: unknown) => ({ kind: 'listFailed', round, error }),
          ),
        );
        return;
      case 'claiming': {
        const [record] = round.due;
        update(
          claimScheduledNotification({
            store,
            locks,
            record,
            signal: state.page.lifetime.signal,
            canClaim: () => record.kind !== 'push' || owns(record.activation),
          }).then(
            removed => ({ kind: 'claimed', round, record, removed, claimedAt: timers.now() }),
            (error: unknown) => ({ kind: 'claimFailed', round, error }),
          ),
        );
        return;
      }
    }
  }

  /** Claims the first of `due`, or ends the round when none is left. */
  function claimNext(
    state: TickingState,
    due: readonly ScheduledNotificationRecord[],
    transition: Transition<SchedulerMachine>,
  ): void {
    const [record, ...rest] = due;
    if (record === undefined) {
      endRound(state, transition);
      return;
    }
    runStep({ ...state, round: { kind: 'claiming', due: [record, ...rest] } }, transition);
  }

  /** Ends the round in `polling`, with the poller kept. */
  function endRound({ page, channel, stopPoll }: TickingState, { emitState }: Transition<SchedulerMachine>): void {
    emitState({ kind: 'polling', page, channel, stopPoll });
  }

  function startPolling(
    { page, channel }: Extract<SchedulerState, { kind: 'idle' }>,
    { emitState, update }: Transition<SchedulerMachine>,
  ): void {
    emitState({ kind: 'polling', page, channel, stopPoll: startPoll(update) });
  }

  function startPoll(update: Transition<SchedulerMachine>['update']): () => void {
    return poll.start(() => {
      update({ kind: 'ticked' });
    }, SCHEDULED_NOTIFICATIONS_POLL_INTERVAL_MS);
  }

  /** Opens the channel to the other tabs, whose every message wakes the poller. */
  function openWakeChannel(update: Transition<SchedulerMachine>['update']): WakeChannel {
    const channel = openChannel('dotli:scheduled-notifications');
    channel.onmessage = () => {
      update({ kind: 'woken' });
    };
    return channel;
  }

  /** Follows the page as it shows, hides and comes back from the back-forward cache, until the returned stop. */
  function listenForPage(update: Transition<SchedulerMachine>['update']): () => void {
    const stopVisible = listenForDocumentVisible(visibility, () => {
      update({ kind: 'woken' });
    });

    // IDB starts closing as unload begins, so a later tick throws `InvalidStateError`. `pagehide`, not
    // `beforeunload`, because it also fires on the bfcache path.
    const stopHide = listen({
      target: lifecycle,
      type: 'pagehide',
      handler: () => {
        update({ kind: 'pageHidden' });
      },
    });

    // A page restored from the back-forward cache runs on where `pagehide` stopped it, so the channel and the
    // poller come back, and a record that fell due meanwhile fires. The first load's `pageshow` is not a restore.
    const stopShow = listen({
      target: lifecycle,
      type: 'pageshow',
      handler: event => {
        if (!('persisted' in event) || event.persisted !== true) {
          return;
        }
        update({ kind: 'pageRestored' });
      },
    });

    return stop;

    function stop(): void {
      stopVisible();
      stopHide();
      stopShow();
    }
  }
}

/** Stops the poller where one runs, and closes the channel. */
function stopWaking(state: AwakeState, { emitSideEffect }: Transition<SchedulerMachine>): void {
  switch (state.kind) {
    case 'polling':
    case 'ticking':
      emitSideEffect({ kind: 'stopped', stop: state.stopPoll });
      break;
    case 'idle':
      break;
  }
  emitSideEffect({ kind: 'channelClosed', channel: state.channel });
}
