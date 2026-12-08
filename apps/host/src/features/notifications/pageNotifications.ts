// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The page's one scheduler of product notifications, shown as the page's own notifications.

import { getNetwork } from '@dotli/config';
import { createReporter, defineCount } from '@dotli/metrics';
import { scheduledNotifications } from '@dotli/storage';
import {
  activateNotification,
  findNotification,
  retainNotification,
  type NotificationRecord,
  type NotificationScope,
} from '@dotli/storage/notification-activations';
import { showNotification } from '@dotli/ui';
import {
  createScheduledNotifications,
  type ScheduledNotifications,
  type ScheduledNotificationsParams,
} from './createScheduledNotifications.js';
import { notificationRegistration } from './registerReceivingWorker.js';
import { productState } from '../page/index.js';

const report = createReporter({ flow: 'notifications' });
const notificationMetric = defineCount<'error'>('notifications.activation');

type NotificationAccount = Pick<NotificationScope, 'account' | 'network'>;
type ScheduledPush = Parameters<NonNullable<ScheduledNotificationsParams['presentPush']>>[0];
let account: NotificationAccount | undefined;

export function notificationIdentity(value: string | undefined): string | undefined {
  const normalized = value?.replace(/^0x/, '').toLowerCase();
  return normalized !== undefined && /^[0-9a-f]{64}$/.test(normalized) ? normalized : undefined;
}

/** Only the authoritative page core supplies the current account. */
export function setPageNotificationAccount(value: string | undefined): void {
  const identity = notificationIdentity(value);
  const network = getNetwork();
  if (identity === account?.account && (account === undefined || network === account.network)) {
    return;
  }
  account = identity === undefined ? undefined : { account: identity, network };
  page?.wake();
}

function canDeliver(scope: NotificationScope | undefined): boolean {
  if (scope === undefined || account?.account !== scope.account || account.network !== scope.network) {
    return false;
  }
  const shown = productState.store.get();
  return (
    shown.status !== 'loaded' ||
    (shown.productId !== scope.product && shown.label !== scope.product) ||
    shown.cid === undefined ||
    shown.cid === scope.artifact
  );
}

let page: ScheduledNotifications | null = null;

/** Built on first use, so importing this module reads no browser global. */
export function pageNotifications(): ScheduledNotifications {
  // The page's scheduler lives as long as the page, so nothing disposes it.
  page ??= createScheduledNotifications({
    store: scheduledNotifications,
    show: showNotification,
    canDeliver,
    presentPush,
    locks: 'locks' in navigator ? navigator.locks : undefined,
    openChannel: name => new BroadcastChannel(name),
    visibility: document,
    lifecycle: window,
  });
  return page;
}

async function presentPush(push: ScheduledPush, browserNotification: boolean): Promise<void> {
  const { activation, perProductId, productId, deeplink, scheduledAt, title, text } = push;
  const selected = account;
  const existing = await findNotification(productId, perProductId);
  if (existing === undefined && activation === undefined) {
    showNotification({ label: title, text, browserNotification });
    return;
  }
  const owner = existing?.scope ?? activation;
  function isCurrent(): boolean {
    return selected === account && canDeliver(owner);
  }
  if (!isCurrent()) {
    return;
  }
  const retained =
    existing ??
    (activation === undefined
      ? undefined
      : await retainNotification({
          scope: activation,
          notificationId: perProductId,
          entryUrl: activation.entryUrl,
          route: deeplink,
          expiresAt: Math.max(Date.now(), scheduledAt) + 7 * 24 * 60 * 60 * 1000,
        }));
  if (retained !== undefined && isCurrent() && retained.expiresAt > Date.now()) {
    showActivatablePush(push, retained, { browserNotification, isCurrent });
  }
}

function showActivatablePush(
  { title, text }: Pick<ScheduledPush, 'title' | 'text'>,
  record: NotificationRecord,
  { browserNotification, isCurrent }: { browserNotification: boolean; isCurrent: () => boolean },
): void {
  function open(): void {
    if (!isCurrent()) {
      return;
    }
    void activateNotification(record.token)
      .then(activated => {
        if (activated && isCurrent()) {
          window.focus();
        }
      })
      .catch((error: unknown) => reportActivationError(error, 'notification_open'));
  }
  const useWorker =
    browserNotification &&
    !pageIsAttended() &&
    import.meta.env.PROD &&
    'serviceWorker' in navigator &&
    'Notification' in window &&
    Notification.permission === 'granted';
  showNotification({
    label: title,
    text,
    action: { label: 'Open', onClick: open },
    browserNotification: browserNotification && !useWorker,
    ...(useWorker ? { dismissMs: 0 } : {}),
  });
  if (useWorker) {
    void showSystemNotification(record, { title, text }, isCurrent).catch((error: unknown) =>
      reportActivationError(error, 'notification_show'),
    );
  }
}

export function pageIsAttended(): boolean {
  return document.visibilityState === 'visible' && document.hasFocus();
}

async function showSystemNotification(
  record: NotificationRecord,
  { title, text }: Pick<ScheduledPush, 'title' | 'text'>,
  isCurrent: () => boolean,
): Promise<void> {
  const registration = await notificationRegistration();
  const retained = await findNotification(record.scope.product, record.notificationId);
  if (
    retained?.token === record.token &&
    !retained.activated &&
    !retained.acknowledged &&
    retained.expiresAt > Date.now() &&
    isCurrent()
  ) {
    await registration.showNotification(title, {
      body: text.trim().slice(0, 200),
      tag: `dotli:${record.token}`,
      data: { dotliActivation: record.token },
    });
  }
}

function reportActivationError(error: unknown, step: string): void {
  report.defect(error, { step, metric: notificationMetric, message: 'Could not activate the notification' });
}
