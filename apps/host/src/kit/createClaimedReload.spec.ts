// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { createManualTimers, createMemoryStorage } from '@dotli/shared/testing';
import { createClaimedReload, type ClaimedReloadParams } from './createClaimedReload.js';
import type { Continuation } from './createContinuation.js';
import { createBlockedStorage } from '../testing/createBlockedStorage.js';

describe('createClaimedReload', () => {
  it('As a user whose page reloads by itself, I have about a second to read why before the page reloads with its reason', async () => {
    // Given
    const { claimedReload, timers, reloads, countShown } = setupClaimedReload({ store: createMemoryStorage() });

    // When
    const claimed = claimedReload.start('a');
    await timers.advance(999);
    const beforeTheSecond = [...reloads];
    await timers.advance(1);

    // Then
    expect({ claimed, shown: countShown(), beforeTheSecond, reloads }).toEqual({
      claimed: true,
      shown: 1,
      beforeTheSecond: [],
      reloads: ['auto_retry'],
    });
  });

  it('As a user whose page meets the same cause twice, I start a reload each time and only the first claim holds and shows the screen', () => {
    // Given
    const { claimedReload, countShown } = setupClaimedReload({ store: createMemoryStorage() });

    // When
    const claims = [claimedReload.start('a'), claimedReload.start('a')];

    // Then
    expect({ claims, shown: countShown() }).toEqual({ claims: [true, false], shown: 1 });
  });

  it('As a user whose tab already reloaded for one value, I start a reload for another and my claim holds', () => {
    // Given
    const { claimedReload } = setupClaimedReload({ store: createMemoryStorage({ entries: { 'test:reload': 'a' } }) });

    // When
    const claimed = claimedReload.start('b');

    // Then
    expect(claimed).toBe(true);
  });

  it('As a user whose claim was released, I start a reload for the same value and my claim holds again', () => {
    // Given
    const { claimedReload } = setupClaimedReload({ store: createMemoryStorage() });
    claimedReload.start('a');
    claimedReload.release('a');

    // When
    const claimed = claimedReload.start('a');

    // Then
    expect(claimed).toBe(true);
  });

  it('As a user whose claim another value tried to release, I start a reload for the claimed value and it is still refused', () => {
    // Given
    const { claimedReload } = setupClaimedReload({ store: createMemoryStorage() });
    claimedReload.start('a');
    claimedReload.release('b');

    // When
    const claimed = claimedReload.start('a');

    // Then
    expect(claimed).toBe(false);
  });

  it('As a user whose tab has no sessionStorage, I start a reload and my claim does not hold, so nothing shows and the page never reloads', async () => {
    // Given
    const { claimedReload, timers, countShown, reloads } = setupClaimedReload({ store: createBlockedStorage() });

    // When
    const claimed = claimedReload.start('a');
    await timers.advance(1_000);

    // Then
    expect({ claimed, shown: countShown(), reloads }).toEqual({ claimed: false, shown: 0, reloads: [] });
  });
});

/** Builds a reload claimed under `test:reload` in `store`, with the screens it shows and the reloads it asks for counted. */
function setupClaimedReload({ store }: Pick<ClaimedReloadParams, 'store'>) {
  const timers = createManualTimers();
  const reloads: Continuation[] = [];
  let shown = 0;
  const claimedReload = createClaimedReload({
    key: 'test:reload',
    store,
    reason: 'auto_retry',
    show() {
      shown += 1;
    },
    timers,
    reload: reason => reloads.push(reason),
  });
  return { claimedReload, timers, reloads, countShown: () => shown };
}
