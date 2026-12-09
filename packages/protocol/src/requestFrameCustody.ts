// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { SITE_ID } from '@dotli/config';
import { createDeferred, isRecord, setErrorName, withTimeout } from '@dotli/shared';
import type { CoreCustodyOperation } from './core-custody.js';

export const CUSTODY_REQUEST = 'dotli:native-custody';
export const CUSTODY_TIMEOUT_MS = 15_000;

export type CustodyResult = string | Uint8Array | Blob | boolean | undefined;

export type CustodyRequest = {
  kind: typeof CUSTODY_REQUEST;
  siteId: string;
  operation: CoreCustodyOperation;
  deadline: number;
};

type SendCustody = (message: CustodyRequest, port: MessagePort, signal: AbortSignal) => Promise<void>;

/** Preserves structured-cloned attachment Blobs without allocating their full contents in a SCALE message. */
export async function requestFrameCustody(send: SendCustody, operation: CoreCustodyOperation): Promise<CustodyResult> {
  const lifetime = new AbortController();
  const { port1, port2 } = new MessageChannel();
  const { promise, resolve, reject } = createDeferred<CustodyResult>();
  port1.onmessage = ({ data }: MessageEvent<unknown>) => {
    if (isRecord(data)) {
      const { kind, value, name, message } = data;
      if (kind === 'ok' && isCustodyResult(operation.action, value)) {
        resolve(value);
        return;
      }
      if (kind === 'error' && typeof name === 'string' && typeof message === 'string') {
        reject(setErrorName(new Error(message), name));
        return;
      }
    }
    reject(new Error('Invalid native custody response'));
  };
  port1.onmessageerror = () => reject(new Error('Could not receive the native custody response'));
  try {
    return await withTimeout({
      work: Promise.all([
        send(
          { kind: CUSTODY_REQUEST, siteId: SITE_ID, operation, deadline: Date.now() + CUSTODY_TIMEOUT_MS },
          port2,
          lifetime.signal,
        ),
        promise,
      ]).then(([, result]) => result),
      ms: CUSTODY_TIMEOUT_MS,
      timeoutError: () => new Error('The protocol frame did not answer a native custody request'),
    });
  } finally {
    lifetime.abort();
    port1.close();
    port2.close();
  }
}

function isCustodyResult(action: CoreCustodyOperation['action'], value: unknown): value is CustodyResult {
  switch (action) {
    case 'acquire':
      return typeof value === 'string';
    case 'compareExchange':
      return typeof value === 'boolean';
    case 'read':
      return value === undefined || value instanceof Uint8Array;
    case 'readSource':
      return value === undefined || value instanceof Blob;
    case 'release':
    case 'clear':
    case 'write':
    case 'releaseSource':
    case 'putSources':
      return value === undefined;
  }
}
