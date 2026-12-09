// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { createRelayWebRtcDialer, type RelayWebRtcDialer } from './createRelayWebRtcDialer.js';
import type { ConnectionEvents } from './createWebRtcDialer.js';
import type { LenderCall, LenderEvent } from './webRtcLenderMessages.js';

const REMOTE_SHA256 = Uint8Array.from({ length: 32 }, (_, index) => 255 - index);

function createRecordingEvents() {
  const reported: unknown[][] = [];
  const events: ConnectionEvents = {
    connectionReset: () => reported.push(['connectionReset']),
    data: (substreamId, data) => reported.push(['data', substreamId, Array.from(data)]),
    substreamOpened: (substreamId, direction) => reported.push(['substreamOpened', substreamId, direction]),
    substreamReset: substreamId => reported.push(['substreamReset', substreamId]),
    writable: (substreamId, bytes) => reported.push(['writable', substreamId, bytes]),
  };
  return { events, reported };
}

/** Lends `relay` a tab played by the test, which records each call it hears and reports events back. */
function lendTab(relay: RelayWebRtcDialer, certificateSha256 = Uint8Array.of(1, 2, 3)) {
  const { port1, port2 } = new MessageChannel();
  onTestFinished(() => {
    port1.close();
    port2.close();
  });
  const calls: unknown[] = [];
  port2.addEventListener('message', ({ data }: MessageEvent<LenderCall>) => {
    calls.push(readCall(data));
  });
  port2.start();
  const { release } = relay.lend({ port: port1, certificateSha256 });
  return {
    port: port2,
    release,
    calls,
    report(event: LenderEvent) {
      port2.postMessage(event);
    },
  };
}

// Bytes arrive as ArrayBuffers, read as arrays so a test compares their content.
function readCall(call: LenderCall): unknown {
  switch (call.kind) {
    case 'dial':
      return { ...call, remoteCertificateSha256: Array.from(new Uint8Array(call.remoteCertificateSha256)) };
    case 'send':
      return { ...call, data: Array.from(new Uint8Array(call.data)) };
    case 'openOutSubstream':
    case 'closeSubstream':
    case 'close':
    case 'end':
      return call;
  }
}

describe('createRelayWebRtcDialer', () => {
  it('As the light client, I read no certificate hash and hear a dial reset at once while no tab lends', () => {
    // Given
    const relay = createRelayWebRtcDialer();
    const { events, reported } = createRecordingEvents();

    // When
    relay.dial(7, '192.0.2.7', 30333, REMOTE_SHA256, events);

    // Then
    expect(relay.localCertificateSha256()).toBeNull();
    expect(reported).toEqual([['connectionReset']]);
  });

  it('As the light client, I dial through the lending tab and hear its connection events', async () => {
    // Given
    const relay = createRelayWebRtcDialer();
    const tab = lendTab(relay, Uint8Array.of(9, 9));
    const { events, reported } = createRecordingEvents();
    relay.dial(7, '192.0.2.7', 30333, REMOTE_SHA256, events);
    relay.openOutSubstream(7);

    // When
    tab.report({ kind: 'substreamOpened', connectionId: 7, substreamId: 0, direction: 'outbound' });
    tab.report({ kind: 'writable', connectionId: 7, substreamId: 0, bytes: 65536 });
    tab.report({ kind: 'data', connectionId: 7, substreamId: 0, data: Uint8Array.of(4, 5).buffer });
    tab.report({ kind: 'substreamReset', connectionId: 7, substreamId: 0 });
    tab.report({ kind: 'connectionReset', connectionId: 7 });

    // Then
    expect(relay.localCertificateSha256()).toEqual(Uint8Array.of(9, 9));
    await vi.waitFor(() => {
      expect(reported).toEqual([
        ['substreamOpened', 0, 'outbound'],
        ['writable', 0, 65536],
        ['data', 0, [4, 5]],
        ['substreamReset', 0],
        ['connectionReset'],
      ]);
    });
    expect(tab.calls).toEqual([
      {
        kind: 'dial',
        connectionId: 7,
        ip: '192.0.2.7',
        port: 30333,
        remoteCertificateSha256: Array.from(REMOTE_SHA256),
      },
      { kind: 'openOutSubstream', connectionId: 7 },
    ]);
  });

  it('As the light client, I send bytes the tab receives as they were when I sent them', async () => {
    // Given
    const relay = createRelayWebRtcDialer();
    const tab = lendTab(relay);
    relay.dial(7, '192.0.2.7', 30333, REMOTE_SHA256, createRecordingEvents().events);
    const wasmMemory = Uint8Array.of(1, 2, 3);

    // When
    relay.send(7, 0, wasmMemory);
    wasmMemory.fill(0);
    relay.closeSubstream(7, 0);

    // Then
    await vi.waitFor(() => {
      expect(tab.calls.slice(1)).toEqual([
        { kind: 'send', connectionId: 7, substreamId: 0, data: [1, 2, 3] },
        { kind: 'closeSubstream', connectionId: 7, substreamId: 0 },
      ]);
    });
  });

  it('As the light client, I hear nothing more of a connection I closed', async () => {
    // Given
    const relay = createRelayWebRtcDialer();
    const tab = lendTab(relay);
    const closed = createRecordingEvents();
    const open = createRecordingEvents();
    relay.dial(7, '192.0.2.7', 30333, REMOTE_SHA256, closed.events);
    relay.dial(8, '192.0.2.8', 30333, REMOTE_SHA256, open.events);

    // When
    relay.close(7);
    tab.report({ kind: 'connectionReset', connectionId: 7 });
    tab.report({ kind: 'connectionReset', connectionId: 8 });

    // Then
    await vi.waitFor(() => {
      expect(open.reported).toEqual([['connectionReset']]);
    });
    expect(closed.reported).toEqual([]);
  });

  it('As the light client, I hear my connections reset, stop dialing and tell the tab its lend ended once it is released', async () => {
    // Given
    const relay = createRelayWebRtcDialer();
    const tab = lendTab(relay);
    const { events, reported } = createRecordingEvents();
    relay.dial(7, '192.0.2.7', 30333, REMOTE_SHA256, events);

    // When
    tab.release();

    // Then
    expect(reported).toEqual([['connectionReset']]);
    expect(relay.localCertificateSha256()).toBeNull();
    await vi.waitFor(() => {
      expect(tab.calls.at(-1)).toEqual({ kind: 'end' });
    });
  });

  it('As the light client, I hear the connections of the old tab reset, tell it its lend ended, and dial through a tab that lends in its place', async () => {
    // Given
    const relay = createRelayWebRtcDialer();
    const oldTab = lendTab(relay);
    const old = createRecordingEvents();
    relay.dial(7, '192.0.2.7', 30333, REMOTE_SHA256, old.events);

    // When
    const newTab = lendTab(relay, Uint8Array.of(8));
    relay.dial(8, '192.0.2.8', 30333, REMOTE_SHA256, createRecordingEvents().events);

    // Then
    expect(old.reported).toEqual([['connectionReset']]);
    expect(relay.localCertificateSha256()).toEqual(Uint8Array.of(8));
    await vi.waitFor(() => {
      expect(oldTab.calls.at(-1)).toEqual({ kind: 'end' });
    });
    await vi.waitFor(() => {
      expect(newTab.calls).toEqual([expect.objectContaining({ kind: 'dial', connectionId: 8 })]);
    });
  });

  it('As the light client, I am told whether a lend replaced one and whether a release ended the current lend', () => {
    // Given
    const relay = createRelayWebRtcDialer();
    const lend = () => relay.lend({ port: new MessageChannel().port1, certificateSha256: Uint8Array.of(1) });

    // When
    const a = lend();
    const b = lend();
    const results = [a.replaced, b.replaced, a.release(), b.release(), b.release()];

    // Then
    expect(results).toEqual([false, true, false, true, false]);
  });

  it('As the light client, I hear a dial reset at once after a tab whose port cannot listen tried to lend', () => {
    // Given a tab that lends, and a tab whose port cannot listen
    const relay = createRelayWebRtcDialer();
    lendTab(relay);
    const failure = new Error('port detached');
    const broken = {
      postMessage: () => undefined,
      addEventListener: () => {
        throw failure;
      },
      start: () => undefined,
      close: () => undefined,
    };
    const { events, reported } = createRecordingEvents();

    // When the broken tab lends, and the light client then dials
    let thrown: unknown = null;
    try {
      relay.lend({ port: broken, certificateSha256: Uint8Array.of(8) });
    } catch (error) {
      thrown = error;
    }
    relay.dial(7, '192.0.2.7', 30333, REMOTE_SHA256, events);

    // Then the lend failed with its port's error, and the relay holds no lend
    expect(thrown).toBe(failure);
    expect(relay.localCertificateSha256()).toBeNull();
    expect(reported).toEqual([['connectionReset']]);
  });

  it('As the light client, I keep dialing through the current tab when an earlier lend is released', () => {
    // Given
    const relay = createRelayWebRtcDialer();
    const earlier = lendTab(relay);
    lendTab(relay, Uint8Array.of(8));
    const { events, reported } = createRecordingEvents();
    relay.dial(8, '192.0.2.8', 30333, REMOTE_SHA256, events);

    // When
    earlier.release();

    // Then
    expect(relay.localCertificateSha256()).toEqual(Uint8Array.of(8));
    expect(reported).toEqual([]);
  });
});
