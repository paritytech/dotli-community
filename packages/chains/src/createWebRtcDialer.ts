// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Dials libp2p WebRTC direct peers for the light client over the browser's `RTCPeerConnection`. One certificate serves
 * every connection, so the light client knows its hash before it dials.
 */

import type { WebRtcConnectionEvents, WebRtcDialer } from '@parity/truapi-provider';
import { createReporter, defineCount } from '@dotli/metrics';
import { webRtcSdp, type DtlsFingerprint } from './webRtcSdp.js';

/** The part of the browser's WebRTC the dialer uses. */
export type WebRtcBrowser = {
  /** Generates the certificate every connection uses. Rejects when the browser cannot. */
  generateCertificate(): Promise<LocalCertificate>;
  /** Whether a connection to a loopback address can succeed. Firefox gathers no loopback ICE candidate. */
  gathersLoopbackCandidates: boolean;
};

/** The dialer's certificate. */
export type LocalCertificate = {
  /** Its fingerprints, or `null` where the browser cannot list them. */
  fingerprints: readonly DtlsFingerprint[] | null;
  /** When it expires, in milliseconds since the epoch. The browser refuses a peer connection with it from then on. */
  expires: number;
  /** A new peer connection that presents this certificate. */
  createPeerConnection(): PeerConnection;
};

/** The part of `RTCPeerConnection` the dialer uses. */
export type PeerConnection = {
  readonly connectionState: RTCPeerConnectionState;
  readonly signalingState: RTCSignalingState;
  createOffer(): Promise<{ sdp?: string }>;
  setLocalDescription(description: RTCSessionDescriptionInit): Promise<void>;
  setRemoteDescription(description: RTCSessionDescriptionInit): Promise<void>;
  createDataChannel(label: string, options: RTCDataChannelInit): DataChannel;
  close(): void;
  addEventListener(type: 'connectionstatechange' | 'negotiationneeded', listener: () => void): void;
  addEventListener(type: 'datachannel', listener: (event: { channel: DataChannel }) => void): void;
};

/** The part of `RTCDataChannel` the dialer uses. */
export type DataChannel = {
  binaryType: BinaryType;
  readonly readyState: RTCDataChannelState;
  send(data: Uint8Array<ArrayBuffer>): void;
  close(): void;
  addEventListener(type: 'open' | 'close' | 'error' | 'bufferedamountlow', listener: () => void): void;
  // With `binaryType` set to `arraybuffer` every binary message is an ArrayBuffer, and libp2p sends no text.
  addEventListener(type: 'message', listener: (event: { data: ArrayBuffer }) => void): void;
};

/** What the dialer reports about one connection. */
export type ConnectionEvents = Pick<
  WebRtcConnectionEvents,
  'connectionReset' | 'data' | 'substreamOpened' | 'substreamReset' | 'writable'
>;

type Params = {
  /** Defaults to the browser's own WebRTC. */
  browser?: WebRtcBrowser;
  /** The current time in milliseconds since the epoch. Defaults to the system clock. */
  now?: () => number;
};

type Connection = {
  connectionId: number;
  peerConnection: PeerConnection;
  events: ConnectionEvents;
  channels: Map<number, Channel>;
  nextSubstreamId: number;
  hasOutSubstream: boolean;
};

type Channel = {
  dataChannel: DataChannel;
  isOpen: boolean;
  /** Bytes sent since the browser last reported its buffer drained. */
  bufferedBytes: number;
};

// What a data channel takes before the browser first reports its buffer drained.
const OPEN_WRITABLE_BYTES = 65536;

const report = createReporter({ flow: 'protocol' });

/** The dialer got no certificate, or its certificate expired, so the light client dials no WebRTC peer. */
const webRtcCertificateMetric = defineCount<'error'>('webrtc.certificate');

/** Negotiating a connection failed. It talks to no remote, so the dialer's SDP or the browser is at fault. */
const webRtcNegotiateMetric = defineCount<'error'>('webrtc.negotiate');

/** The browser refused a peer connection, such as one whose certificate expired, so the dial resets. */
const webRtcPeerConnectionMetric = defineCount<'error'>('webrtc.peer_connection');

/** The browser refused a data channel on a connection it still holds, so the connection resets. */
const webRtcDataChannelMetric = defineCount<'error'>('webrtc.data_channel');

/** The browser refused data on an open channel, which flow control should prevent, so the substream resets. */
const webRtcSendMetric = defineCount<'error'>('webrtc.send');

/**
 * Builds the WebRTC dialer the light client dials through. It starts generating its certificate at once, and
 * `localCertificateSha256` returns `null` until that is done, or for good when it failed or once the certificate
 * expired. No method throws for a browser that refuses a call: the connection or substream the call belonged to resets
 * through its events instead.
 */
export function createWebRtcDialer({ browser = createBrowserWebRtc(), now = Date.now }: Params = {}) {
  let ready: { certificate: LocalCertificate; sha256: Uint8Array } | null = null;
  const connections = new Map<number, Connection>();

  const certificateSha256 = loadCertificate(browser).then(
    loaded => {
      ready = loaded;
      return loaded.sha256;
    },
    (error: unknown) => {
      report.expected(error, {
        step: 'webrtc_certificate',
        metric: webRtcCertificateMetric,
        message: '[dot.li webrtc] No WebRTC certificate, so the light client dials no WebRTC peer',
      });
      return null;
    },
  );

  const dialer = {
    localCertificateSha256: () => getUsable()?.sha256 ?? null,
    dial,
    openOutSubstream,
    send,
    closeSubstream,
    close,
  } satisfies WebRtcDialer;

  return {
    ...dialer,
    /** Resolves with the certificate's hash once it is ready, or with `null` when generating it failed. */
    waitForCertificateSha256: () => certificateSha256,
    /** Closes every connection the dialer holds, as `close` does, so none reports a reset. */
    dispose,
  };

  // eslint-disable-next-line @typescript-eslint/max-params -- WebRtcDialer fixes the signature
  function dial(
    connectionId: number,
    ip: string,
    port: number,
    remoteCertificateSha256: Uint8Array,
    events: ConnectionEvents,
  ): void {
    // A repeated id would otherwise leave the old connection open and unreachable.
    close(connectionId);
    const usable = getUsable();
    if (usable === null) {
      events.connectionReset();
      return;
    }
    if (!browser.gathersLoopbackCandidates && isLoopback(ip)) {
      events.connectionReset();
      return;
    }
    // The hash views wasm memory only for this call.
    const target = { ip, port, remoteCertificateSha256: remoteCertificateSha256.slice() };
    let peerConnection: PeerConnection;
    try {
      peerConnection = usable.certificate.createPeerConnection();
    } catch (error) {
      // A browser whose clock disagrees with `now` can refuse a certificate the dialer still holds, on every dial, so
      // it logs no line.
      report.expected(error, { step: 'webrtc_peer_connection', metric: webRtcPeerConnectionMetric });
      events.connectionReset();
      return;
    }
    const connection: Connection = {
      connectionId,
      peerConnection,
      events,
      channels: new Map(),
      nextSubstreamId: 0,
      hasOutSubstream: false,
    };
    connections.set(connectionId, connection);

    peerConnection.addEventListener('connectionstatechange', () => {
      if (hasEnded(peerConnection.connectionState)) {
        reset(connection, `connection ${peerConnection.connectionState}`);
      }
    });
    peerConnection.addEventListener('negotiationneeded', () => {
      negotiate(peerConnection, target).catch((error: unknown) => {
        // A connection closed while it negotiates rejects as it ends, which is no defect.
        if (connections.get(connectionId) === connection && peerConnection.signalingState !== 'closed') {
          report.defect(error, {
            step: 'webrtc_negotiate',
            metric: webRtcNegotiateMetric,
            message: '[dot.li webrtc] Negotiating a WebRTC connection failed',
          });
        }
        reset(connection, error);
      });
    });
    peerConnection.addEventListener('datachannel', ({ channel }) => {
      if (connections.get(connectionId) === connection) {
        addChannel(connection, channel, 'inbound');
      }
    });
  }

  /** The certificate while it is ready and unexpired. Drops it for good, and reports why, once it expired. */
  function getUsable() {
    if (ready === null || now() < ready.certificate.expires) {
      return ready;
    }
    ready = null;
    report.expected(new Error('The WebRTC certificate expired'), {
      step: 'webrtc_certificate',
      metric: webRtcCertificateMetric,
      reason: 'expired',
      message: '[dot.li webrtc] The WebRTC certificate expired, so the light client dials no more WebRTC peers',
    });
    return null;
  }

  function openOutSubstream(connectionId: number): void {
    const connection = connections.get(connectionId);
    // The browser can close the connection before its state change reports it, and createDataChannel would throw.
    if (connection === undefined || connection.peerConnection.signalingState === 'closed') {
      return;
    }
    // libp2p runs its handshake on channel 0, which both sides open without announcing it, and wants every label empty.
    const options = connection.hasOutSubstream ? {} : { negotiated: true, id: 0 };
    connection.hasOutSubstream = true;
    let dataChannel: DataChannel;
    try {
      dataChannel = connection.peerConnection.createDataChannel('', options);
    } catch (error) {
      reset(connection, error);
      report.defect(error, {
        step: 'webrtc_data_channel',
        metric: webRtcDataChannelMetric,
        message: '[dot.li webrtc] The browser refused a WebRTC data channel',
      });
      return;
    }
    addChannel(connection, dataChannel, 'outbound');
  }

  function send(connectionId: number, substreamId: number, data: Uint8Array): void {
    const connection = connections.get(connectionId);
    const channel = connection?.channels.get(substreamId);
    // A channel can leave `open` before its close event reports the reset, and send would throw. The data can go, since
    // the substream is reset or about to be.
    if (connection === undefined || channel?.dataChannel.readyState !== 'open') {
      return;
    }
    channel.bufferedBytes += data.length;
    try {
      // The data views wasm memory only for this call.
      channel.dataChannel.send(data.slice());
    } catch (error) {
      // The substream lost data, so it cannot go on, but the connection's other substreams can.
      connection.channels.delete(substreamId);
      channel.dataChannel.close();
      connection.events.substreamReset(substreamId);
      report.defect(error, {
        step: 'webrtc_send',
        metric: webRtcSendMetric,
        message: '[dot.li webrtc] The browser refused data on an open WebRTC data channel',
      });
    }
  }

  function closeSubstream(connectionId: number, substreamId: number): void {
    const connection = connections.get(connectionId);
    const channel = connection?.channels.get(substreamId);
    connection?.channels.delete(substreamId);
    channel?.dataChannel.close();
  }

  function close(connectionId: number): void {
    const connection = connections.get(connectionId);
    if (connection !== undefined) {
      end(connection);
    }
  }

  function dispose(): void {
    // `end` deletes from the map it would iterate.
    for (const connection of [...connections.values()]) {
      end(connection);
    }
  }

  function addChannel(connection: Connection, dataChannel: DataChannel, direction: 'inbound' | 'outbound'): void {
    const substreamId = connection.nextSubstreamId;
    connection.nextSubstreamId += 1;
    const channel: Channel = { dataChannel, isOpen: false, bufferedBytes: 0 };
    connection.channels.set(substreamId, channel);
    dataChannel.binaryType = 'arraybuffer';
    const { events } = connection;

    dataChannel.addEventListener('open', () => {
      // Browsers have fired `open` twice, and the light client fails on a substream reported twice.
      if (!isHeld() || channel.isOpen) {
        return;
      }
      channel.isOpen = true;
      events.substreamOpened(substreamId, direction);
      events.writable(substreamId, OPEN_WRITABLE_BYTES);
    });
    dataChannel.addEventListener('error', onEnded);
    dataChannel.addEventListener('close', onEnded);
    dataChannel.addEventListener('bufferedamountlow', () => {
      if (!isHeld()) {
        return;
      }
      const drained = channel.bufferedBytes;
      channel.bufferedBytes = 0;
      events.writable(substreamId, drained);
    });
    dataChannel.addEventListener('message', ({ data }) => {
      if (isHeld()) {
        events.data(substreamId, new Uint8Array(data));
      }
    });

    function isHeld() {
      return connection.channels.get(substreamId) === channel;
    }

    function onEnded() {
      if (!isHeld()) {
        return;
      }
      // The light client hears of no substream that failed to open, and a retry would likely fail too.
      if (!channel.isOpen) {
        reset(connection, 'a data channel failed to open');
        return;
      }
      connection.channels.delete(substreamId);
      events.substreamReset(substreamId);
    }
  }

  function reset(connection: Connection, reason: unknown): void {
    if (connections.get(connection.connectionId) !== connection) {
      return;
    }
    end(connection);
    report.log.debug(`[dot.li webrtc] connection ${String(connection.connectionId)} reset:`, reason);
    connection.events.connectionReset();
  }

  function end(connection: Connection): void {
    connections.delete(connection.connectionId);
    connection.channels.clear();
    connection.peerConnection.close();
  }
}

async function loadCertificate(browser: WebRtcBrowser) {
  const certificate = await browser.generateCertificate();
  const sha256 =
    certificate.fingerprints === null
      ? await readOfferFingerprintSha256(certificate)
      : webRtcSdp.readFingerprintSha256(certificate.fingerprints);
  if (sha256 === null) {
    throw new Error('The WebRTC certificate has no SHA-256 fingerprint');
  }
  return { certificate, sha256 };
}

// A browser that lists no fingerprints, Firefox, writes them in its offers.
async function readOfferFingerprintSha256(certificate: LocalCertificate): Promise<Uint8Array | null> {
  const peerConnection = certificate.createPeerConnection();
  try {
    const offer = await peerConnection.createOffer();
    return webRtcSdp.readOfferFingerprintSha256(offer.sdp ?? '');
  } finally {
    peerConnection.close();
  }
}

async function negotiate(
  peerConnection: PeerConnection,
  target: { ip: string; port: number; remoteCertificateSha256: Uint8Array },
): Promise<void> {
  const { sdp = '' } = await peerConnection.createOffer();
  const { offer, ufragPwd } = webRtcSdp.mungeOffer(sdp);
  await peerConnection.setLocalDescription({ type: 'offer', sdp: offer });
  await peerConnection.setRemoteDescription({ type: 'answer', sdp: webRtcSdp.buildAnswer({ ...target, ufragPwd }) });
}

function hasEnded(state: RTCPeerConnectionState): boolean {
  switch (state) {
    case 'new':
    case 'connecting':
    case 'connected':
      return false;
    case 'disconnected':
    case 'failed':
    case 'closed':
      return true;
  }
}

function isLoopback(ip: string): boolean {
  return ip.startsWith('127.') || ip === '::1';
}

function createBrowserWebRtc(): WebRtcBrowser {
  return {
    async generateCertificate() {
      // Every browser must support ECDSA P-256 for a WebRTC certificate. Browsers cap its lifetime at 365 days, and a
      // shorter default would end WebRTC in a tab left open that long.
      const algorithm: EcKeyGenParams & { hash: string; expires: number } = {
        name: 'ECDSA',
        namedCurve: 'P-256',
        hash: 'SHA-256',
        expires: 365 * 24 * 60 * 60 * 1000,
      };
      const certificate = await RTCPeerConnection.generateCertificate(algorithm);
      return {
        // Firefox has no getFingerprints.
        fingerprints: typeof certificate.getFingerprints === 'function' ? certificate.getFingerprints() : null,
        expires: certificate.expires,
        createPeerConnection: () => new RTCPeerConnection({ certificates: [certificate] }),
      };
    },
    gathersLoopbackCandidates: !navigator.userAgent.includes('Firefox'),
  };
}
