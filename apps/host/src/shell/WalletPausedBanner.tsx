// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { Show } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { useStore } from '@dotli/stores-solid';
import { walletPause, type WalletPauseReason } from '../features/account/index.js';
import s from './WalletPausedBanner.module.css';

export const WALLET_PAUSED_COPY: Record<WalletPauseReason, { paused: string; resuming: string }> = {
  moved: {
    paused: 'Your account is active in another tab. Click or type here to use it in this tab.',
    resuming: 'Moving your account to this tab…',
  },
  changed: {
    paused: 'Your account changed in another tab. Click or type here to reload.',
    resuming: 'Reloading with your updated account…',
  },
  lost: {
    paused: 'This tab can’t use your account right now. Click or type here to try again.',
    resuming: 'Restoring your account in this tab…',
  },
};

/** Shown while this tab may not sign with the local wallet. Any click or key press here resumes it. */
export function WalletPausedBanner(): JSX.Element {
  const pause = useStore(walletPause);
  return (
    <Show when={pause().reason}>
      {reason => (
        <p
          class={s['banner']}
          role="status"
          data-testid="wallet-paused-banner"
          data-reason={reason()}
          aria-busy={pause().resuming ? 'true' : 'false'}
        >
          {WALLET_PAUSED_COPY[reason()][pause().resuming ? 'resuming' : 'paused']}
        </p>
      )}
    </Show>
  );
}
