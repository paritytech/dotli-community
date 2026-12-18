// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { createManualTimers, createMemoryStorage } from '@dotli/shared/testing';
import type { Continuation } from './createContinuation.js';
import { createUpdateReload } from './createUpdateReload.js';

describe('createUpdateReload', () => {
  it('As a user whose tab meets an update twice on one build, I start a reload each time and only the first reloads the page, as an update', async () => {
    // Given
    const { updateReload, timers, reloads } = setupUpdateReload({ store: createMemoryStorage() });

    // When
    const claims = [updateReload.start(), updateReload.start()];
    await timers.advance(1_000);

    // Then
    expect({ claims, reloads }).toEqual({ claims: [true, false], reloads: ['app_update'] });
  });

  it('As a user whose tab reloaded for an update on an older build, I meet an update on a newer build and my claim holds', () => {
    // Given
    const store = createMemoryStorage({ entries: { 'dotli:update-reload': 'build-a' } });
    const { updateReload } = setupUpdateReload({ store });

    // When
    const claimed = updateReload.start();

    // Then
    expect(claimed).toBe(true);
  });
});

/** Builds the update reload of build `build-b` over `store`, with the reloads it asks for recorded. */
function setupUpdateReload({ store }: { store: Parameters<typeof createUpdateReload>[0]['store'] }) {
  const timers = createManualTimers();
  const reloads: Continuation[] = [];
  const updateReload = createUpdateReload({
    store,
    build: 'build-b',
    timers,
    show: () => undefined,
    reload: reason => reloads.push(reason),
  });
  return { updateReload, timers, reloads };
}
