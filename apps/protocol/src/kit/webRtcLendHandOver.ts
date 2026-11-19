// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// How a tab's protocol iframe hands the SharedWorker its WebRTC lend. It travels on the tab's worker port beside the
// transport's byte frames, which the transport ignores, so only its `kind` tells it apart. Both ends ship in one
// build, so it has no version field and its reader trusts its shape.

import type { WebRtcLender } from '@dotli/chains';
import type { Network } from '@dotli/config/fixed';

/** The tag that picks the hand-over out of what else the tab's worker port carries. */
const HAND_OVER_KIND = 'webrtc-lend';

/** Names the lock a lender holds while its page lives. */
const LENDER_LOCK_PREFIX = 'dotli-webrtc-lender';

/** Names the lock whose holder lends its dialer to the worker. */
const ELECTION_LOCK_PREFIX = 'dotli-webrtc-election';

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

/**
 * The name of the Web Lock whose holder lends to the worker of `network` loaded from `workerUrl`. Web Locks are per
 * origin and every network's frame shares one, and a deploy leaves the older build's worker serving its tabs, so the
 * name carries both, and a tab never lends to another network's worker or to another build's.
 */
export function toElectionLockName(network: Network, workerUrl: string): string {
  return `${ELECTION_LOCK_PREFIX}:${network}:${workerUrl}`;
}
