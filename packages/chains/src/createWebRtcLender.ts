// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * The lending tab's side of a WebRTC lend: it builds its own browser dialer, runs on it each call the relay sends over
 * the lend's port, and posts each connection event back. A lender whose dialer has no certificate left ends the lend
 * itself, so the next tab lends.
 */

import { createDeferred } from '@dotli/shared';

import { createWebRtcDialer, type ConnectionEvents } from './createWebRtcDialer.js';
import type { LenderCall, LenderEvent, LenderPort } from './webRtcLenderMessages.js';

type Params = {
  /** Defaults to the browser's dialer, which the lender builds at once and disposes as its lend stops. */
  dialer?: ReturnType<typeof createWebRtcDialer>;
};

/** Builds the lender of one lend, whose dialer starts generating its certificate at once. */
export function createWebRtcLender({ dialer = createWebRtcDialer() }: Params = {}) {
  return {
    /** Resolves with the dialer's certificate hash, or with `null` when generating it failed. */
    certificateSha256: dialer.waitForCertificateSha256(),
    lend,
  };

  /**
   * Lends the dialer over `port`, the lender's end of the lend's port, until the relay ends the lend, the relay asks
   * for a dial once the dialer has no certificate, such as one that expired, or `signal` fires. Each closes the port
   * and every connection the lend dialed. The refused dial resets first.
   *
   * Resolves once the relay ended the lend or the lender stepped out of it. Rejects with `signal.reason` once the signal fires, at once when it already
   * has.
   */
  function lend(port: LenderPort<LenderEvent, LenderCall>, { signal }: { signal: AbortSignal }): Promise<void> {
    const ended = createDeferred<undefined>();

    port.addEventListener('message', ({ data }) => {
      run(data);
    });
    port.start();
    signal.addEventListener('abort', withdraw);
    if (signal.aborted) {
      withdraw();
    }

    return ended.promise;

    function run(call: LenderCall): void {
      switch (call.kind) {
        case 'dial':
          // The dialer reported why it has no certificate, so this tab steps out and the lend ends with it.
          // The reset post may be lost to the close at once, and that is fine: the lend's end releases this tab's lock, and
          // the worker, which watches that lock, ends the lend and resets every connection of it, this refused dial
          // included.
          if (dialer.localCertificateSha256() === null) {
            port.postMessage({ kind: 'connectionReset', connectionId: call.connectionId }, []);
            finish();
            return;
          }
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
          finish();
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

    function finish(): void {
      stop();
      ended.resolve(undefined);
    }

    function withdraw(): void {
      stop();
      ended.reject(signal.reason);
    }

    function stop(): void {
      signal.removeEventListener('abort', withdraw);
      port.close();
      dialer.dispose();
    }
  }
}
