// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Dials WebRTC for a light client that has no `RTCPeerConnection`, such as one in a worker, through a tab that lends
 * its browser dialer over a port. It holds at most one lender, and dials no peer while it holds none.
 */

import type { WebRtcDialer } from '@parity/truapi-provider';
import type { ConnectionEvents } from './createWebRtcDialer.js';
import type { LenderCall, LenderEvent, LenderPort } from './webRtcLenderMessages.js';

/** A tab that lends its dialer. */
export type WebRtcLender = {
  /** The relay's end of the lend's port. The relay posts `end` on it once the lend ends, and the lender closes it. */
  port: LenderPort<LenderCall, LenderEvent>;
  /** The hash of the certificate the lender's dialer presents. */
  certificateSha256: Uint8Array;
};

export type RelayWebRtcDialer = ReturnType<typeof createRelayWebRtcDialer>;

type Lend = WebRtcLender & {
  /** The connections dialed through this lend, by connection id. */
  connections: Map<number, ConnectionEvents>;
};

/** Builds a dialer that relays every call to the tab lending it WebRTC, and every event back. */
export function createRelayWebRtcDialer() {
  let current: Lend | null = null;

  const dialer = {
    localCertificateSha256: () => current?.certificateSha256 ?? null,
    dial,
    openOutSubstream(connectionId: number): void {
      post(connectionId, { kind: 'openOutSubstream', connectionId }, []);
    },
    send(connectionId: number, substreamId: number, data: Uint8Array): void {
      // The data views wasm memory only for this call.
      const buffer = data.slice().buffer;
      post(connectionId, { kind: 'send', connectionId, substreamId, data: buffer }, [buffer]);
    },
    closeSubstream(connectionId: number, substreamId: number): void {
      post(connectionId, { kind: 'closeSubstream', connectionId, substreamId }, []);
    },
    close(connectionId: number): void {
      post(connectionId, { kind: 'close', connectionId }, []);
      current?.connections.delete(connectionId);
    },
  } satisfies WebRtcDialer;

  return { ...dialer, lend };

  // eslint-disable-next-line @typescript-eslint/max-params -- WebRtcDialer fixes the signature
  function dial(
    connectionId: number,
    ip: string,
    port: number,
    remoteCertificateSha256: Uint8Array,
    events: ConnectionEvents,
  ): void {
    if (current === null) {
      events.connectionReset();
      return;
    }
    current.connections.set(connectionId, events);
    // The hash views wasm memory only for this call.
    const hash = remoteCertificateSha256.slice().buffer;
    current.port.postMessage({ kind: 'dial', connectionId, ip, port, remoteCertificateSha256: hash }, [hash]);
  }

  /**
   * Takes `lender` as the one lender, in place of any earlier one, whose connections are reset. Returns whether it
   * replaced an earlier lend, and the release of this lend. Throws what the lender's port throws when it cannot listen,
   * and then holds no lend, any earlier one ended.
   */
  function lend(lender: WebRtcLender) {
    const replaced = end();
    const next: Lend = { ...lender, connections: new Map() };
    next.port.addEventListener('message', ({ data }) => {
      if (current === next) {
        deliver(next, data);
      }
    });
    next.port.start();
    current = next;
    return {
      replaced,
      /**
       * Ends this lend, resets its connections and tells its lender. Returns whether it ended the current lend, and does
       * nothing, returning false, once the lend ended or another lend replaced it.
       */
      release: () => current === next && end(),
    };
  }

  /** Ends the current lend, and tells whether there was one. */
  function end(): boolean {
    if (current === null) {
      return false;
    }
    const ended = current;
    current = null;
    ended.port.postMessage({ kind: 'end' }, []);
    for (const events of ended.connections.values()) {
      events.connectionReset();
    }
    // The lend's port listener keeps the lend alive until its lender closes the port.
    ended.connections.clear();
    return true;
  }

  function post(connectionId: number, call: LenderCall, transfer: ArrayBuffer[]): void {
    if (current?.connections.has(connectionId) === true) {
      current.port.postMessage(call, transfer);
    }
  }
}

function deliver(lend: Lend, event: LenderEvent): void {
  const events = lend.connections.get(event.connectionId);
  if (events === undefined) {
    return;
  }
  switch (event.kind) {
    case 'connectionReset':
      lend.connections.delete(event.connectionId);
      events.connectionReset();
      return;
    case 'data':
      events.data(event.substreamId, new Uint8Array(event.data));
      return;
    case 'substreamOpened':
      events.substreamOpened(event.substreamId, event.direction);
      return;
    case 'substreamReset':
      events.substreamReset(event.substreamId);
      return;
    case 'writable':
      events.writable(event.substreamId, event.bytes);
      return;
  }
}
