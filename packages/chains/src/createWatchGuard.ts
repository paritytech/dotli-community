// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// Ends modern and legacy transaction watches a transport loses on disconnect. polkadot-api's proxy forgets an
// answered submit, so a reconnect silently drops the watch and the replay must not resubmit. Each such
// watch gets a terminal `dropped` event instead. Unanswered submits are left to the proxy's resend.

import type { JsonRpcConnection, JsonRpcMessage, JsonRpcProvider } from '@polkadot-api/json-rpc-provider';
import { isRecord } from '@dotli/shared';
import {
  LEGACY_SUBMIT_AND_WATCH as LEGACY_SUBMIT,
  LEGACY_UNWATCH,
  LEGACY_WATCH_EVENT as LEGACY_EVENT,
  SUBMIT_AND_WATCH,
  UNWATCH,
  WATCH_EVENT,
} from './jsonRpcMethods.js';
import { isSubscriptionEnd } from './brokerMessages.js';
import type { ConnectionStatus } from './transportHooks.js';

/** A transport that tracks its transaction watches and ends them when it disconnects. */
export type WatchGuard = ReturnType<typeof createWatchGuard>;

/** Wraps the transport so each answered modern or legacy watch hears its own dropped event on disconnect. */
export function createWatchGuard({ transport }: { transport: JsonRpcProvider }) {
  const pending = new Map<string | number, boolean>();
  const watches = new Map<string, boolean>();
  let deliver: ((message: JsonRpcMessage) => void) | null = null;

  function observe(message: JsonRpcMessage<unknown>): void {
    if ('method' in message) {
      if (!isRecord(message.params)) {
        return;
      }
      const subscription = message.params['subscription'];
      if (typeof subscription === 'string' && isSubscriptionEnd(message.method, message.params['result'])) {
        watches.delete(subscription);
      }
      return;
    }
    if (message.id === null) {
      return;
    }
    const legacy = pending.get(message.id);
    if (legacy === undefined) {
      return;
    }
    pending.delete(message.id);
    if ('result' in message && typeof message.result === 'string') {
      watches.set(message.result, legacy);
    }
  }

  function provider(onMessage: (message: JsonRpcMessage) => void): JsonRpcConnection {
    deliver = onMessage;
    const connection = transport(message => {
      observe(message);
      onMessage(message);
    });
    return {
      send(message) {
        if (
          (message.method === SUBMIT_AND_WATCH || message.method === LEGACY_SUBMIT) &&
          message.id !== undefined &&
          message.id !== null
        ) {
          pending.set(message.id, message.method === LEGACY_SUBMIT);
        } else if (message.method === UNWATCH || message.method === LEGACY_UNWATCH) {
          const params: unknown = message.params;
          if (Array.isArray(params) && typeof params[0] === 'string') {
            watches.delete(params[0]);
          }
        }
        connection.send(message);
      },
      disconnect() {
        deliver = null;
        pending.clear();
        watches.clear();
        connection.disconnect();
      },
    };
  }

  function onStatus(status: ConnectionStatus): void {
    const target = deliver;
    if (status !== 'disconnected' || target === null) {
      return;
    }
    const ended = [...watches];
    watches.clear();
    for (const [subscription, legacy] of ended) {
      target({
        jsonrpc: '2.0',
        method: legacy ? LEGACY_EVENT : WATCH_EVENT,
        params: { subscription, result: legacy ? 'dropped' : { event: 'dropped' } },
      });
    }
  }

  return {
    /** The transport, with the watches it carries tracked. */
    provider,
    /** `disconnected` ends every tracked watch. */
    onStatus,
  };
}
