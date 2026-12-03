// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { recordReports } from '@dotli/metrics/testing';
import {
  createWebRtcDialer,
  type ConnectionEvents,
  type LocalCertificate,
  type WebRtcBrowser,
} from './createWebRtcDialer.js';
import { webRtcSdp } from './webRtcSdp.js';

const LOCAL_SHA256 = Uint8Array.from({ length: 32 }, (_, index) => index);
const LOCAL_HEX = Array.from(LOCAL_SHA256, byte => byte.toString(16).padStart(2, '0')).join(':');
const REMOTE_SHA256 = Uint8Array.from({ length: 32 }, (_, index) => 255 - index);
const OFFER = [
  'v=0',
  's=-',
  'm=application 9 UDP/DTLS/SCTP webrtc-datachannel',
  'a=ice-ufrag:Ab3d',
  'a=ice-pwd:browserPwd',
  `a=fingerprint:sha-256 ${LOCAL_HEX}`,
  '',
].join('\r\n');
const UFRAG_PWD = 'libp2p+webrtc+v1/browserPwd';

type FakeDataChannel = ReturnType<typeof createFakeDataChannel>;
type FakePeerConnection = ReturnType<typeof createFakePeerConnection>;

function createFakeDataChannel(label: string, options: RTCDataChannelInit) {
  const listeners = new Map<string, ((event: { data: ArrayBuffer }) => void)[]>();
  const channel = {
    label,
    options,
    binaryType: 'blob' as BinaryType,
    readyState: 'connecting' as RTCDataChannelState,
    sent: [] as Uint8Array[],
    send(data: Uint8Array<ArrayBuffer>) {
      channel.sent.push(data);
    },
    close() {
      channel.readyState = 'closed';
    },
    addEventListener(type: string, listener: (event: { data: ArrayBuffer }) => void) {
      listeners.set(type, [...(listeners.get(type) ?? []), listener]);
    },
    // The dialer reads no field of a signal's event, so a signal carries an empty message.
    emit(
      type: 'open' | 'close' | 'error' | 'bufferedamountlow' | 'message',
      event: { data: ArrayBuffer } = { data: new ArrayBuffer(0) },
    ) {
      for (const listener of listeners.get(type) ?? []) {
        listener(event);
      }
    },
    open() {
      channel.readyState = 'open';
      channel.emit('open');
    },
  };
  return channel;
}

function createFakePeerConnection(offerSdp: string) {
  const listeners = new Map<string, ((event: { channel: FakeDataChannel }) => void)[]>();
  const peerConnection = {
    connectionState: 'new' as RTCPeerConnectionState,
    signalingState: 'stable' as RTCSignalingState,
    localDescription: null as RTCSessionDescriptionInit | null,
    remoteDescription: null as RTCSessionDescriptionInit | null,
    channels: [] as FakeDataChannel[],
    closed: false,
    createOffer: () => Promise.resolve({ sdp: offerSdp }),
    setLocalDescription(description: RTCSessionDescriptionInit) {
      peerConnection.localDescription = description;
      return Promise.resolve();
    },
    setRemoteDescription(description: RTCSessionDescriptionInit) {
      peerConnection.remoteDescription = description;
      return Promise.resolve();
    },
    createDataChannel(label: string, options: RTCDataChannelInit) {
      const channel = createFakeDataChannel(label, options);
      peerConnection.channels.push(channel);
      return channel;
    },
    close() {
      peerConnection.closed = true;
      peerConnection.signalingState = 'closed';
    },
    addEventListener(type: string, listener: (event: { channel: FakeDataChannel }) => void) {
      listeners.set(type, [...(listeners.get(type) ?? []), listener]);
    },
    // The dialer reads no field of a signal's event, so a signal carries an unused channel.
    emit(
      type: 'connectionstatechange' | 'negotiationneeded' | 'datachannel',
      event: { channel: FakeDataChannel } = { channel: createFakeDataChannel('', {}) },
    ) {
      for (const listener of listeners.get(type) ?? []) {
        listener(event);
      }
    },
    changeState(state: RTCPeerConnectionState) {
      peerConnection.connectionState = state;
      peerConnection.emit('connectionstatechange');
    },
  };
  return peerConnection;
}

type FakeBrowserOptions = {
  /** A certificate whose `expires` is left out never expires. */
  certificate?: () => Promise<Pick<LocalCertificate, 'fingerprints'> & Partial<Pick<LocalCertificate, 'expires'>>>;
  offerSdp?: string;
  gathersLoopbackCandidates?: boolean;
  /** What the browser throws as it constructs a peer connection, such as for an expired certificate. */
  peerConnectionError?: Error;
};

function createFakeBrowser({
  certificate = () => Promise.resolve({ fingerprints: [{ algorithm: 'sha-256', value: LOCAL_HEX }] }),
  offerSdp = OFFER,
  gathersLoopbackCandidates = true,
  peerConnectionError,
}: FakeBrowserOptions = {}) {
  const peerConnections: FakePeerConnection[] = [];
  const browser: WebRtcBrowser = {
    generateCertificate: () =>
      certificate().then(({ fingerprints, expires = Number.POSITIVE_INFINITY }) => ({
        fingerprints,
        expires,
        createPeerConnection() {
          if (peerConnectionError !== undefined) {
            throw peerConnectionError;
          }
          const peerConnection = createFakePeerConnection(offerSdp);
          peerConnections.push(peerConnection);
          return peerConnection;
        },
      })),
    gathersLoopbackCandidates,
  };
  return { browser, peerConnections };
}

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

async function createReadyDialer(options: FakeBrowserOptions = {}) {
  const fake = createFakeBrowser(options);
  const dialer = createWebRtcDialer({ browser: fake.browser });
  await vi.waitFor(() => {
    expect(dialer.localCertificateSha256()).not.toBeNull();
  });
  return { dialer, peerConnections: fake.peerConnections };
}

async function dialPeer(options: FakeBrowserOptions = {}) {
  const { dialer, peerConnections } = await createReadyDialer(options);
  const { events, reported } = createRecordingEvents();
  dialer.dial(7, '192.0.2.7', 30333, REMOTE_SHA256, events);
  const peerConnection = peerConnections.at(-1);
  if (peerConnection === undefined) {
    throw new Error('The dial created no peer connection');
  }
  return { dialer, peerConnection, reported };
}

function getChannel(peerConnection: FakePeerConnection, index: number): FakeDataChannel {
  const channel = peerConnection.channels[index];
  if (channel === undefined) {
    throw new Error(`The peer connection has no data channel ${String(index)}`);
  }
  return channel;
}

describe('createWebRtcDialer', () => {
  it('As the light client, I read no certificate hash while the certificate is generating', () => {
    // Given
    const { browser } = createFakeBrowser({ certificate: () => new Promise(() => undefined) });

    // When
    const dialer = createWebRtcDialer({ browser });

    // Then
    expect(dialer.localCertificateSha256()).toBeNull();
  });

  it.each([
    { kind: 'its fingerprints', fingerprints: [{ algorithm: 'sha-256', value: LOCAL_HEX }] },
    { kind: 'an offer, where the browser lists no fingerprints', fingerprints: null },
  ])('As the light client, I read the certificate hash from $kind once generated', async ({ fingerprints }) => {
    // Given
    const { browser } = createFakeBrowser({ certificate: () => Promise.resolve({ fingerprints }) });

    // When
    const dialer = createWebRtcDialer({ browser });

    // Then
    await vi.waitFor(() => {
      expect(dialer.localCertificateSha256()).toEqual(LOCAL_SHA256);
    });
  });

  it('As the light client, I close the peer connection the dialer opened only to read its offer', async () => {
    // Given
    const fake = createFakeBrowser({ certificate: () => Promise.resolve({ fingerprints: null }) });

    // When
    const dialer = createWebRtcDialer({ browser: fake.browser });

    // Then
    await vi.waitFor(() => {
      expect(dialer.localCertificateSha256()).not.toBeNull();
    });
    expect(fake.peerConnections.map(p => p.closed)).toEqual([true]);
  });

  it.each([
    { kind: 'the browser cannot generate one', certificate: () => Promise.reject(new Error('WebRTC is disabled')) },
    {
      kind: 'it has no SHA-256 fingerprint',
      certificate: () => Promise.resolve({ fingerprints: [{ algorithm: 'sha-1', value: '00:11' }] }),
    },
  ])(
    'As the light client, I get no certificate hash when $kind, and the failure is reported',
    async ({ certificate }) => {
      // Given
      const reports = recordReports({ onFinished: onTestFinished });
      const { browser } = createFakeBrowser({ certificate });

      // When
      const dialer = createWebRtcDialer({ browser });

      // Then
      await vi.waitFor(() => {
        expect(reports.expected).toMatchObject([{ step: 'webrtc_certificate' }]);
      });
      expect(dialer.localCertificateSha256()).toBeNull();
    },
  );

  it.each([
    { kind: 'its hash once it is ready', options: {}, expected: LOCAL_SHA256 },
    {
      kind: 'null when the browser cannot generate one',
      options: { certificate: () => Promise.reject(new Error('WebRTC is disabled')) },
      expected: null,
    },
  ])('As a lending tab, I wait for the certificate and get $kind', async ({ options, expected }) => {
    // Given
    recordReports({ onFinished: onTestFinished });
    const { browser } = createFakeBrowser(options);

    // When
    const sha256 = await createWebRtcDialer({ browser }).waitForCertificateSha256();

    // Then
    expect(sha256).toEqual(expected);
  });

  it('As the light client, I see a dial before the certificate is ready reset', () => {
    // Given
    const { browser } = createFakeBrowser({ certificate: () => new Promise(() => undefined) });
    const dialer = createWebRtcDialer({ browser });
    const { events, reported } = createRecordingEvents();

    // When
    dialer.dial(7, '192.0.2.7', 30333, REMOTE_SHA256, events);

    // Then
    expect(reported).toEqual([['connectionReset']]);
  });

  it.each(['127.0.0.1', '::1'])(
    'As the light client in a browser with no loopback candidates, I see a dial to %s reset',
    async ip => {
      // Given
      const { dialer, peerConnections } = await createReadyDialer({ gathersLoopbackCandidates: false });
      const { events, reported } = createRecordingEvents();

      // When
      dialer.dial(7, ip, 30333, REMOTE_SHA256, events);

      // Then
      expect({ reported, peerConnections }).toEqual({ reported: [['connectionReset']], peerConnections: [] });
    },
  );

  it('As the light client, I see a dial the browser refuses a peer connection for reset, and the failure is reported as expected', async () => {
    // Given
    const reports = recordReports({ onFinished: onTestFinished });
    const { dialer } = await createReadyDialer({
      peerConnectionError: new DOMException('The certificate has expired', 'InvalidAccessError'),
    });
    const { events, reported } = createRecordingEvents();

    // When
    dialer.dial(7, '192.0.2.7', 30333, REMOTE_SHA256, events);

    // Then
    expect({ reported, expected: reports.expected }).toMatchObject({
      reported: [['connectionReset']],
      expected: [{ step: 'webrtc_peer_connection' }],
    });
  });

  it('As the light client, I get no certificate hash and see a dial reset once the certificate expired, and the expiry is reported once', async () => {
    // Given
    const reports = recordReports({ onFinished: onTestFinished });
    let time = 0;
    const fake = createFakeBrowser({
      certificate: () => Promise.resolve({ fingerprints: [{ algorithm: 'sha-256', value: LOCAL_HEX }], expires: 1000 }),
    });
    const dialer = createWebRtcDialer({ browser: fake.browser, now: () => time });
    await dialer.waitForCertificateSha256();
    const { events, reported } = createRecordingEvents();

    // When
    time = 1000;
    const sha256 = dialer.localCertificateSha256();
    dialer.dial(7, '192.0.2.7', 30333, REMOTE_SHA256, events);

    // Then
    expect({ sha256, reported, peerConnections: fake.peerConnections, expected: reports.expected }).toMatchObject({
      sha256: null,
      reported: [['connectionReset']],
      peerConnections: [],
      expected: [{ step: 'webrtc_certificate' }],
    });
  });

  it('As the light client, I dial a peer with my munged offer and the answer built from its address and certificate', async () => {
    // Given
    const { dialer, peerConnections } = await createReadyDialer();
    const { events } = createRecordingEvents();
    const remoteSha256 = REMOTE_SHA256.slice();

    // When
    dialer.dial(7, '192.0.2.7', 30333, remoteSha256, events);
    // The caller's bytes view wasm memory, which changes once the call returns.
    remoteSha256.fill(0);
    peerConnections[0]?.emit('negotiationneeded');

    // Then
    await vi.waitFor(() => {
      expect(peerConnections[0]?.remoteDescription).not.toBeNull();
    });
    expect([peerConnections[0]?.localDescription, peerConnections[0]?.remoteDescription]).toEqual([
      { type: 'offer', sdp: webRtcSdp.mungeOffer(OFFER).offer },
      {
        type: 'answer',
        sdp: webRtcSdp.buildAnswer({
          ip: '192.0.2.7',
          port: 30333,
          remoteCertificateSha256: REMOTE_SHA256,
          ufragPwd: UFRAG_PWD,
        }),
      },
    ]);
  });

  it('As the light client, I see a connection whose offer the dialer cannot munge reset and closed, and the failure is reported', async () => {
    // Given
    const reports = recordReports({ onFinished: onTestFinished });
    const { peerConnection, reported } = await dialPeer({ offerSdp: 'v=0\r\n' });

    // When
    peerConnection.emit('negotiationneeded');

    // Then
    await vi.waitFor(() => {
      expect(reported).toEqual([['connectionReset']]);
    });
    expect({ closed: peerConnection.closed, exceptions: reports.exceptions }).toMatchObject({
      closed: true,
      exceptions: [{ step: 'webrtc_negotiate' }],
    });
  });

  it('As the light client, I see a connection the browser closes while it negotiates reset, and no failure is reported', async () => {
    // Given
    const reports = recordReports({ onFinished: onTestFinished });
    const { peerConnection, reported } = await dialPeer();
    peerConnection.setLocalDescription = () => {
      peerConnection.signalingState = 'closed';
      return Promise.reject(new Error('The peer connection is closed'));
    };

    // When
    peerConnection.emit('negotiationneeded');

    // Then
    await vi.waitFor(() => {
      expect(reported).toEqual([['connectionReset']]);
    });
    expect(reports.exceptions).toEqual([]);
  });

  it.each(['disconnected', 'failed', 'closed'] as const)(
    'As the light client, I see a connection that turns %s reset once and closed',
    async state => {
      // Given
      const { peerConnection, reported } = await dialPeer();

      // When
      peerConnection.changeState(state);
      peerConnection.changeState(state);

      // Then
      expect({ reported, closed: peerConnection.closed }).toEqual({ reported: [['connectionReset']], closed: true });
    },
  );

  it('As the light client, I open the negotiated channel 0 first, then announced channels, each reported with room to write', async () => {
    // Given
    const { dialer, peerConnection, reported } = await dialPeer();

    // When
    dialer.openOutSubstream(7);
    dialer.openOutSubstream(7);
    getChannel(peerConnection, 0).open();
    getChannel(peerConnection, 1).open();

    // Then
    expect({
      channels: peerConnection.channels.map(c => ({ label: c.label, options: c.options, binaryType: c.binaryType })),
      reported,
    }).toEqual({
      channels: [
        { label: '', options: { negotiated: true, id: 0 }, binaryType: 'arraybuffer' },
        { label: '', options: {}, binaryType: 'arraybuffer' },
      ],
      reported: [
        ['substreamOpened', 0, 'outbound'],
        ['writable', 0, 65536],
        ['substreamOpened', 1, 'outbound'],
        ['writable', 1, 65536],
      ],
    });
  });

  it('As the light client, I hear of a channel the peer opened as an inbound substream', async () => {
    // Given
    const { dialer, peerConnection, reported } = await dialPeer();
    dialer.openOutSubstream(7);
    const inbound = createFakeDataChannel('', {});

    // When
    peerConnection.emit('datachannel', { channel: inbound });
    inbound.open();

    // Then
    expect(reported).toEqual([
      ['substreamOpened', 1, 'inbound'],
      ['writable', 1, 65536],
    ]);
  });

  it('As the light client, I hear of a channel whose open event fires twice only once', async () => {
    // Given
    const { dialer, peerConnection, reported } = await dialPeer();
    dialer.openOutSubstream(7);
    const channel = getChannel(peerConnection, 0);

    // When
    channel.open();
    channel.open();

    // Then
    expect(reported).toEqual([
      ['substreamOpened', 0, 'outbound'],
      ['writable', 0, 65536],
    ]);
  });

  it('As the light client, I receive messages and get back the room my sent bytes took once they drain', async () => {
    // Given
    const { dialer, peerConnection, reported } = await dialPeer();
    dialer.openOutSubstream(7);
    const channel = getChannel(peerConnection, 0);
    channel.open();
    reported.length = 0;

    // When
    channel.emit('message', { data: Uint8Array.of(1, 2).buffer });
    dialer.send(7, 0, Uint8Array.of(1, 2, 3));
    dialer.send(7, 0, Uint8Array.of(4, 5));
    channel.emit('bufferedamountlow');

    // Then
    expect(reported).toEqual([
      ['data', 0, [1, 2]],
      ['writable', 0, 5],
    ]);
  });

  it('As the light client, I send a copy of my bytes, since they view wasm memory only during the call', async () => {
    // Given
    const { dialer, peerConnection } = await dialPeer();
    dialer.openOutSubstream(7);
    const channel = getChannel(peerConnection, 0);
    channel.open();
    const data = Uint8Array.of(1, 2, 3);

    // When
    dialer.send(7, 0, data);
    data.fill(0);

    // Then
    expect(channel.sent).toEqual([Uint8Array.of(1, 2, 3)]);
  });

  it('As the light client, I drop data sent on a channel that is no longer open', async () => {
    // Given
    const { dialer, peerConnection } = await dialPeer();
    dialer.openOutSubstream(7);
    const channel = getChannel(peerConnection, 0);
    channel.open();
    channel.readyState = 'closing';

    // When
    dialer.send(7, 0, Uint8Array.of(1));

    // Then
    expect(channel.sent).toEqual([]);
  });

  it.each(['close', 'error'] as const)(
    'As the light client, I see an open channel that fires %s reset as a substream',
    async type => {
      // Given
      const { dialer, peerConnection, reported } = await dialPeer();
      dialer.openOutSubstream(7);
      const channel = getChannel(peerConnection, 0);
      channel.open();
      reported.length = 0;

      // When
      channel.emit(type);
      channel.emit('close');

      // Then
      expect(reported).toEqual([['substreamReset', 0]]);
    },
  );

  it('As the light client, I see a connection whose channel fails before it opens reset and closed', async () => {
    // Given
    const { dialer, peerConnection, reported } = await dialPeer();
    dialer.openOutSubstream(7);

    // When
    getChannel(peerConnection, 0).emit('error');

    // Then
    expect({ reported, closed: peerConnection.closed }).toEqual({ reported: [['connectionReset']], closed: true });
  });

  it('As the light client, I see a connection whose data channel the browser refuses reset and closed, and the failure is reported', async () => {
    // Given
    const reports = recordReports({ onFinished: onTestFinished });
    const { dialer, peerConnection, reported } = await dialPeer();
    peerConnection.createDataChannel = () => {
      throw new DOMException('No stream id is free', 'OperationError');
    };

    // When
    dialer.openOutSubstream(7);

    // Then
    expect({ reported, closed: peerConnection.closed, exceptions: reports.exceptions }).toMatchObject({
      reported: [['connectionReset']],
      closed: true,
      exceptions: [{ step: 'webrtc_data_channel' }],
    });
  });

  it('As the light client, I see a substream whose data the browser refuses reset once, and the failure is reported', async () => {
    // Given
    const reports = recordReports({ onFinished: onTestFinished });
    const { dialer, peerConnection, reported } = await dialPeer();
    dialer.openOutSubstream(7);
    const channel = getChannel(peerConnection, 0);
    channel.open();
    channel.send = () => {
      throw new DOMException('The send queue is full', 'OperationError');
    };
    reported.length = 0;

    // When
    dialer.send(7, 0, Uint8Array.of(1));
    channel.emit('close');

    // Then
    expect({ reported, readyState: channel.readyState, exceptions: reports.exceptions }).toMatchObject({
      reported: [['substreamReset', 0]],
      readyState: 'closed',
      exceptions: [{ step: 'webrtc_send' }],
    });
  });

  it('As the light client, I close a substream and hear nothing more of it', async () => {
    // Given
    const { dialer, peerConnection, reported } = await dialPeer();
    dialer.openOutSubstream(7);
    const channel = getChannel(peerConnection, 0);
    channel.open();
    reported.length = 0;

    // When
    dialer.closeSubstream(7, 0);
    channel.emit('message', { data: Uint8Array.of(1).buffer });
    channel.emit('close');

    // Then
    expect({ reported, readyState: channel.readyState }).toEqual({ reported: [], readyState: 'closed' });
  });

  it('As the light client, I close a connection and hear nothing more of it or its channels', async () => {
    // Given
    const { dialer, peerConnection, reported } = await dialPeer();
    dialer.openOutSubstream(7);
    const channel = getChannel(peerConnection, 0);
    channel.open();
    reported.length = 0;

    // When
    dialer.close(7);
    channel.emit('close');
    peerConnection.changeState('closed');
    peerConnection.emit('datachannel', { channel: createFakeDataChannel('', {}) });

    // Then
    expect({ reported, closed: peerConnection.closed }).toEqual({ reported: [], closed: true });
  });

  it('As the light client, I dial an id that is still live and the old connection closes with nothing more heard of it', async () => {
    // Given
    const { dialer, peerConnection: oldPeerConnection, reported: oldReported } = await dialPeer();
    const { events, reported } = createRecordingEvents();

    // When
    dialer.dial(7, '192.0.2.8', 30333, REMOTE_SHA256, events);
    oldPeerConnection.changeState('closed');

    // Then
    expect({ oldClosed: oldPeerConnection.closed, oldReported, reported }).toEqual({
      oldClosed: true,
      oldReported: [],
      reported: [],
    });
  });

  it('As a lending tab, I dispose the dialer and every connection closes with nothing more heard', async () => {
    // Given
    const { dialer, peerConnections } = await createReadyDialer();
    const { events, reported } = createRecordingEvents();
    dialer.dial(7, '192.0.2.7', 30333, REMOTE_SHA256, events);
    dialer.dial(8, '192.0.2.8', 30333, REMOTE_SHA256, events);

    // When
    dialer.dispose();
    for (const peerConnection of peerConnections) {
      peerConnection.changeState('closed');
    }

    // Then
    expect({ reported, closed: peerConnections.map(p => p.closed) }).toEqual({ reported: [], closed: [true, true] });
  });

  it('As the light client, I call the dialer for connections and substreams it no longer holds and nothing happens', async () => {
    // Given
    const { dialer, peerConnection, reported } = await dialPeer();
    dialer.close(7);

    // When
    dialer.openOutSubstream(7);
    dialer.send(7, 0, Uint8Array.of(1));
    dialer.closeSubstream(7, 0);
    dialer.close(7);
    dialer.openOutSubstream(8);
    dialer.send(8, 0, Uint8Array.of(1));

    // Then
    expect({ reported, channels: peerConnection.channels }).toEqual({ reported: [], channels: [] });
  });

  it('As the light client, I open no substream on a connection the browser already closed', async () => {
    // Given
    const { dialer, peerConnection } = await dialPeer();
    peerConnection.signalingState = 'closed';

    // When
    dialer.openOutSubstream(7);

    // Then
    expect(peerConnection.channels).toEqual([]);
  });
});
