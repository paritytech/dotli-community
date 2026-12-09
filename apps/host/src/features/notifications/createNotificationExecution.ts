// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { getNetwork } from '@dotli/config';
import {
  acknowledgeNotificationActivation,
  cancelNotificationActivation,
  findNotification,
  pendingNotificationActivations,
  sameNotificationScope,
  validNotificationRoute,
  type NotificationScope,
} from '@dotli/storage/notification-activations';
import type { ProductId } from '@parity/truapi';
import type { AuthState, Notifications } from '@parity/truapi-host';
import { ERRORS } from '../../kit/errors.js';
import { notificationIdentity, pageIsAttended, pageNotifications } from './pageNotifications.js';

type Params = {
  productId: ProductId;
  label: string;
  archiveCid: string | undefined;
  lifetime: AbortSignal;
};

type NotificationCallbacks = Partial<
  Pick<Notifications, 'pushNotification' | 'cancelNotification' | 'activationEvents' | 'acknowledgeActivation'>
>;

export type NotificationExecution = {
  observeAuth(state: AuthState): void;
  callbacks: NotificationCallbacks;
};

/** Scoped to the verified archive and the live account supplied by this execution's core. */
export function createNotificationExecution({ productId, label, archiveCid, lifetime }: Params): NotificationExecution {
  let scope: NotificationScope | undefined;

  function observeAuth(state: AuthState): void {
    const account = notificationIdentity(
      state.tag === 'Connected' ? (state.value.identityAccountId ?? state.value.publicKey) : undefined,
    );
    const network = getNetwork();
    if (account === scope?.account && (scope === undefined || scope.network === network)) {
      return;
    }
    scope =
      archiveCid === undefined || account === undefined
        ? undefined
        : { product: productId, account, network, artifact: archiveCid };
  }

  function currentScope(): NotificationScope {
    lifetime.throwIfAborted();
    if (scope?.network !== getNetwork()) {
      throw new Error('Notifications are not available for this app right now.');
    }
    return scope;
  }

  function isCurrent(selected: NotificationScope): boolean {
    return !lifetime.aborted && selected === scope && selected.network === getNetwork();
  }

  function scopes(selected: NotificationScope): readonly NotificationScope[] {
    // The older notification ledger used the shell's verified label on this origin.
    return selected.product === label ? [selected] : [selected, { ...selected, product: label }];
  }

  const callbacks: NotificationCallbacks =
    archiveCid === undefined
      ? {}
      : {
          async pushNotification({ text, deeplink, scheduledAt }) {
            const selected = currentScope();
            if (deeplink !== undefined && !validNotificationRoute(deeplink)) {
              throw new Error('The notification could not be opened.');
            }
            const scheduler = pageNotifications();
            const result = await scheduler.schedule({
              productId,
              title: label,
              text,
              deeplink: deeplink ?? null,
              scheduledAt: scheduledAt === undefined ? null : Number(scheduledAt),
              activation: { ...selected, entryUrl: new URL('/', location.origin).href },
            });
            if (!result.ok) {
              throw new Error(ERRORS.SCHEDULE_LIMIT_REACHED);
            }
            if (!isCurrent(selected)) {
              await scheduler.cancel(productId, result.id, selected);
              throw new Error('The account changed before the notification was scheduled');
            }
            return { id: result.id };
          },
          async cancelNotification(id) {
            const selected = currentScope();
            await pageNotifications().cancel(productId, id, selected);
            for (const owner of scopes(selected)) {
              const record = await findNotification(owner.product, id);
              if (record === undefined || !isCurrent(selected) || !sameNotificationScope(owner, record.scope)) {
                continue;
              }
              await cancelNotificationActivation(owner.product, id);
              const registration =
                'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration('/') : undefined;
              const notifications = await registration?.getNotifications({ tag: `dotli:${record.token}` });
              for (const notification of notifications ?? []) {
                notification.close();
              }
              return;
            }
          },
          async activationEvents() {
            const selected = currentScope();
            if (!pageIsAttended()) {
              return { events: [] };
            }
            const records = (await Promise.all(scopes(selected).map(pendingNotificationActivations))).flat();
            if (!isCurrent(selected) || !pageIsAttended()) {
              return { events: [] };
            }
            return {
              events: records
                .sort((a, b) => a.sequence - b.sequence)
                .slice(0, 32)
                .flatMap(record =>
                  record.route === null
                    ? []
                    : [
                        {
                          sequence: BigInt(record.sequence),
                          notificationId: record.notificationId,
                          route: record.route,
                        },
                      ],
                ),
            };
          },
          async acknowledgeActivation({ sequence }) {
            if (sequence < 0n || sequence > BigInt(Number.MAX_SAFE_INTEGER)) {
              throw new Error('Invalid activation sequence');
            }
            const selected = currentScope();
            for (const owner of scopes(selected)) {
              if (isCurrent(selected)) {
                await acknowledgeNotificationActivation(owner, Number(sequence));
              }
            }
          },
        };

  return { observeAuth, callbacks };
}
