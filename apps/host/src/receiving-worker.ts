// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

/// <reference lib="webworker" />

import { installBrowserReceivingWorker } from '@parity/truapi-host/browser-receiving-worker';
import init, { WasmNotificationReceiver } from '@parity/truapi-host/wasm/web';
import { reportWorkerWarning } from './kit/reportWorkerWarning.js';

declare const __RECEIVING_RELAY_URL__: string;
declare const __RECEIVING_PUSH_ORIGIN__: string;
declare const __RECEIVING_WASM_URL__: string;

const scope = self as unknown as ServiceWorkerGlobalScope;

// The host worker imports this classic bundle. It does not load a signing runtime or product code.
if (__RECEIVING_RELAY_URL__ && __RECEIVING_PUSH_ORIGIN__) {
  if (__RECEIVING_PUSH_ORIGIN__ !== scope.location.origin || !('locks' in scope.navigator)) {
    reportWorkerWarning('[dot.li] Background receiving unsupported: origin mismatch or Web Locks unavailable');
  } else {
    let initialized: Promise<void> | undefined;
    installBrowserReceivingWorker({
      scope,
      relayUrl: __RECEIVING_RELAY_URL__,
      pushOrigin: __RECEIVING_PUSH_ORIGIN__,
      hostEntryUrl: '/',
      notificationTitle: 'Polkadot Web',
      createReceiver: async callbacks => {
        // The canonical installer has already applied
        // createNotificationReceiverCallbacks (typed domain -> raw SCALE).
        // Applying it twice would encode authority/consent records twice.
        initialized ??= init({ module_or_path: new URL(__RECEIVING_WASM_URL__, scope.location.origin) }).then(
          () => undefined,
          (error: unknown) => {
            initialized = undefined;
            throw error;
          },
        );
        await initialized;
        return new WasmNotificationReceiver(callbacks);
      },
    });
  }
} else {
  reportWorkerWarning('[dot.li] Background receiving unsupported: relay URL and push origin are not configured');
}
