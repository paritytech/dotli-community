// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The tab's one automatic reload per app for a short-lived load failure, until that app reaches the screen, and the
// screen that says so.

import { pageSessionStorage } from '@dotli/shared';
import { showError } from '@dotli/ui';
import { createClaimedReload, type ClaimedReloadParams } from './createClaimedReload.js';

type Params = Pick<ClaimedReloadParams, 'store' | 'timers' | 'reload'> & {
  /** Shows the screen that says the page reloads to try again. The page's error screen by default. */
  show?: () => void;
};

/** Builds the automatic retry over `store`. */
export function createAutoRetry({ store, timers, show = showTryingAgain, reload }: Params) {
  const claimedReload = createClaimedReload({
    key: 'dotli:auto-retry',
    store,
    reason: 'auto_retry',
    show,
    timers,
    reload,
  });

  return {
    /**
     * Claims the tab's one automatic retry of the app with the given label and, when the claim holds, shows the screen
     * that says so and reloads the page about a second later. True when the claim holds. An app whose claim is not yet
     * settled, or a tab that cannot store the claim, gets false and nothing shown. Throws what showing the screen
     * throws, before the reload is set.
     */
    start: claimedReload.start,
    /** Releases the claim when it is the given app's, so its next failure may retry once again. */
    settle: claimedReload.release,
  };
}

export type AutoRetry = ReturnType<typeof createAutoRetry>;

/** The page's automatic retry, claimed in the tab's session storage. */
export const autoRetry = createAutoRetry({ store: pageSessionStorage });

function showTryingAgain(): void {
  // No buttons, since the page is already doing what a Reload button would.
  showError('Trying again', { detail: 'Loading was interrupted, so dot.li is reloading the page once.' });
}
