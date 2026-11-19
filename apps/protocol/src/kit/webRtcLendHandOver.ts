// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// How a tab's protocol iframe hands the SharedWorker its WebRTC lend. It travels on the tab's worker port beside the
// transport's byte frames, which the transport ignores, so only its `kind` tells it apart. Both ends ship in one
// build, so it has no version field and its reader trusts its shape.

import type { WebRtcLender } from '@dotli/chains';

/** The tag that picks the hand-over out of what else the tab's worker port carries. */
const HAND_OVER_KIND = 'webrtc-lend';

/** Names the lock a lender holds while its page lives. */
const LENDER_LOCK_PREFIX = 'dotli-webrtc-lender';

/** A tab's lend, posted with `port` in the transfer list. */
export type WebRtcLendHandOver = {
  kind: typeof HAND_OVER_KIND;
  lenderId: string;
  /** The hash of the certificate the lender's dialer presents. */
  certificateSha256: ArrayBuffer;
  /** The worker's end of the lend's own port. */
  port: WebRtcLender['port'];
};

/** Whether `data`, a message from a tab's worker port, is a lend's hand-over. */
export function isWebRtcLendHandOver(data: unknown): data is WebRtcLendHandOver {
  return typeof data === 'object' && data !== null && 'kind' in data && data.kind === HAND_OVER_KIND;
}

/** The name of the Web Lock the lender `lenderId` holds until its page goes away. */
export function toLenderLockName(lenderId: string): string {
  return `${LENDER_LOCK_PREFIX}:${lenderId}`;
}
