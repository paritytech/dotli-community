// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { webRtcSdp } from './webRtcSdp.js';

const CERTIFICATE_SHA256 = Uint8Array.from({ length: 32 }, (_, index) => index * 8);
const CERTIFICATE_HEX = Array.from(CERTIFICATE_SHA256, byte => byte.toString(16).padStart(2, '0').toUpperCase()).join(
  ':',
);

function buildOffer(lines: readonly string[]): string {
  return `${lines.join('\r\n')}\r\n`;
}

const OFFER_LINES = [
  'v=0',
  'o=- 4611 2 IN IP4 127.0.0.1',
  's=-',
  't=0 0',
  'm=application 9 UDP/DTLS/SCTP webrtc-datachannel',
  'c=IN IP4 0.0.0.0',
  'a=ice-ufrag:Ab3d',
  'a=ice-pwd:browserPwd+/0123456789abcd',
  `a=fingerprint:sha-256 ${CERTIFICATE_HEX}`,
  'a=setup:actpass',
  'a=mid:0',
  'a=sctp-port:5000',
];

describe('webRtcSdp', () => {
  it('As the WebRTC dialer, I munge my offer so ufrag and pwd both carry the libp2p value', () => {
    // Given
    const offer = buildOffer(OFFER_LINES);

    // When
    const munged = webRtcSdp.mungeOffer(offer);

    // Then
    expect(munged).toEqual({
      offer: buildOffer(
        OFFER_LINES.map(line => {
          if (line.startsWith('a=ice-ufrag:')) {
            return 'a=ice-ufrag:libp2p+webrtc+v1/browserPwd+/0123456789abcd';
          }
          if (line.startsWith('a=ice-pwd:')) {
            return 'a=ice-pwd:libp2p+webrtc+v1/browserPwd+/0123456789abcd';
          }
          return line;
        }),
      ),
      ufragPwd: 'libp2p+webrtc+v1/browserPwd+/0123456789abcd',
    });
  });

  it.each([
    { kind: 'no ice-pwd', drop: 'a=ice-pwd:' },
    { kind: 'no UDP data channel', drop: 'm=application' },
  ])('As the WebRTC dialer, I fail to munge an offer with $kind', ({ drop }) => {
    // Given
    const offer = buildOffer(OFFER_LINES.filter(line => !line.startsWith(drop)));

    // When
    const munge = () => webRtcSdp.mungeOffer(offer);

    // Then
    expect(munge).toThrow(Error);
  });

  it('As the WebRTC dialer, I build the answer of an IPv4 peer', () => {
    // When
    const answer = webRtcSdp.buildAnswer({
      ip: '192.0.2.7',
      port: 30333,
      remoteCertificateSha256: CERTIFICATE_SHA256,
      ufragPwd: 'libp2p+webrtc+v1/pwd',
    });

    // Then
    expect(answer).toBe(
      [
        'v=0',
        'o=- 0 0 IN IP4 192.0.2.7',
        's=-',
        't=0 0',
        'a=ice-lite',
        'm=application 30333 UDP/DTLS/SCTP webrtc-datachannel',
        'c=IN IP4 192.0.2.7',
        'a=mid:0',
        'a=ice-options:ice2',
        'a=ice-ufrag:libp2p+webrtc+v1/pwd',
        'a=ice-pwd:libp2p+webrtc+v1/pwd',
        `a=fingerprint:sha-256 ${CERTIFICATE_HEX}`,
        'a=setup:passive',
        'a=sctp-port:5000',
        'a=max-message-size:16384',
        'a=candidate:1 1 UDP 1 192.0.2.7 30333 typ host',
        '',
      ].join('\n'),
    );
  });

  it('As the WebRTC dialer, I build the answer of an IPv6 peer with IP6 address lines', () => {
    // When
    const answer = webRtcSdp.buildAnswer({
      ip: '2001:db8::7',
      port: 30333,
      remoteCertificateSha256: CERTIFICATE_SHA256,
      ufragPwd: 'libp2p+webrtc+v1/pwd',
    });

    // Then
    expect(answer.split('\n').filter(line => /^[oc]=/.test(line))).toEqual([
      'o=- 0 0 IN IP6 2001:db8::7',
      'c=IN IP6 2001:db8::7',
    ]);
  });

  it('As the WebRTC dialer, I read the certificate hash from its SHA-256 fingerprint', () => {
    // Given
    const fingerprints = [
      { algorithm: 'sha-1', value: '00:11' },
      { algorithm: 'sha-256', value: CERTIFICATE_HEX.toLowerCase() },
    ];

    // When
    const sha256 = webRtcSdp.readFingerprintSha256(fingerprints);

    // Then
    expect(sha256).toEqual(CERTIFICATE_SHA256);
  });

  it.each([
    { kind: 'no SHA-256 entry', fingerprints: [{ algorithm: 'sha-1', value: '00:11' }] },
    { kind: 'a short value', fingerprints: [{ algorithm: 'sha-256', value: '00:11' }] },
    {
      kind: 'a value that is not hex',
      fingerprints: [{ algorithm: 'sha-256', value: CERTIFICATE_HEX.replace('00', 'zz') }],
    },
  ])('As the WebRTC dialer, I read no certificate hash from fingerprints with $kind', ({ fingerprints }) => {
    // When
    const sha256 = webRtcSdp.readFingerprintSha256(fingerprints);

    // Then
    expect(sha256).toBeNull();
  });

  it('As the WebRTC dialer in Firefox, I read the certificate hash from my offer', () => {
    // Given
    const offer = buildOffer(OFFER_LINES);

    // When
    const sha256 = webRtcSdp.readOfferFingerprintSha256(offer);

    // Then
    expect(sha256).toEqual(CERTIFICATE_SHA256);
  });

  it('As the WebRTC dialer, I read no certificate hash from an offer without a fingerprint', () => {
    // Given
    const offer = buildOffer(OFFER_LINES.filter(line => !line.startsWith('a=fingerprint:')));

    // When
    const sha256 = webRtcSdp.readOfferFingerprintSha256(offer);

    // Then
    expect(sha256).toBeNull();
  });
});
