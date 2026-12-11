// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { createManualTimers, createMemoryStorage } from '@dotli/shared/testing';
import { createAutoRetry } from './createAutoRetry.js';
import type { Continuation } from './createContinuation.js';
import { createBlockedStorage } from '../testing/createBlockedStorage.js';

describe('createAutoRetry', () => {
  it('As a user whose app fails to load, I start a retry and the page reloads as an automatic retry after a second', async () => {
    // Given
    const { autoRetry, timers, reloads, countShown } = setupAutoRetry({ store: createMemoryStorage() });

    // When
    const claimed = autoRetry.start('app.dot');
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

  it('As a user whose app fails again after its retry, I start a retry for the same app and it is refused and shows nothing', () => {
    // Given
    const { autoRetry, countShown } = setupAutoRetry({ store: createMemoryStorage() });
    autoRetry.start('app.dot');

    // When
    const claimed = autoRetry.start('app.dot');

    // Then
    expect({ claimed, shown: countShown() }).toEqual({ claimed: false, shown: 1 });
  });

  it('As a user whose retry was spent on one app, I start a retry for another app and my claim holds', () => {
    // Given
    const { autoRetry } = setupAutoRetry({ store: createMemoryStorage() });
    autoRetry.start('app.dot');

    // When
    const claimed = autoRetry.start('other.dot');

    // Then
    expect(claimed).toBe(true);
  });

  it('As a user whose app reached the screen after its retry, I settle it and a later failure may retry again', () => {
    // Given
    const { autoRetry } = setupAutoRetry({ store: createMemoryStorage() });
    autoRetry.start('app.dot');

    // When
    autoRetry.settle('app.dot');
    const claimed = autoRetry.start('app.dot');

    // Then
    expect(claimed).toBe(true);
  });

  it('As a user whose other app reached the screen, I settle it and the claim of the failed app stays', () => {
    // Given
    const { autoRetry } = setupAutoRetry({ store: createMemoryStorage() });
    autoRetry.start('app.dot');

    // When
    autoRetry.settle('other.dot');
    const claimed = autoRetry.start('app.dot');

    // Then
    expect(claimed).toBe(false);
  });

  it('As a user whose tab has no sessionStorage, I start a retry and my claim does not hold, so nothing shows and the page never reloads', async () => {
    // Given
    const { autoRetry, timers, countShown, reloads } = setupAutoRetry({ store: createBlockedStorage() });

    // When
    const claimed = autoRetry.start('app.dot');
    await timers.advance(1_000);

    // Then
    expect({ claimed, shown: countShown(), reloads }).toEqual({ claimed: false, shown: 0, reloads: [] });
  });
});

/** Builds the automatic retry over `store`, with the screens it shows and the reloads it asks for counted. */
function setupAutoRetry({ store }: { store: Parameters<typeof createAutoRetry>[0]['store'] }) {
  const timers = createManualTimers();
  const reloads: Continuation[] = [];
  let shown = 0;
  const autoRetry = createAutoRetry({
    store,
    timers,
    show() {
      shown += 1;
    },
    reload: reason => reloads.push(reason),
  });
  return { autoRetry, timers, reloads, countShown: () => shown };
}
