// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// Records every RTCPeerConnection a frame makes, so a spec sees what a WebRTC dialer connected with no hook in the
// product. A cross-origin frame runs the context's init scripts too.

import type { BrowserContext, Frame } from '@playwright/test';

declare global {
  /** The RTCPeerConnections the frame made since it loaded, oldest first. */
  var __dotliPeerConnections: RTCPeerConnection[] | undefined;
}

/** One RTCPeerConnection a frame made, as it stands now. */
export type PeerConnectionView = {
  state: RTCPeerConnectionState;
  /** The address and port the remote description offers, or `null` before it is set. */
  remote: string | null;
  /** What its transports received, or `null` once it is closed. */
  bytesReceived: number | null;
};

/** Makes every frame of `context` record the RTCPeerConnections it makes, from its next load on. */
export async function recordPeerConnections(context: BrowserContext): Promise<void> {
  await context.addInitScript(() => {
    const recorded: RTCPeerConnection[] = [];
    globalThis.__dotliPeerConnections = recorded;
    // A subclass keeps the native static `generateCertificate`, which a dialer calls before it builds a connection.
    globalThis.RTCPeerConnection = class extends RTCPeerConnection {
      constructor(configuration?: RTCConfiguration) {
        super(configuration);
        recorded.push(this);
      }
    };
  });
}

/** Reads each RTCPeerConnection `frame` made, with its received bytes from `getStats()`. */
export async function readPeerConnections(frame: Frame): Promise<PeerConnectionView[]> {
  return frame.evaluate(() =>
    Promise.all(
      (globalThis.__dotliPeerConnections ?? []).map(async connection => {
        const state = connection.connectionState;
        const remote =
          /^a=candidate:\S+ \d+ \S+ \d+ (\S+) (\d+)/m
            .exec(connection.remoteDescription?.sdp ?? '')
            ?.slice(1)
            .join(':') ?? null;
        if (state === 'closed') {
          return { state, remote, bytesReceived: null };
        }
        // Only transport reports count, as candidate pairs and candidates repeat the same bytes.
        const reports: Iterable<RTCStats & Pick<RTCTransportStats, 'bytesReceived'>> = (
          await connection.getStats()
        ).values();
        let bytesReceived = 0;
        for (const report of reports) {
          if (report.type === 'transport') {
            bytesReceived += report.bytesReceived ?? 0;
          }
        }
        return { state, remote, bytesReceived };
      }),
    ),
  );
}
