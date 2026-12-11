// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { createManualTimers, createMemoryStorage } from '@dotli/shared/testing';
import { createAutoRetry } from './createAutoRetry.js';
import type { Continuation } from './createContinuation.js';

describe('createAutoRetry', () => {
  it('As a user whose app fails twice to load, I start a retry each time and only the first reloads the page, as an automatic retry', async () => {
    // Given
    const { autoRetry, timers, reloads } = setupAutoRetry({ store: createMemoryStorage() });

    // When
    const claims = [autoRetry.start('app.dot'), autoRetry.start('app.dot')];
    await timers.advance(1_000);

    // Then
    expect({ claims, reloads }).toEqual({ claims: [true, false], reloads: ['auto_retry'] });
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
});

/** Builds the automatic retry over `store`, with the reloads it asks for recorded. */
function setupAutoRetry({ store }: { store: Parameters<typeof createAutoRetry>[0]['store'] }) {
  const timers = createManualTimers();
  const reloads: Continuation[] = [];
  const autoRetry = createAutoRetry({
    store,
    timers,
    show: () => undefined,
    reload: reason => reloads.push(reason),
  });
  return { autoRetry, timers, reloads };
}
