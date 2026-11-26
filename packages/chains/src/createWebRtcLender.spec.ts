// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { once } from 'node:events';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import type { ConnectionEvents } from './createWebRtcDialer.js';
import { createWebRtcLender } from './createWebRtcLender.js';
import type { LenderCall, LenderEvent } from './webRtcLenderMessages.js';

const LOCAL_SHA256 = Uint8Array.from({ length: 32 }, (_, index) => index);
const REMOTE_SHA256 = Uint8Array.from({ length: 32 }, (_, index) => 255 - index);

/** A browser dialer that records each call, and whose connection events and certificate expiry the test reports. */
function createFakeDialer() {
  const calls: unknown[][] = [];
  const connections = new Map<number, ConnectionEvents>();
  let certificateSha256: Uint8Array | null = LOCAL_SHA256;
  const dialer = {
    waitForCertificateSha256: () => Promise.resolve(LOCAL_SHA256),
    localCertificateSha256: () => certificateSha256,
    dial(connectionId: number, ip: string, port: number, remoteSha256: Uint8Array, events: ConnectionEvents) {
      connections.set(connectionId, events);
      calls.push(['dial', connectionId, ip, port, Array.from(remoteSha256)]);
    },
    openOutSubstream: (connectionId: number) => calls.push(['openOutSubstream', connectionId]),
    send: (connectionId: number, substreamId: number, data: Uint8Array) =>
      calls.push(['send', connectionId, substreamId, Array.from(data)]),
    closeSubstream: (connectionId: number, substreamId: number) =>
      calls.push(['closeSubstream', connectionId, substreamId]),
    close(connectionId: number) {
      connections.delete(connectionId);
      calls.push(['close', connectionId]);
    },
    dispose() {
      for (const connectionId of [...connections.keys()]) {
        dialer.close(connectionId);
      }
    },
  };
  return {
    dialer,
    calls,
    expire() {
      certificateSha256 = null;
    },
    events(connectionId: number): ConnectionEvents {
      const events = connections.get(connectionId);
      if (events === undefined) {
        throw new Error(`The dialer never dialed connection ${String(connectionId)}`);
      }
      return events;
    },
  };
}

/** Starts a lend of a fake dialer, with the relay's end and the caller's signal played by the test. */
function startLend({ withdrawn = false }: { withdrawn?: boolean } = {}) {
  const fake = createFakeDialer();
  const { port1: relayPort, port2: lenderPort } = new MessageChannel();
  onTestFinished(() => {
    relayPort.close();
    lenderPort.close();
  });
  const heard: unknown[] = [];
  relayPort.addEventListener('message', ({ data }: MessageEvent<LenderEvent>) => {
    heard.push(data.kind === 'data' ? { ...data, data: Array.from(new Uint8Array(data.data)) } : data);
  });
  relayPort.start();
  const caller = new AbortController();
  const reason = new Error('the caller withdrew');
  if (withdrawn) {
    caller.abort(reason);
  }
  const portClosed = once(relayPort, 'close');
  const ended = createWebRtcLender({ dialer: fake.dialer }).lend(lenderPort, { signal: caller.signal });
  return {
    ...fake,
    relayPort,
    heard,
    ended,
    reason,
    portClosed,
    withdraw() {
      caller.abort(reason);
    },
    ask(call: LenderCall, transfer: ArrayBuffer[] = []) {
      relayPort.postMessage(call, transfer);
    },
    dial(connectionId: number) {
      const hash = REMOTE_SHA256.slice().buffer;
      relayPort.postMessage(
        { kind: 'dial', connectionId, ip: '192.0.2.7', port: 30333, remoteCertificateSha256: hash },
        [hash],
      );
    },
  };
}

describe('createWebRtcLender', () => {
  it('As a lending tab, I run each call the relay sends on my dialer', async () => {
    // Given
    const lend = startLend();

    // When
    lend.dial(7);
    lend.ask({ kind: 'openOutSubstream', connectionId: 7 });
    const data = Uint8Array.of(1, 2, 3).buffer;
    lend.ask({ kind: 'send', connectionId: 7, substreamId: 0, data }, [data]);
    lend.ask({ kind: 'closeSubstream', connectionId: 7, substreamId: 0 });
    lend.ask({ kind: 'close', connectionId: 7 });

    // Then
    await vi.waitFor(() => {
      expect(lend.calls).toEqual([
        ['dial', 7, '192.0.2.7', 30333, Array.from(REMOTE_SHA256)],
        ['openOutSubstream', 7],
        ['send', 7, 0, [1, 2, 3]],
        ['closeSubstream', 7, 0],
        ['close', 7],
      ]);
    });
  });

  it('As a lending tab, I post each event of a connection back to the relay', async () => {
    // Given
    const lend = startLend();
    lend.dial(7);
    await vi.waitFor(() => {
      expect(lend.calls).toHaveLength(1);
    });
    const events = lend.events(7);

    // When
    events.substreamOpened(0, 'outbound');
    events.writable(0, 65536);
    events.data(0, Uint8Array.of(4, 5));
    events.substreamReset(0);
    events.connectionReset();

    // Then
    await vi.waitFor(() => {
      expect(lend.heard).toEqual([
        { kind: 'substreamOpened', connectionId: 7, substreamId: 0, direction: 'outbound' },
        { kind: 'writable', connectionId: 7, substreamId: 0, bytes: 65536 },
        { kind: 'data', connectionId: 7, substreamId: 0, data: [4, 5] },
        { kind: 'substreamReset', connectionId: 7, substreamId: 0 },
        { kind: 'connectionReset', connectionId: 7 },
      ]);
    });
  });

  it('As a lending tab whose caller withdraws, I close the port and every connection I dialed, reject with its reason, and post nothing more', async () => {
    // Given
    const lend = startLend();
    lend.dial(7);
    lend.dial(8);
    await vi.waitFor(() => {
      expect(lend.calls).toHaveLength(2);
    });
    const events = lend.events(7);

    // When
    lend.withdraw();
    events.connectionReset();

    // Then
    await Promise.all([lend.portClosed, expect(lend.ended).rejects.toBe(lend.reason)]);
    expect({ calls: lend.calls.slice(2), heard: lend.heard }).toEqual({
      calls: [
        ['close', 7],
        ['close', 8],
      ],
      heard: [],
    });
  });

  it('As a lending tab, I close the port and every connection I dialed when the relay ends the lend, and let my caller know', async () => {
    // Given
    const lend = startLend();
    lend.dial(7);
    await vi.waitFor(() => {
      expect(lend.calls).toHaveLength(1);
    });

    // When
    lend.ask({ kind: 'end' });

    // Then
    await Promise.all([lend.portClosed, lend.ended]);
    expect(lend.calls.slice(1)).toEqual([['close', 7]]);
  });

  it('As a lending tab whose certificate expired, I reset the next dial, close the port and every connection I dialed, and let my caller know', async () => {
    // Given
    const lend = startLend();
    lend.dial(7);
    await vi.waitFor(() => {
      expect(lend.calls).toHaveLength(1);
    });
    lend.expire();

    // When
    lend.dial(8);

    // Then
    await Promise.all([lend.portClosed, lend.ended]);
    expect({ calls: lend.calls.slice(1), heard: lend.heard }).toEqual({
      calls: [['close', 7]],
      heard: [{ kind: 'connectionReset', connectionId: 8 }],
    });
  });

  it('As a lending tab whose caller already withdrew, I close the port at once and reject with its reason', async () => {
    // Given a caller that withdrew before the lend started

    // When
    const lend = startLend({ withdrawn: true });

    // Then
    await Promise.all([lend.portClosed, expect(lend.ended).rejects.toBe(lend.reason)]);
  });
});
