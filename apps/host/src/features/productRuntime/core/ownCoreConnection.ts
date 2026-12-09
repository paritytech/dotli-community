// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// A connection to the page core, with every frame shown to the debug panel.

import type { ProductId, WireProvider } from '@parity/truapi';
import type { TrUApiProductProvider } from '@parity/truapi-host';
import { createReporter } from '@dotli/metrics';
import { createListenerSet, noop } from '@dotli/shared';
import type { CoreConnection } from './createPageCore.js';
import { emitWireFrameDebug } from '../../debug/index.js';
import { revokeReceivingProduct } from '../../receiving/index.js';

const report = createReporter({ flow: 'wallet' });

export type CoreProvider = WireProvider &
  Pick<
    TrUApiProductProvider,
    | 'getPermissionAuthorizationStatus'
    | 'getPermissionAuthorizationStatuses'
    | 'setPermissionAuthorizationStatus'
    | 'trustedRemotePermissions'
  > & { productId: ProductId };

/**
 * Takes over `connection`: the provider shows every frame to the debug panel, and its dispose closes the connection
 * through its `close`, as a deliberate close. Never throws.
 */
export function ownCoreConnection(connection: CoreConnection): CoreProvider {
  const { provider, productId } = connection;
  const listeners = createListenerSet<Uint8Array>({
    onListenerError: report.listener('core_connection.frame'),
  });
  let disposed = false;
  const unsubscribeCore = provider.subscribe(message => {
    // The provider's contract does not rule out a frame delivered after the unsubscribe.
    if (disposed) {
      return;
    }
    emitWireFrameDebug({ direction: 'outgoing', productId, message });
    listeners.emit(message);
  });

  return {
    productId,
    trustedRemotePermissions: provider.trustedRemotePermissions === true,
    postMessage(message: Uint8Array): void {
      if (disposed) {
        return;
      }
      emitWireFrameDebug({ direction: 'incoming', productId, message });
      provider.postMessage(message);
    },
    subscribe(callback) {
      return listeners.subscribe(callback);
    },
    subscribeClose(callback) {
      return provider.subscribeClose?.(callback) ?? noop;
    },
    getPermissionAuthorizationStatus(request) {
      return provider.getPermissionAuthorizationStatus(request);
    },
    getPermissionAuthorizationStatuses(requests) {
      return provider.getPermissionAuthorizationStatuses(requests);
    },
    async setPermissionAuthorizationStatus(request, status) {
      await provider.setPermissionAuthorizationStatus(request, status);
      if (request.tag === 'Device' && request.value === 'Notifications' && status !== 'Authorized') {
        await revokeReceivingProduct(productId);
      }
      await connection.waitForPermissionRefresh?.(request);
    },
    dispose() {
      if (disposed) {
        return;
      }
      disposed = true;
      unsubscribeCore();
      connection.close();
    },
  };
}
