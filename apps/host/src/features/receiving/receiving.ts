// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { getActiveServicesConfig, getNetwork } from '@dotli/config';
import { createReporter, defineCount } from '@dotli/metrics';
import { createAsyncTaskPool } from '@dotli/shared';
import { modals } from '@dotli/ui';
import {
  createBrowserReceivingClient,
  type BrowserReceivingClient,
  type ReceivingAuthority,
} from '@parity/truapi-host/browser-receiving';
import {
  isReceivingOrigin,
  notificationIdentity,
  receivingRegistration,
  setPageNotificationAccount,
} from '../notifications/index.js';

export { isReceivingOrigin };

export type ReceivingStatus = {
  supported: boolean;
  enabled: boolean;
  message: string;
};

export type ReceivingScope = Readonly<Pick<ReceivingAuthority, 'account' | 'environment' | 'genesis'>> & {
  synchronized: Promise<void>;
};

const report = createReporter({ flow: 'notifications' });
const receivingMetric = defineCount<'error'>('receiving.host');
const scopeWrites = createAsyncTaskPool({ poolSize: 1 });
const scopeListeners = new Set<() => void>();
let scope: ReceivingScope | undefined;
let client: Promise<BrowserReceivingClient> | undefined;
let activate: ((authority: ReceivingAuthority) => Promise<boolean>) | undefined;

export function receivingScope(): ReceivingScope | undefined {
  return scope;
}

export function onReceivingScopeChanged(listener: () => void): () => void {
  scopeListeners.add(listener);
  return () => scopeListeners.delete(listener);
}

export function matchesReceivingScope(expected: ReceivingScope, authority: ReceivingAuthority): boolean {
  return (
    expected === scope &&
    expected.account === authority.account &&
    expected.environment === authority.environment &&
    expected.genesis === authority.genesis
  );
}

export function reportReceivingFailure(error: unknown, step: string): void {
  report.defect(error, { step, metric: receivingMetric, message: 'Background updates failed' });
}

function publishScope(next: ReceivingScope | undefined): void {
  scope = next;
  for (const listener of scopeListeners) {
    listener();
  }
}

/** A tab losing its signer stops presenting updates without clearing the successor's worker account. */
export function clearPageReceivingAccount(): void {
  publishScope(undefined);
  setPageNotificationAccount(undefined);
}

export function setReceivingAccount(value: string | undefined): void {
  if (!isReceivingOrigin()) {
    return;
  }
  const account = notificationIdentity(value);
  const environment = getNetwork();
  const genesis = getActiveServicesConfig().people.genesis.replace(/^0x/, '').toLowerCase();
  if (
    account === scope?.account &&
    (scope === undefined || (scope.environment === environment && scope.genesis === genesis))
  ) {
    return;
  }
  const synchronized = scopeWrites.call(async () => {
    await (await receivingClient()).setActiveAccount(account, environment, genesis);
  });
  void synchronized.catch((error: unknown) => reportReceivingFailure(error, 'receiving_account'));
  publishScope(account === undefined ? undefined : { account, environment, genesis, synchronized });
}

export function setReceivingActivation(handler: typeof activate): void {
  activate = handler;
  if (handler !== undefined && isReceivingOrigin()) {
    void receivingClient().catch((error: unknown) => reportReceivingFailure(error, 'receiving_activation'));
  }
}

export function receivingClient(): Promise<BrowserReceivingClient> {
  client ??= receivingRegistration()
    .then(registration =>
      createBrowserReceivingClient({
        registration,
        async consent(authority) {
          const requested = scope;
          if (requested === undefined || !matchesReceivingScope(requested, authority)) {
            return false;
          }
          const consent = new AbortController();
          const stopWatching = onReceivingScopeChanged(() => {
            if (scope !== requested) {
              consent.abort();
            }
          });
          try {
            const { result } = await modals.open(
              {
                title: 'Receive updates in the background?',
                testId: 'receiving-consent',
                fields: [{ label: 'From', value: authority.productId }],
                notice: 'This app can receive updates while it is closed. You can turn this off in Settings.',
                buttons: [
                  { label: 'Not now', variant: 'cancel', result: 'dismissed' },
                  { label: 'Allow updates', variant: 'primary', result: 'allowed' },
                ],
                dismissOnBackdrop: true,
                dismissResult: 'dismissed',
              },
              { signal: consent.signal },
            );
            return result === 'allowed' && matchesReceivingScope(requested, authority);
          } catch (error) {
            if (consent.signal.aborted) {
              return false;
            }
            throw error;
          } finally {
            stopWatching();
          }
        },
        activate: authority => activate?.(authority) ?? Promise.resolve(false),
      }),
    )
    .catch((error: unknown) => {
      client = undefined;
      throw error;
    });
  return client;
}

export async function receivingStatus(): Promise<ReceivingStatus> {
  if (!isReceivingOrigin() || !('locks' in navigator) || !('Notification' in window) || !('PushManager' in window)) {
    return { supported: false, enabled: false, message: 'Background updates are not available here.' };
  }
  try {
    await receivingClient();
    await scope?.synchronized;
    const registration = await receivingRegistration();
    const subscription = await registration.pushManager.getSubscription();
    return {
      supported: true,
      enabled: Boolean(subscription),
      message: subscription
        ? 'Allow each app to receive updates while it is closed.'
        : 'Turn on background updates here, then choose which apps can receive them.',
    };
  } catch (error) {
    reportReceivingFailure(error, 'receiving_status');
    return { supported: false, enabled: false, message: 'Background updates are not ready. Refresh to try again.' };
  }
}

export async function enableReceivingPush(): Promise<void> {
  // The settings status read prepares the client before the user's gesture.
  if (!client) {
    throw new Error('Background updates are not ready. Reopen Settings and try again.');
  }
  const key = import.meta.env.VITE_RECEIVING_VAPID_PUBLIC_KEY;
  if (key === undefined || key === '') {
    throw new Error('Background updates are not available here.');
  }
  await (await client).enableWebPush(key);
}

export function revokeReceiving(): Promise<void> {
  const previous = scope;
  const synchronized: Promise<void> = scopeWrites.call(async () => {
    const receiver = await receivingClient();
    await receiver.revokeAll();
    if (previous !== undefined && scope?.synchronized === synchronized) {
      await receiver.setActiveAccount(previous.account, previous.environment, previous.genesis);
    }
  });
  // An execution authorized before the explicit revoke cannot be reused.
  if (previous !== undefined) {
    publishScope({ ...previous, synchronized });
  }
  return synchronized;
}

/** An explicit Notifications permission denial ends the matching worker enrollment. */
export async function revokeReceivingProduct(productId: string): Promise<void> {
  const selected = scope;
  if (selected === undefined) {
    return;
  }
  await scopeWrites.call(async () => {
    const receiver = await receivingClient();
    const authority = await receiver.getAuthority(productId);
    if (authority !== undefined && !authority.revoked && matchesReceivingScope(selected, authority)) {
      await receiver.revoke(productId);
    }
  });
}

/** Explicit sign-out or erase only. Closing the page retains enrollment. */
export async function revokeReceivingOnLogout(): Promise<void> {
  publishScope(undefined);
  setPageNotificationAccount(undefined);
  if (!isReceivingOrigin()) {
    if (
      typeof indexedDB !== 'undefined' &&
      typeof indexedDB.databases === 'function' &&
      (await indexedDB.databases()).some(database => database.name === 'truapi-browser-receiving')
    ) {
      throw new Error('Background updates could not be stopped. Restore this host’s configuration and try again.');
    }
    return;
  }
  await scopeWrites.call(async () => {
    // The worker commits the local revoke before it contacts the relay.
    await (await receivingClient()).revokeAll();
  });
}
