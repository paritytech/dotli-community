// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import {
  CUSTODY_REQUEST,
  CUSTODY_TIMEOUT_MS,
  isCoreCustodyOperation,
  isSharedAuthOriginAllowed,
  isSharedAuthSiteId,
  type ProtocolTransport,
} from '@dotli/protocol';
import { getErrorMessage, getErrorName, isRecord } from '@dotli/shared';
import { bindCoreCustodyLifecycle, handleCoreCustody } from '../core-custody.js';

/** A Blob-preserving lane for the same authenticated shell that holds the protocol connection. */
export function serveCoreCustody(serving: Pick<ProtocolTransport, 'whenConnected'>): void {
  bindCoreCustodyLifecycle(window);
  window.addEventListener('message', (event: MessageEvent<unknown>) => {
    if (window.parent === window || event.source !== window.parent || !isSharedAuthOriginAllowed(event.origin)) {
      return;
    }
    const { data, ports } = event;
    const port = ports[0];
    if (!isRecord(data) || data['kind'] !== CUSTODY_REQUEST || port === undefined) {
      return;
    }
    if (
      typeof data['siteId'] !== 'string' ||
      !isSharedAuthSiteId(data['siteId']) ||
      !isCoreCustodyOperation(data['operation']) ||
      typeof data['deadline'] !== 'number' ||
      !Number.isSafeInteger(data['deadline'])
    ) {
      port.postMessage({ kind: 'error', name: 'InvalidInput', message: 'Invalid native custody request' });
      port.close();
      return;
    }
    const operation = data['operation'];
    const deadline = Math.min(data['deadline'], Date.now() + CUSTODY_TIMEOUT_MS);
    void serving
      .whenConnected()
      .then(async () => {
        if (Date.now() >= deadline) {
          throw new Error('Native custody request expired');
        }
        const value = await handleCoreCustody(operation, deadline);
        port.postMessage({ kind: 'ok', value });
      })
      .catch((error: unknown) => {
        port.postMessage({ kind: 'error', name: getErrorName(error), message: getErrorMessage(error) });
      })
      .finally(() => {
        port.close();
      });
  });
}
