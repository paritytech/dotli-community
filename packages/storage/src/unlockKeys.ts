// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The key that opened the encrypted content of each product, kept on the host page since the own origin of a product
// does not keep storage in every browser. The key, never the password.

import { waitForIdbRequest, runIdbTransaction } from '@dotli/shared';
import { createCacheReporter } from './createCacheReporter.js';
import { pageIdb, type DotliIdb } from './db.js';
import { UNLOCK_KEY_STORE as STORE } from './schema.js';
import { unsafe_readStoredRecord } from './unsafe_readStoredRecord.js';

type UnlockKeyRecord = {
  label: string;
  /** The content the key opens. */
  cid: string;
  key: Uint8Array;
};

type Params = {
  /** The database the keys live in. */
  idb?: DotliIdb;
};

// Module scope is the page, so the fault of each action is captured once per page.
const reportFailure: (action: 'read' | 'write' | 'delete', error: unknown) => void = createCacheReporter({
  cache: 'unlock_key',
  tag: '[dot.li unlock-key]',
});

/** The unlock keys of the products over `idb`, the own database of the page by default. */
export function createUnlockKeyStore({ idb = pageIdb }: Params = {}) {
  async function get(label: string, cid: string): Promise<Uint8Array | null> {
    try {
      const db = await idb.connect();
      const record = unsafe_readStoredRecord<UnlockKeyRecord | undefined>(
        await waitForIdbRequest(db.transaction(STORE, 'readonly').objectStore(STORE).get(label)),
      );
      return record?.cid === cid ? record.key : null;
    } catch (error) {
      reportFailure('read', error);
      return null;
    }
  }

  async function write(action: 'write' | 'delete', change: (store: IDBObjectStore) => void): Promise<void> {
    try {
      const db = await idb.connect();
      await runIdbTransaction({
        db,
        stores: STORE,
        mode: 'readwrite',
        body: transaction => {
          change(transaction.objectStore(STORE));
        },
      });
    } catch (error) {
      reportFailure(action, error);
    }
  }

  function set(record: UnlockKeyRecord): Promise<void> {
    return write('write', store => {
      store.put(record);
    });
  }

  function remove(label: string): Promise<void> {
    return write('delete', store => {
      store.delete(label);
    });
  }

  return {
    /** The key kept for the product `label` when it opens `cid`, else `null`. A storage error reads as `null`. */
    get,
    /** Keeps the key of the content of one product in place of the one kept before, resolving once it commits. */
    set,
    /** Forgets the key of the product, resolving once the delete commits. */
    remove,
  };
}

export type UnlockKeyStore = ReturnType<typeof createUnlockKeyStore>;

/** The unlock keys of the products, in the database of the page. */
export const unlockKeys = createUnlockKeyStore();
