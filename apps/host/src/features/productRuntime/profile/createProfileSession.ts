// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { AuthState } from '@parity/truapi-host';

/** A stored-session event retires presentations before the next auth report arrives. */
export function createProfileSession(ended: AbortSignal) {
  let generation = new AbortController();
  let account: string | undefined;
  const resets = new Set<() => void>();

  function reset(): void {
    generation.abort();
    generation = new AbortController();
    for (const clear of resets) {
      clear();
    }
  }

  return {
    reset,
    signal: () => AbortSignal.any([ended, generation.signal]),
    authChanged(state: AuthState) {
      const next =
        state.tag === 'Connected' ? `${state.value.publicKey}:${state.value.identityAccountId ?? ''}` : undefined;
      if (next !== account) {
        account = next;
        reset();
      }
    },
    track(clear: () => void) {
      resets.add(clear);
      return () => {
        resets.delete(clear);
      };
    },
  };
}
