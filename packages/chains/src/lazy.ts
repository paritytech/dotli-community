// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// Kept out of index.ts, which must stay pure re-exports for rolldown to drop unused ones from a chunk.

import type * as ProviderNamespace from './createLightClient.js';
import type * as WebRtcDialerNamespace from './createWebRtcDialer.js';
import type * as WebRtcLendNamespace from './lendWebRtcDialer.js';

export type ProviderModule = typeof ProviderNamespace;

export type WebRtcLenderModule = Pick<typeof WebRtcDialerNamespace, 'createWebRtcDialer'> &
  Pick<typeof WebRtcLendNamespace, 'lendWebRtcDialer'>;

/** Loads the light client's module in its own chunk, so it stays off the boot path until called. */
export function loadProvider(): Promise<ProviderModule> {
  return import('./createLightClient.js');
}

/** Loads the browser dialer and the lender side of a lend in their own chunk, so a tab that never lends loads neither. */
export function loadWebRtcLender(): Promise<WebRtcLenderModule> {
  return Promise.all([import('./createWebRtcDialer.js'), import('./lendWebRtcDialer.js')]).then(
    ([{ createWebRtcDialer }, { lendWebRtcDialer }]) => ({ createWebRtcDialer, lendWebRtcDialer }),
  );
}
