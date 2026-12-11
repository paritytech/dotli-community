// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// A reload the page makes by itself once per claim value: the claim, the screen that says so, the wait and the reload.

import { realTimers, type Timers } from '@dotli/shared';
import { createStoredAtom, type PersistentAtomParams } from '@dotli/stores-persistent';
import { markAndReload, type Continuation } from './createContinuation.js';

export type ClaimedReloadParams = {
  /** The storage key the claim is kept under. */
  key: string;
  /** Where the claim is kept. Its reads and writes never throw. */
  store: PersistentAtomParams<string>['storage'];
  /** The reason the reload records for the next load. */
  reason: Continuation;
  /** Shows the screen that says why the page reloads. */
  show: () => void;
  /** The timers the wait runs on. The page's own by default. */
  timers?: Pick<Timers, 'setTimeout'> | undefined;
  /** Records the reason and reloads the page. The page's own reload by default. */
  reload?: ((reason: Continuation) => void) | undefined;
};

/** Long enough for the user to read the screen that says why the page reloads. */
const DELAY_MS = 1_000;

/** Builds a reload claimed under `key` in `store`. */
export function createClaimedReload({
  key,
  store,
  reason,
  show,
  timers = realTimers,
  reload = markAndReload,
}: ClaimedReloadParams) {
  const claim = createStoredAtom({
    key,
    storage: store,
    // Nothing has claimed the reload.
    initial: '',
    decode: raw => raw,
    encode: claimed => claimed,
  });

  function start(value: string): boolean {
    if (claim.get() === value) {
      return false;
    }
    claim.set(value);
    // A storage that drops the write leaves the claim as it was, so a tab that cannot remember it never reloads in a loop.
    if (claim.get() !== value) {
      return false;
    }
    show();
    timers.setTimeout(() => {
      reload(reason);
    }, DELAY_MS);
    return true;
  }

  function release(value: string): void {
    if (claim.get() === value) {
      claim.set('');
    }
  }

  return {
    /**
     * Claims the reload for `value` and, when the claim holds, shows the screen that says so and reloads the page about
     * a second later. True when the claim holds. A value that already holds the claim, or a tab that cannot store it,
     * gets false and nothing shown. Throws what showing the screen throws, before the reload is set.
     */
    start,
    /** Releases the claim when `value` holds it, so `value` may claim the reload again. */
    release,
  };
}
