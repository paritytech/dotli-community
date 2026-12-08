// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { SITE_ID } from '@dotli/config';
import { createReporter, defineCount } from '@dotli/metrics';
import { getProtocolClient } from '@dotli/protocol';
import { atom } from 'nanostores';

const report = createReporter({ flow: 'wallet' });
const releaseMetric = defineCount<'error'>('local_signer.release');
let pageLease: Promise<AbortSignal> | undefined;
export type WalletPauseReason = 'moved' | 'changed' | 'lost';
export const walletPause = atom<{ reason: WalletPauseReason | null; resuming: boolean }>({
  reason: null,
  resuming: false,
});

/** Every local signing core in this tab shares one owner lease and stops before it is released. */
export function acquireLocalSignerOwnership(): Promise<AbortSignal> {
  pageLease ??= acquire();
  return pageLease;
}

async function acquire(): Promise<AbortSignal> {
  const client = getProtocolClient();
  const owner = new AbortController();
  const lease = client.sharedWallet.takeOwnership(SITE_ID);
  const stopAuth = client.sharedAuth.subscribe(change => {
    if (change.value.siteId !== SITE_ID) {
      return;
    }
    if (change.tag === 'wallet') {
      stop('changed');
    } else if (change.tag === 'walletOwnerRevoked') {
      void lease.then(
        token => {
          if (token === change.value.lease) {
            stop('moved');
          }
        },
        () => undefined,
      );
    }
  });
  const stopFrame = client.sharedStore.status.listen(status => {
    if (status === 'unavailable') {
      stop('lost');
    }
  });
  window.addEventListener('pagehide', onPageHide, { once: true });

  try {
    await lease;
    owner.signal.throwIfAborted();
    return owner.signal;
  } catch (error) {
    cleanup();
    if (!owner.signal.aborted) {
      pageLease = undefined;
    }
    throw error;
  }

  function cleanup(): void {
    stopAuth();
    stopFrame();
    window.removeEventListener('pagehide', onPageHide);
  }

  function onPageHide(event: PageTransitionEvent): void {
    stop(event.persisted ? 'lost' : null);
  }

  function stop(reason: WalletPauseReason | null): void {
    if (owner.signal.aborted) {
      return;
    }
    // Abort listeners dispose their signing workers synchronously, before the frame releases the lock.
    owner.abort(new Error('This tab no longer owns the local account'));
    cleanup();
    if (reason !== null) {
      walletPause.set({ reason, resuming: false });
      const interaction = new AbortController();
      const resume = (): void => {
        interaction.abort();
        walletPause.set({ reason, resuming: true });
        window.location.reload();
      };
      const options = { capture: true, signal: interaction.signal };
      window.addEventListener('pointerdown', resume, options);
      window.addEventListener('keydown', resume, options);
      // A click in a sandboxed product frame blurs its host; the event does not bubble to the host page.
      window.addEventListener(
        'blur',
        () => {
          if (document.activeElement instanceof HTMLIFrameElement) {
            resume();
          }
        },
        options,
      );
    }
    void lease
      .then(token => client.sharedWallet.releaseOwnership(SITE_ID, token))
      .catch((error: unknown) => {
        if (reason !== null) {
          report.expected(error, { step: 'ownership_release', metric: releaseMetric });
        }
      });
  }
}
