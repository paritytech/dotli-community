// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { areBytesEqual, createDeferred, runIdbTransaction, waitForIdbRequest } from '@dotli/shared';
import { DB_NAME, WALLET_RECORD_ID, WALLET_STORE } from './schema.js';
import type { LocalWalletRecord } from './localWallet.js';
import { unsafe_readStoredRecord } from './unsafe_readStoredRecord.js';

const MIGRATION_ID = 'wallet-layout-v033';

/** Opens the old cache database without upgrading or creating one on a fresh install. */
export function openLegacyWalletDb(factory: IDBFactory): Promise<IDBDatabase | undefined> {
  const { promise, resolve, reject } = createDeferred<IDBDatabase | undefined>();
  const request = factory.open(DB_NAME);
  let missing = false;
  request.onupgradeneeded = () => {
    missing = true;
    request.transaction?.abort();
  };
  request.onsuccess = () => {
    resolve(request.result);
  };
  request.onerror = () => {
    if (missing) {
      resolve(undefined);
    } else {
      reject(request.error ?? new Error('Could not open the previous account store'));
    }
  };
  return promise;
}

/** Runs under the wallet migration lock before any of the modern store's operations can start. */
export async function migrateLegacyWallet(
  db: IDBDatabase,
  openLegacy: () => Promise<IDBDatabase | undefined>,
): Promise<void> {
  const target = db.transaction(WALLET_STORE, 'readonly').objectStore(WALLET_STORE);
  if ((await waitForIdbRequest(target.getKey(MIGRATION_ID))) !== undefined) {
    return;
  }

  const legacy = await openLegacy();
  if (legacy !== undefined) {
    try {
      if (legacy.objectStoreNames.contains(WALLET_STORE)) {
        await copyAccount(db, legacy);
      }
    } finally {
      legacy.close();
    }
  }
  await editRecords(db, store => store.put({ id: MIGRATION_ID }));
}

async function copyAccount(db: IDBDatabase, legacy: IDBDatabase): Promise<void> {
  const source = await readAccount(legacy);
  if (source === undefined) {
    return;
  }
  let existing: LocalWalletRecord | undefined;
  await editRecords(db, store => {
    const request = store.get(WALLET_RECORD_ID);
    request.onsuccess = () => {
      existing = unsafe_readStoredRecord<LocalWalletRecord | undefined>(request.result);
      if (existing === undefined) {
        store.put(source);
      }
    };
  });
  if (existing !== undefined && !matchesCopy(existing, source)) {
    // An independently saved account is newer. Never overwrite it or delete the other account.
    return;
  }
  const copied = await readAccount(db);
  if (!matchesCopy(copied, source)) {
    throw new Error('The saved account copy could not be verified');
  }
  // Verify that IndexedDB persisted the non-extractable key as well as the encrypted record.
  const entropy = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: copied.iv }, copied.key, copied.ciphertext);
  new Uint8Array(entropy).fill(0);

  // Do not remove a record an older tab has since replaced. Read and delete in one transaction.
  await editRecords(legacy, store => {
    const request = store.get(WALLET_RECORD_ID);
    request.onsuccess = () => {
      if (matchesCopy(unsafe_readStoredRecord<LocalWalletRecord | undefined>(request.result), source)) {
        store.delete(WALLET_RECORD_ID);
      }
    };
  });
}

function matchesCopy(record: LocalWalletRecord | undefined, source: LocalWalletRecord): record is LocalWalletRecord {
  return (
    record !== undefined &&
    areBytesEqual(record.iv, source.iv) &&
    areBytesEqual(new Uint8Array(record.ciphertext), new Uint8Array(source.ciphertext)) &&
    record.identity?.identityAccountId === source.identity?.identityAccountId &&
    record.identity?.liteUsername === source.identity?.liteUsername
  );
}

async function readAccount(db: IDBDatabase): Promise<LocalWalletRecord | undefined> {
  const request = db.transaction(WALLET_STORE, 'readonly').objectStore(WALLET_STORE).get(WALLET_RECORD_ID);
  return unsafe_readStoredRecord<LocalWalletRecord | undefined>(await waitForIdbRequest(request));
}

function editRecords(db: IDBDatabase, change: (store: IDBObjectStore) => void): Promise<void> {
  return runIdbTransaction({
    db,
    stores: WALLET_STORE,
    mode: 'readwrite',
    durability: 'strict',
    body: transaction => {
      change(transaction.objectStore(WALLET_STORE));
    },
  });
}
