// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The local wallet's root entropy, encrypted at rest under a key this origin can use but never export.

import { walletIdb, type DotliIdb } from './db.js';
import { LocalWalletUnreadableError } from './localWalletUnreadableError.js';
import { WALLET_RECORD_ID as RECORD_ID, WALLET_STORE as STORE } from './schema.js';
import { unsafe_readStoredRecord } from './unsafe_readStoredRecord.js';
import { areBytesEqual, waitForIdbRequest, runIdbTransaction } from '@dotli/shared';

const IV_BYTES = 12;

export type LocalWalletIdentity = {
  identityAccountId: string;
  /** Null when the network holds no lite username for the account. */
  liteUsername: string | null;
};

export type LocalWallet = {
  entropy: Uint8Array;
  /** The identity last read from the network, null until the first read. */
  identity: LocalWalletIdentity | null;
  /** Changes with every save and never with an identity update, so a forget can name the record it read. */
  version: Uint8Array;
};

export type LocalWalletRecord = {
  id: typeof RECORD_ID;
  key: CryptoKey;
  iv: Uint8Array<ArrayBuffer>;
  ciphertext: ArrayBuffer;
  identity: LocalWalletIdentity | null;
};

type Params = {
  /** The database the wallet lives in. */
  idb?: DotliIdb;
};

/**
 * The local wallet over `idb`, the wallet database by default. Every member rejects when the database fails, and `load`
 * also rejects as its own entry says.
 */
export function createLocalWalletStore({ idb = walletIdb }: Params = {}) {
  /** Resolves on commit, so a reload right after never loses the write. */
  async function write(change: (store: IDBObjectStore) => void): Promise<void> {
    const db = await idb.connect();
    await runIdbTransaction({
      db,
      stores: STORE,
      mode: 'readwrite',
      body: transaction => {
        change(transaction.objectStore(STORE));
      },
    });
  }

  async function encrypt(entropy: Uint8Array, identity: LocalWalletIdentity | null): Promise<LocalWalletRecord> {
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, Uint8Array.from(entropy));
    return { id: RECORD_ID, key, iv, ciphertext, identity };
  }

  async function save(entropy: Uint8Array, identity: LocalWalletIdentity | null): Promise<void> {
    const record = await encrypt(entropy, identity);
    await write(store => {
      store.put(record);
    });
  }

  async function saveNew(entropy: Uint8Array, identity: LocalWalletIdentity | null): Promise<boolean> {
    const record = await encrypt(entropy, identity);
    let created = false;
    await write(store => {
      const request = store.get(RECORD_ID);
      request.onsuccess = () => {
        if (request.result === undefined) {
          store.put(record);
          created = true;
        }
      };
    });
    return created;
  }

  async function load(): Promise<LocalWallet | null> {
    const db = await idb.connect();
    const record = unsafe_readStoredRecord<LocalWalletRecord | undefined>(
      await waitForIdbRequest(db.transaction(STORE, 'readonly').objectStore(STORE).get(RECORD_ID)),
    );
    if (record === undefined) {
      return null;
    }
    return { entropy: await decryptRecord(record), identity: record.identity, version: record.iv };
  }

  // Reads and writes in one transaction, so a forget that commits meanwhile cannot be undone by a put.
  async function writeIdentity(identity: LocalWalletIdentity, version?: Uint8Array): Promise<boolean> {
    let updated = false;
    await write(store => {
      const request = store.get(RECORD_ID);
      request.onsuccess = () => {
        const record = unsafe_readStoredRecord<LocalWalletRecord | undefined>(request.result);
        if (record !== undefined && (version === undefined || areBytesEqual(record.iv, version))) {
          store.put({ ...record, identity });
          updated = true;
        }
      };
    });
    return updated;
  }

  async function forget(): Promise<void> {
    await write(store => {
      store.delete(RECORD_ID);
    });
  }

  async function forgetIf(version: Uint8Array): Promise<boolean> {
    let forgot = false;
    await write(store => {
      const request = store.get(RECORD_ID);
      request.onsuccess = () => {
        const current = unsafe_readStoredRecord<LocalWalletRecord | undefined>(request.result);
        // Every save draws a fresh IV, so the IV is the record's version.
        if (current !== undefined && areBytesEqual(current.iv, version)) {
          store.delete(RECORD_ID);
          forgot = true;
        }
      };
    });
    return forgot;
  }

  return {
    /** Encrypts `entropy` under a fresh key and IV and stores it with `identity`. Resolves on commit. */
    save,
    /** Creates an account only if no local record exists. */
    saveNew,
    /**
     * Resolves the wallet, or null when none is stored. Rejects with `LocalWalletUnreadableError`, carrying the record's
     * version, when the record cannot be decrypted.
     */
    load,
    /**
     * Sets the stored identity and keeps the version. Without a record, as after a switch back in another tab, there is
     * nothing to update.
     */
    async updateIdentity(identity: LocalWalletIdentity): Promise<void> {
      await writeIdentity(identity);
    },
    /** Stores an observed name only for the same wallet that was read. */
    updateIdentityIf: (identity: LocalWalletIdentity, version: Uint8Array): Promise<boolean> =>
      writeIdentity(identity, version),
    /** Removes the wallet, and does nothing when none is stored. */
    forget,
    /**
     * Forgets the wallet only while it is still the record of `version`, read and deleted in one transaction, so a wallet
     * saved since by another tab stays. Resolves whether it forgot it.
     */
    forgetIf,
  };
}

export type LocalWalletStore = ReturnType<typeof createLocalWalletStore>;

/** The frame's local wallet, in its own database. */
export const localWallet = createLocalWalletStore();

async function decryptRecord(record: LocalWalletRecord): Promise<Uint8Array> {
  try {
    return new Uint8Array(
      await crypto.subtle.decrypt({ name: 'AES-GCM', iv: record.iv }, record.key, record.ciphertext),
    );
  } catch (error) {
    throw new LocalWalletUnreadableError(error, record.iv);
  }
}
