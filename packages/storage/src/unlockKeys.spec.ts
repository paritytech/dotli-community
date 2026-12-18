// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it, onTestFinished } from 'vitest';
import { bindRecordingSentry } from '@dotli/metrics/testing';
import { createUnlockKeyStore } from './unlockKeys.js';
import { abortAtCommit } from './testing/abortAtCommit.js';
import { createMemoryIdb } from './testing/index.js';

const LABEL = 'secret-app';
const CID = 'bafyOpened';
const KEY = new Uint8Array(32).fill(7);

describe('Unlock keys works', () => {
  it('As a visitor who opened a password protected app, I come back and its key is still kept', async () => {
    // Given
    const keys = createUnlockKeyStore({ idb: createMemoryIdb() });
    await keys.set({ label: LABEL, cid: CID, key: KEY });

    // When
    const key = await keys.get(LABEL, CID);

    // Then
    expect(key).toEqual(KEY);
  });

  it('As a visitor whose app was published again, I come back and the key of the old content is not handed out', async () => {
    // Given
    const keys = createUnlockKeyStore({ idb: createMemoryIdb() });
    await keys.set({ label: LABEL, cid: CID, key: KEY });

    // When
    const key = await keys.get(LABEL, 'bafyNewer');

    // Then
    expect(key).toBeNull();
  });

  it('As a visitor who opened the new content of an app, I come back and only its new key is kept', async () => {
    // Given
    const keys = createUnlockKeyStore({ idb: createMemoryIdb() });
    const newer = new Uint8Array(32).fill(9);
    await keys.set({ label: LABEL, cid: CID, key: KEY });

    // When
    await keys.set({ label: LABEL, cid: 'bafyNewer', key: newer });

    // Then
    expect(await keys.get(LABEL, 'bafyNewer')).toEqual(newer);
    expect(await keys.get(LABEL, CID)).toBeNull();
  });

  it('As a visitor whose kept key stopped opening an app, I come back and no key is kept for it', async () => {
    // Given
    const keys = createUnlockKeyStore({ idb: createMemoryIdb() });
    await keys.set({ label: LABEL, cid: CID, key: KEY });

    // When
    await keys.remove(LABEL);

    // Then
    expect(await keys.get(LABEL, CID)).toBeNull();
  });
});

describe('Unlock keys fails', () => {
  it('As a visitor whose browser storage fails, I come back to an app and no key is found, and the failure is counted', async () => {
    // Given
    const sentry = bindRecordingSentry({ onFinished: onTestFinished });
    const idb = createMemoryIdb();
    const keys = createUnlockKeyStore({ idb });
    // An unloading page closes the connection.
    (await idb.connect()).close();

    // When
    const key = await keys.get(LABEL, CID);

    // Then
    expect(key).toBeNull();
    expect(sentry.counted('cache.storage')).toEqual([
      { outcome: 'error', reason: 'InvalidStateError', surface: 'unlock_key', step: 'read' },
    ]);
  });

  it('As a visitor whose browser refuses to store, I open an app and the refused keep and forget are counted', async () => {
    // Given
    const sentry = bindRecordingSentry({ onFinished: onTestFinished });
    // A full quota refuses every commit.
    const keys = createUnlockKeyStore({ idb: createMemoryIdb({ onTransaction: abortAtCommit }) });

    // When
    await keys.set({ label: LABEL, cid: CID, key: KEY });
    await keys.remove(LABEL);

    // Then
    expect(sentry.counted('cache.storage').map(count => count?.['step'])).toEqual(['write', 'delete']);
  });
});
