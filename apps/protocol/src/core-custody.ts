// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// Native Chat's private records for the local wallet: the main purse, device records, attachment chunks and the
// product index. One tab of the browser profile holds them at a time, through this frame's Web Lock.

import { CORE_CUSTODY_BUSY_ERROR, localWalletCustodyId, type CoreCustodyOperation } from '@dotli/protocol';
import { createDeferred } from '@dotli/shared';
import { localWallet } from '@dotli/storage';

export const CORE_CUSTODY_DB_NAME = 'dotli-native-core-custody';
const STORE = 'records';
const KEY = 'encryption-key';
const CUSTODY_LOCK = 'dotli:native-core-custody';
/**
 * Long enough for a reloaded or replaced page core to stop and release. A core of another live tab keeps the lock, so
 * this one is refused once the wait runs out.
 */
const CUSTODY_WAIT_MS = 10_000;
type Lease = {
  wallet: string;
  released: Promise<void>;
  release(): void;
};
// The Web Lock admits one at a time; a replacement core of this page queues on it like another tab would.
const leases = new Map<string, Lease>();
let pageActive = true;
let pageLifetime = 0;

export function bindCoreCustodyLifecycle(page: Pick<Window, 'addEventListener'>): void {
  // Destroying this frame releases its Web Lock even if cleanup cannot run.
  page.addEventListener('pagehide', () => {
    pageActive = false;
    pageLifetime++;
    for (const lease of leases.values()) {
      lease.release();
    }
    leases.clear();
  });
  page.addEventListener('pageshow', () => {
    pageActive = true;
  });
}

/** A forgotten or replaced local wallet ends the lease's authority, so every operation checks the stored record. */
async function assertLocalWallet(wallet: string): Promise<void> {
  const stored = await localWallet.load();
  if (stored === null) {
    throw new Error('Private custody requires the local wallet');
  }
  try {
    if ((await localWalletCustodyId(stored.entropy)) !== wallet) {
      throw new Error('The local wallet changed');
    }
  } finally {
    stored.entropy.fill(0);
  }
}

async function openDatabase(): Promise<IDBDatabase> {
  const { promise, resolve, reject } = createDeferred<IDBDatabase>();
  const request = indexedDB.open(CORE_CUSTODY_DB_NAME, 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE);
  let blocked = false;
  request.onblocked = () => {
    blocked = true;
    reject(new Error('Private custody storage is blocked'));
  };
  request.onerror = () => {
    reject(new Error('Private custody storage is unavailable'));
  };
  request.onsuccess = () => {
    if (blocked) {
      request.result.close();
      return;
    }
    resolve(request.result);
  };
  return promise;
}

function transaction<T>(
  db: IDBDatabase,
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const { promise, resolve, reject } = createDeferred<T>();
  const tx = db.transaction(STORE, mode, { durability: 'strict' });
  let request: IDBRequest<T>;
  tx.oncomplete = () => {
    resolve(request.result);
  };
  tx.onerror = tx.onabort = () => {
    reject(new Error('Private custody transaction failed'));
  };
  try {
    request = action(tx.objectStore(STORE));
  } catch (error) {
    tx.abort();
    reject(error);
  }
  return promise;
}

export async function handleCoreCustody(
  operation: CoreCustodyOperation,
  deadlineMs?: number,
): Promise<string | Uint8Array | Blob | boolean | undefined> {
  if (operation.action === 'acquire') {
    return acquireCustody(operation.wallet, deadlineMs);
  }
  const owner = leases.get(operation.lease);
  if (owner === undefined) {
    throw new Error('Private custody lease is unavailable');
  }
  if (operation.action === 'release') {
    leases.delete(operation.lease);
    owner.release();
    await owner.released;
    return;
  }
  // Serialize writes through encryption and commit, including first use and a lease handover.
  return navigator.locks.request(`${CUSTODY_LOCK}:operation`, { mode: 'exclusive' }, async () => {
    await assertLocalWallet(owner.wallet);
    assertLease(operation.lease, owner);
    assertBeforeDeadline(deadlineMs);
    const db = await openDatabase();
    try {
      if ('key' in operation) {
        return await handleRecord(db, operation, owner);
      }
      return await handleSource(db, operation);
    } finally {
      db.close();
    }
  });
}

function acquireCustody(wallet: string, deadlineMs?: number): Promise<string> {
  if (!pageActive) {
    throw new Error('Private custody host is inactive');
  }
  if (
    typeof navigator.locks === 'undefined' ||
    typeof crypto.subtle === 'undefined' ||
    typeof globalThis.indexedDB === 'undefined'
  ) {
    throw new Error('Private custody requires Web Locks, Web Crypto and IndexedDB');
  }
  const lifetime = pageLifetime;
  const ready = createDeferred<string>();
  const released = createDeferred<undefined>();
  const waitMs = Math.max(0, Math.min(CUSTODY_WAIT_MS, (deadlineMs ?? Infinity) - Date.now()));
  void navigator.locks
    .request(CUSTODY_LOCK, { signal: AbortSignal.timeout(waitMs) }, async () => {
      const held = createDeferred<undefined>();
      await assertLocalWallet(wallet);
      const db = await openDatabase();
      db.close();
      if (!pageActive || lifetime !== pageLifetime) {
        throw new Error('Private custody host closed while acquiring custody');
      }
      assertBeforeDeadline(deadlineMs);
      const token = crypto.randomUUID();
      leases.set(token, { wallet, released: released.promise, release: () => held.resolve(undefined) });
      ready.resolve(token);
      await held.promise;
    })
    .catch((error: unknown) => {
      if (error instanceof DOMException && (error.name === 'AbortError' || error.name === 'TimeoutError')) {
        const busy = new Error('Chat is open with this local wallet in another tab. Close it there to use Chat here.');
        busy.name = CORE_CUSTODY_BUSY_ERROR;
        ready.reject(busy);
      } else {
        ready.reject(error);
      }
    })
    .finally(() => {
      released.resolve(undefined);
    });
  return ready.promise;
}

function assertBeforeDeadline(deadlineMs: number | undefined): void {
  if (deadlineMs !== undefined && Date.now() >= deadlineMs) {
    throw new Error('Private custody request expired');
  }
}

function assertLease(token: string, owner: Lease): void {
  if (leases.get(token) !== owner) {
    throw new Error('Private custody lease changed');
  }
}

type SourceOperation = Extract<CoreCustodyOperation, { action: 'putSources' | 'readSource' | 'releaseSource' }>;

async function handleSource(db: IDBDatabase, operation: SourceOperation): Promise<Blob | undefined> {
  switch (operation.action) {
    case 'putSources':
      // Store immutable Blob snapshots without reading their bytes or persisting file names.
      await transaction(db, 'readwrite', store => {
        let last: IDBRequest<IDBValidKey> | undefined;
        for (const { blob, sourceId } of operation.sources) {
          last = store.add(blob.slice(0, blob.size, 'application/octet-stream'), `source:${sourceId}`);
        }
        if (last === undefined) {
          throw new Error('No Chat sources supplied');
        }
        return last;
      });
      return;
    case 'readSource': {
      const blob: unknown = await transaction(db, 'readonly', store => store.get(`source:${operation.sourceId}`));
      if (blob !== undefined && !(blob instanceof Blob)) {
        throw new Error('Private Chat source is corrupt');
      }
      return blob;
    }
    case 'releaseSource':
      await transaction(db, 'readwrite', store => store.delete(`source:${operation.sourceId}`));
      return;
  }
}

type RecordOperation = Extract<CoreCustodyOperation, { key: string }>;

async function handleRecord(
  db: IDBDatabase,
  operation: RecordOperation,
  owner: Lease,
): Promise<Uint8Array | boolean | undefined> {
  const storageKey = `core:${operation.key}`;
  if (operation.action === 'clear') {
    await transaction(db, 'readwrite', store => store.delete(storageKey));
    return;
  }
  const additionalData = new TextEncoder().encode(storageKey);
  async function read(): Promise<Uint8Array | undefined> {
    const record: unknown = await transaction(db, 'readonly', store => store.get(storageKey));
    if (record === undefined) {
      return;
    }
    if (!(record instanceof Uint8Array) || record.length < 28) {
      throw new Error('Private custody record is corrupt');
    }
    const key = await loadEncryptionKey(db, false);
    // A failed decrypt is not an empty slot: never replace an unreadable purse or device.
    return new Uint8Array(
      await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: new Uint8Array(record.subarray(0, 12)), additionalData },
        key,
        new Uint8Array(record.subarray(12)),
      ),
    );
  }
  if (operation.action === 'read') {
    return read();
  }
  if (operation.action === 'compareExchange') {
    const current = await read();
    const { expected } = operation;
    if (
      current === undefined || expected === null
        ? (current === undefined) !== (expected === null)
        : current.length !== expected.length || current.some((byte, index) => byte !== expected[index])
    ) {
      return false;
    }
  }
  const value = operation.action === 'write' ? operation.value : operation.replacement;
  const key = await loadEncryptionKey(db, true);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData }, key, new Uint8Array(value)),
  );
  const record = new Uint8Array(iv.length + ciphertext.length);
  record.set(iv);
  record.set(ciphertext, iv.length);
  assertLease(operation.lease, owner);
  await transaction(db, 'readwrite', store => store.put(record, storageKey));
  return operation.action === 'compareExchange' ? true : undefined;
}

async function loadEncryptionKey(db: IDBDatabase, create: boolean): Promise<CryptoKey> {
  const stored: unknown = await transaction(db, 'readonly', store => store.get(KEY));
  if (stored !== undefined) {
    if (
      !(stored instanceof CryptoKey) ||
      stored.type !== 'secret' ||
      stored.algorithm.name !== 'AES-GCM' ||
      stored.extractable
    ) {
      throw new Error('Private custody encryption key is invalid');
    }
    return stored;
  }
  if (!create || (await transaction(db, 'readonly', store => store.count(IDBKeyRange.bound('core:', 'core;')))) > 0) {
    throw new Error('Private custody encryption key is missing');
  }
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  await transaction(db, 'readwrite', store => store.add(key, KEY));
  return key;
}
