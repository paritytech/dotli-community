// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { once } from 'node:events';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import type { ConnectionEvents } from './createWebRtcDialer.js';
import { lendWebRtcDialer } from './lendWebRtcDialer.js';
import type { LenderCall, LenderEvent } from './webRtcLenderMessages.js';

const REMOTE_SHA256 = Uint8Array.from({ length: 32 }, (_, index) => 255 - index);

/** A browser dialer that records each call, and whose connection events the test reports. */
function createFakeDialer() {
  const calls: unknown[][] = [];
  const connections = new Map<number, ConnectionEvents>();
  const dialer = {
    dial(connectionId: number, ip: string, port: number, remoteSha256: Uint8Array, events: ConnectionEvents) {
      connections.set(connectionId, events);
      calls.push(['dial', connectionId, ip, port, Array.from(remoteSha256)]);
    },
    openOutSubstream: (connectionId: number) => calls.push(['openOutSubstream', connectionId]),
    send: (connectionId: number, substreamId: number, data: Uint8Array) =>
      calls.push(['send', connectionId, substreamId, Array.from(data)]),
    closeSubstream: (connectionId: number, substreamId: number) =>
      calls.push(['closeSubstream', connectionId, substreamId]),
    close: (connectionId: number) => calls.push(['close', connectionId]),
  };
  return {
    dialer,
    calls,
    events(connectionId: number): ConnectionEvents {
      const events = connections.get(connectionId);
      if (events === undefined) {
        throw new Error(`The dialer never dialed connection ${String(connectionId)}`);
      }
      return events;
    },
  };
}

/** Starts a lend of a fake dialer, with the relay's end played by the test. */
function startLend() {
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
  const { ended, stop } = lendWebRtcDialer({ dialer: fake.dialer, port: lenderPort });
  return {
    ...fake,
    relayPort,
    heard,
    ended,
    stop,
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

describe('lendWebRtcDialer', () => {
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

  it('As a lending tab, I drop calls and events of a connection I no longer hold', async () => {
    // Given
    const lend = startLend();
    lend.dial(7);
    lend.dial(8);
    lend.ask({ kind: 'close', connectionId: 8 });
    await vi.waitFor(() => {
      expect(lend.calls).toHaveLength(3);
    });
    lend.events(7).connectionReset();

    // When
    lend.ask({ kind: 'openOutSubstream', connectionId: 7 });
    lend.events(7).substreamReset(0);
    lend.events(8).connectionReset();
    lend.ask({ kind: 'openOutSubstream', connectionId: 9 });
    // A held connection's call and event, each sent after the dropped ones, mark where the drops would have arrived.
    lend.dial(10);
    await vi.waitFor(() => {
      expect(lend.calls).toHaveLength(4);
    });
    lend.events(10).connectionReset();

    // Then
    await vi.waitFor(() => {
      expect(lend.heard).toHaveLength(2);
    });
    expect({ call: lend.calls.at(-1), heard: lend.heard }).toEqual({
      call: ['dial', 10, '192.0.2.7', 30333, Array.from(REMOTE_SHA256)],
      heard: [
        { kind: 'connectionReset', connectionId: 7 },
        { kind: 'connectionReset', connectionId: 10 },
      ],
    });
  });

  it('As a lending tab, I close the port and every connection I dialed when the lend stops, let my caller know, and post nothing more', async () => {
    // Given
    const lend = startLend();
    lend.dial(7);
    lend.dial(8);
    await vi.waitFor(() => {
      expect(lend.calls).toHaveLength(2);
    });
    const portClosed = once(lend.relayPort, 'close');

    // When
    lend.stop();
    lend.stop();
    lend.events(7).connectionReset();

    // Then
    await Promise.all([portClosed, lend.ended]);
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
    const portClosed = once(lend.relayPort, 'close');

    // When
    lend.ask({ kind: 'end' });

    // Then
    await Promise.all([portClosed, lend.ended]);
    expect(lend.calls.slice(1)).toEqual([['close', 7]]);
  });
});
