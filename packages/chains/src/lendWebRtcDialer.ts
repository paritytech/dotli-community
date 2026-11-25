// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * The lending tab's side of a WebRTC lend: it runs on its own browser dialer each call the relay sends over the lend's
 * port, and posts each connection event back.
 */

import { createDeferred } from '@dotli/shared';

import type { BrowserWebRtcDialer, ConnectionEvents } from './createWebRtcDialer.js';
import type { LenderCall, LenderEvent, LenderPort } from './webRtcLenderMessages.js';

type Params = {
  dialer: Pick<BrowserWebRtcDialer, 'dial' | 'openOutSubstream' | 'send' | 'closeSubstream' | 'close' | 'dispose'>;
  /** The lender's end of the lend's port. */
  port: LenderPort<LenderEvent, LenderCall>;
};

/**
 * Lends `dialer` over `port` until the returned `stop` is called or the relay ends the lend. Either closes the port and
 * every connection the lend dialed, and settles `ended`. Calling the stop again does nothing.
 */
export function lendWebRtcDialer({ dialer, port }: Params) {
  const ended = createDeferred<undefined>();

  port.addEventListener('message', ({ data }) => {
    run(data);
  });
  port.start();

  return { ended: ended.promise, stop };

  function run(call: LenderCall): void {
    switch (call.kind) {
      case 'dial':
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
        dialer.close(call.connectionId);
        return;
      case 'end':
        stop();
        return;
    }
  }

  function createEvents(connectionId: number): ConnectionEvents {
    return {
      connectionReset() {
        port.postMessage({ kind: 'connectionReset', connectionId }, []);
      },
      data(substreamId, data) {
        // The dialer's view may share its buffer, which a transfer would detach.
        const buffer = data.slice().buffer;
        port.postMessage({ kind: 'data', connectionId, substreamId, data: buffer }, [buffer]);
      },
      substreamOpened(substreamId, direction) {
        port.postMessage({ kind: 'substreamOpened', connectionId, substreamId, direction }, []);
      },
      substreamReset(substreamId) {
        port.postMessage({ kind: 'substreamReset', connectionId, substreamId }, []);
      },
      writable(substreamId, bytes) {
        port.postMessage({ kind: 'writable', connectionId, substreamId, bytes }, []);
      },
    };
  }

  function stop(): void {
    port.close();
    dialer.dispose();
    ended.resolve(undefined);
  }
}
