// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The tab's one automatic reload per app for a short-lived load failure: the claim, the screen that says so, the wait
// and the reload.

import { pageSessionStorage, realTimers, type Timers } from '@dotli/shared';
import { createStoredAtom, type PersistentAtomParams } from '@dotli/stores-persistent';
import { showError } from '@dotli/ui';
import { markAndReload, type Continuation } from './createContinuation.js';

type Params = {
  /** Where the claim is kept. Its reads and writes never throw. */
  store: PersistentAtomParams<string>['storage'];
  /** The timers the wait runs on. The page's own by default. */
  timers?: Pick<Timers, 'setTimeout'>;
  /** Shows the screen that says the page reloads to try again. The page's error screen by default. */
  show?: () => void;
  /** Records the reason and reloads the page. The page's own reload by default. */
  reload?: (reason: Continuation) => void;
};

const KEY = 'dotli:auto-retry';

/** Long enough for the user to read the screen that says the page reloads to try again. */
const DELAY_MS = 1_000;

/** Builds the automatic retry over `store`. */
export function createAutoRetry({
  store,
  timers = realTimers,
  show = showTryingAgain,
  reload = markAndReload,
}: Params) {
  const claim = createStoredAtom({
    key: KEY,
    storage: store,
    // No app has claimed the retry.
    initial: '',
    decode: raw => raw,
    encode: claimed => claimed,
  });

  function start(label: string): boolean {
    if (claim.get() === label) {
      return false;
    }
    claim.set(label);
    // A storage that drops the write leaves the claim as it was, so a tab that cannot remember it never reloads in a loop.
    if (claim.get() !== label) {
      return false;
    }
    show();
    timers.setTimeout(() => {
      reload('auto_retry');
    }, DELAY_MS);
    return true;
  }

  function settle(label: string): void {
    if (claim.get() === label) {
      claim.set('');
    }
  }

  return {
    /**
     * Claims the tab's one automatic retry of the app `label` and, when the claim holds, shows the screen that says so
     * and reloads the page about a second later. True when the claim holds. An app whose claim is not yet settled, or
     * a tab that cannot store the claim, gets false and nothing shown. Throws what showing the screen throws, before
     * the reload is set.
     */
    start,
    /** Releases the claim when it is the app `label`'s, so its next failure may retry once again. Never throws. */
    settle,
  };
}

export type AutoRetry = ReturnType<typeof createAutoRetry>;

/** The page's automatic retry, claimed in the tab's session storage. */
export const autoRetry = createAutoRetry({ store: pageSessionStorage });

function showTryingAgain(): void {
  // No buttons, since the page is already doing what a Reload button would.
  showError('Trying again', { detail: 'Loading was interrupted, so dot.li is reloading the page once.' });
}
