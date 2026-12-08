// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { createReporter, defineCount } from '@dotli/metrics';
import { withTimeout } from '@dotli/shared';

const report = createReporter({ flow: 'storage' });
const workerMetric = defineCount<'error'>('receiving.worker');
const scriptPath = '/host-sw.js';
let registration: Promise<ServiceWorkerRegistration> | undefined;

export function isReceivingOrigin(): boolean {
  return (
    typeof location !== 'undefined' &&
    import.meta.env.VITE_RECEIVING_PUSH_ORIGIN === location.origin &&
    Boolean(import.meta.env.VITE_RECEIVING_RELAY_URL)
  );
}

export function receivingRegistration(): Promise<ServiceWorkerRegistration> {
  if (!isReceivingOrigin() || !('serviceWorker' in navigator)) {
    return Promise.reject(new Error('Background updates are not available here.'));
  }
  return notificationRegistration();
}

/** Ordinary notifications share the receiving worker when configured, but do not require a relay. */
export function notificationRegistration(): Promise<ServiceWorkerRegistration> {
  const path = isReceivingOrigin() ? scriptPath : `${scriptPath}?notifications=1`;
  registration ??= install(navigator.serviceWorker, path).catch((error: unknown) => {
    registration = undefined;
    throw error;
  });
  return registration;
}

async function install(serviceWorker: ServiceWorkerContainer, path: string): Promise<ServiceWorkerRegistration> {
  // Keep the exact script and scope so the update keeps the installed subscription.
  const installed = await serviceWorker.register(path, { scope: '/', updateViaCache: 'none' });
  const ready = installed.active
    ? installed
    : await withTimeout({
        work: serviceWorker.ready,
        ms: 15_000,
        timeoutError: () => new Error('Background updates are not ready. Reopen Settings to try again.'),
      });
  if (
    ready.scope !== new URL('/', location.origin).href ||
    ready.active?.scriptURL !== new URL(path, location.origin).href
  ) {
    throw new Error('Background updates are not ready. Reopen Settings to try again.');
  }
  return ready;
}

/** Keep the existing push registration only on the configured receiving origin. */
export function registerReceivingWorker(): void {
  if (!isReceivingOrigin() || !('serviceWorker' in navigator)) {
    return;
  }
  void receivingRegistration().catch((error: unknown) => {
    report.defect(error, {
      step: 'receiving_worker',
      metric: workerMetric,
      message: 'Could not register the receiving service worker',
    });
  });
}
