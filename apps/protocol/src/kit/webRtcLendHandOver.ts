// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// How a tab's protocol iframe hands the SharedWorker its WebRTC lend, how the worker asks a tab for one, and how the
// worker probes its lender, which answers. All travel on the tab's worker port beside the transport's byte frames, so
// only their `kind` tells them apart. Both ends ship in one build, so none has a version field and each reader trusts
// its shape.

import type { WebRtcLender } from '@dotli/chains';
import type { Network } from '@dotli/config/fixed';

/** The tag that picks the hand-over out of what else the tab's worker port carries. */
const HAND_OVER_KIND = 'webrtc-lend';

/** The tag that picks the worker's ask out of what else the tab's worker port carries. */
const ASK_KIND = 'webrtc-lend-ask';

/** The tag that picks the worker's probe of its lender out of what else the tab's worker port carries. */
const PROBE_KIND = 'webrtc-lend-probe';

/** The tag that picks the lender's answer to a probe out of what else the tab's worker port carries. */
const PROBE_ANSWER_KIND = 'webrtc-lend-probe-answer';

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

/** The worker's ask that a tab take the election lock by force and lend, posted while the worker holds no lend. */
export type WebRtcLendAsk = { kind: typeof ASK_KIND };

/** The one ask the worker posts. It carries nothing, since the tab decides from its own state whether it acts. */
export const WEBRTC_LEND_ASK: WebRtcLendAsk = { kind: ASK_KIND };

/** Whether `data`, a message from the tab's worker port, is the worker's ask for a lend. */
export function isWebRtcLendAsk(data: unknown): data is WebRtcLendAsk {
  return typeof data === 'object' && data !== null && 'kind' in data && data.kind === ASK_KIND;
}

/** The worker's probe of the tab that lends to it, posted on each tick while the lend holds. */
export type WebRtcLendProbe = { kind: typeof PROBE_KIND };

/** The one probe the worker posts. It carries nothing, since a lender answers each probe alike. */
export const WEBRTC_LEND_PROBE: WebRtcLendProbe = { kind: PROBE_KIND };

/** Whether `data`, a message from the tab's worker port, is the worker's probe of its lender. */
export function isWebRtcLendProbe(data: unknown): data is WebRtcLendProbe {
  return typeof data === 'object' && data !== null && 'kind' in data && data.kind === PROBE_KIND;
}

/** A lender's answer to the worker's probe, which tells the worker its page still runs. */
export type WebRtcLendProbeAnswer = { kind: typeof PROBE_ANSWER_KIND };

/** The one answer a lender posts. */
export const WEBRTC_LEND_PROBE_ANSWER: WebRtcLendProbeAnswer = { kind: PROBE_ANSWER_KIND };

/** Whether `data`, a message from a tab's worker port, is a lender's answer to a probe. */
export function isWebRtcLendProbeAnswer(data: unknown): data is WebRtcLendProbeAnswer {
  return typeof data === 'object' && data !== null && 'kind' in data && data.kind === PROBE_ANSWER_KIND;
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
