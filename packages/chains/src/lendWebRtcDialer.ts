// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * The lending tab's side of a WebRTC lend: it runs on its own browser dialer each call the relay sends over the lend's
 * port, and posts each connection event back.
 */

import { createDeferred } from '@dotli/shared';

import type { BrowserWebRtcDialer, ConnectionEvents } from './createWebRtcDialer.js';
import type { LenderCall, LenderEvent, LenderPort } from './webRtcLenderMessages.js';

// Reached through `loadWebRtcLender`, so a tab that never lends keeps the browser dialer off its boot path.
export { createWebRtcDialer } from './createWebRtcDialer.js';

type Params = {
  dialer: Pick<BrowserWebRtcDialer, 'dial' | 'openOutSubstream' | 'send' | 'closeSubstream' | 'close'>;
  /** The lender's end of the lend's port. */
  port: LenderPort<LenderEvent, LenderCall>;
};

/**
 * Lends `dialer` over `port` until the returned `stop` is called or the relay ends the lend. Either closes the port and
 * every connection the lend dialed, and settles `ended`. Calling the stop again does nothing.
 */
export function lendWebRtcDialer({ dialer, port }: Params) {
  const connections = new Set<number>();
  const ended = createDeferred<undefined>();

  port.addEventListener('message', ({ data }) => {
    run(data);
  });
  port.start();

  return { ended: ended.promise, stop };

  function run(call: LenderCall): void {
    if (call.kind === 'end') {
      stop();
      return;
    }
    // A call can cross a reset the lender already posted.
    if (call.kind !== 'dial' && !connections.has(call.connectionId)) {
      return;
    }
    switch (call.kind) {
      case 'dial':
        connections.add(call.connectionId);
        dialer.dial(
          call.connectionId,
          call.ip,
          call.port,
          new Uint8Array(call.remoteCertificateSha256),
          createEvents(call.connectionId),
        );
        return;
      case 'openOutSubstream':
        dialer.openOutSubstream(call.connectionId);
        return;
      case 'send':
        dialer.send(call.connectionId, call.substreamId, new Uint8Array(call.data));
        return;
      case 'closeSubstream':
        dialer.closeSubstream(call.connectionId, call.substreamId);
        return;
      case 'close':
        connections.delete(call.connectionId);
        dialer.close(call.connectionId);
        return;
    }
  }

  function createEvents(connectionId: number): ConnectionEvents {
    return {
      connectionReset() {
        if (connections.delete(connectionId)) {
          port.postMessage({ kind: 'connectionReset', connectionId }, []);
        }
      },
      data(substreamId, data) {
        // The dialer's view may share its buffer, which a transfer would detach.
        const buffer = data.slice().buffer;
        post({ kind: 'data', connectionId, substreamId, data: buffer }, [buffer]);
      },
      substreamOpened(substreamId, direction) {
        post({ kind: 'substreamOpened', connectionId, substreamId, direction }, []);
      },
      substreamReset(substreamId) {
        post({ kind: 'substreamReset', connectionId, substreamId }, []);
      },
      writable(substreamId, bytes) {
        post({ kind: 'writable', connectionId, substreamId, bytes }, []);
      },
    };
  }

  function post(event: LenderEvent, transfer: ArrayBuffer[]): void {
    if (connections.has(event.connectionId)) {
      port.postMessage(event, transfer);
    }
  }

  function stop(): void {
    port.close();
    const held = [...connections];
    connections.clear();
    for (const connectionId of held) {
      dialer.close(connectionId);
    }
    ended.resolve(undefined);
  }
}
