// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * The SDP a browser dialer exchanges for a libp2p WebRTC direct connection. The remote never sends an answer, so the
 * dialer munges its own offer and builds the answer from the peer's address and certificate hash.
 */

/** One entry of a certificate's fingerprints, shaped as the browser's `RTCDtlsFingerprint`. */
export type DtlsFingerprint = {
  algorithm?: string;
  value?: string;
};

type BuildAnswerParams = {
  /** An IPv4 or IPv6 literal, IPv6 without brackets. */
  ip: string;
  port: number;
  remoteCertificateSha256: Uint8Array;
  ufragPwd: string;
};

export const webRtcSdp = {
  mungeOffer,
  buildAnswer,
  readFingerprintSha256,
  readOfferFingerprintSha256,
};

/**
 * Sets the offer's ice-ufrag and ice-pwd both to the libp2p value derived from the browser's own pwd. Returns the
 * munged offer and that value, which the answer repeats.
 *
 * Throws an `Error` when the offer has no ice-pwd, or no UDP data channel, which the answer requires.
 */
function mungeOffer(offer: string): { offer: string; ufragPwd: string } {
  if (!/^m=application\s+\d+\s+UDP\/DTLS\/SCTP\s+webrtc-datachannel$/m.test(offer)) {
    throw new Error(`Local SDP offer has no m=application UDP/DTLS/SCTP webrtc-datachannel line`);
  }
  // The browser's pwd already meets the ICE constraints, so it is reused instead of a fresh random string.
  const browserPwd = /^a=ice-pwd:(.+)$/m.exec(offer)?.[1];
  if (browserPwd === undefined) {
    throw new Error(`Local SDP offer has no a=ice-pwd line`);
  }
  const ufragPwd = `libp2p+webrtc+v1/${browserPwd}`;
  const munged = offer
    .replace(/^a=ice-ufrag.*$/m, () => `a=ice-ufrag:${ufragPwd}`)
    .replace(/^a=ice-pwd.*$/m, () => `a=ice-pwd:${ufragPwd}`);
  return { offer: munged, ufragPwd };
}

/** The SDP answer of a libp2p WebRTC direct peer at `ip` and UDP `port`, whose certificate hashes to the given bytes. */
function buildAnswer({ ip, port, remoteCertificateSha256, ufragPwd }: BuildAnswerParams): string {
  const ipVersion = ip.includes(':') ? '6' : '4';
  const udpPort = String(port);
  const fingerprint = Array.from(remoteCertificateSha256, byte =>
    byte.toString(16).padStart(2, '0').toUpperCase(),
  ).join(':');
  const lines = [
    'v=0',
    // Dummy origin values keep the peer anonymous.
    `o=- 0 0 IN IP${ipVersion} ${ip}`,
    's=-',
    't=0 0',
    // The peer has a public address and answers ICE checks only.
    'a=ice-lite',
    // The protocol must match the offer's, which mungeOffer checked is UDP.
    `m=application ${udpPort} UDP/DTLS/SCTP webrtc-datachannel`,
    `c=IN IP${ipVersion} ${ip}`,
    'a=mid:0',
    // RFC 8839 ICE, not the legacy RFC 5245.
    'a=ice-options:ice2',
    `a=ice-ufrag:${ufragPwd}`,
    `a=ice-pwd:${ufragPwd}`,
    `a=fingerprint:sha-256 ${fingerprint}`,
    // The peer only accepts the DTLS handshake.
    'a=setup:passive',
    // The SCTP port, apart from the UDP port of the m-line.
    'a=sctp-port:5000',
    // Required by the libp2p WebRTC spec.
    'a=max-message-size:16384',
    `a=candidate:1 1 UDP 1 ${ip} ${udpPort} typ host`,
  ];
  // Chrome fails to parse an answer without the trailing line feed.
  return `${lines.join('\n')}\n`;
}

/** The SHA-256 of a certificate from its fingerprints, or `null` when none is a well-formed SHA-256. */
function readFingerprintSha256(fingerprints: readonly DtlsFingerprint[]): Uint8Array | null {
  const value = fingerprints.find(f => f.algorithm?.toLowerCase() === 'sha-256')?.value;
  return value === undefined ? null : parseFingerprintHex(value);
}

/**
 * The SHA-256 of the local certificate from an offer's fingerprint line, or `null` when the offer has none.
 *
 * Firefox has no `RTCCertificate.getFingerprints`, but its offers carry the fingerprint. Chrome's do not.
 */
function readOfferFingerprintSha256(offer: string): Uint8Array | null {
  const value = /^a=fingerprint:sha-256\s+(\S+)/im.exec(offer)?.[1];
  return value === undefined ? null : parseFingerprintHex(value);
}

function parseFingerprintHex(value: string): Uint8Array | null {
  const pairs = value.split(':');
  if (pairs.length !== 32 || !pairs.every(pair => /^[0-9a-fA-F]{2}$/.test(pair))) {
    return null;
  }
  return Uint8Array.from(pairs, pair => Number.parseInt(pair, 16));
}
