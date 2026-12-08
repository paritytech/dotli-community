// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The core's slots in this origin's localStorage, every slot but its session. Secret slots are encrypted at rest under a
// random key kept in IndexedDB.

import { encodeCoreStorageKey } from '@parity/truapi-host';
import type { CoreStorageKey } from '@parity/truapi-host';
import { createReporter, defineCount } from '@dotli/metrics';
import { createAsyncTaskPool, fromHex, waitForIdbRequest, runIdbTransaction, openIdb, toHex } from '@dotli/shared';
import { deployedCustodyKey } from './custodyStorageKey.js';

const storageReport = createReporter({ flow: 'storage' });

/**
 * The at-rest key of the core's secret slots. Tagged `outcome` (error) and `reason`: `ephemeral_key` when IndexedDB
 * cannot keep it, so this session's secrets will not decrypt after a reload, or `undecryptable` for a slot dropped
 * because it does not decrypt.
 */
const coreStorageSecretMetric = defineCount<'error'>('core_storage.secret');

/**
 * A stored core value that could not be decoded, which then reads as absent. Tagged `outcome` (error) and `reason`
 * (`corrupt`).
 */
const coreStorageReadMetric = defineCount<'error'>('core_storage.read');

/** A core slot of this origin's localStorage: every slot but the session, which lives in the shared store. */
export type LocalCoreKey = Exclude<CoreStorageKey, { tag: 'AuthSession' }>;

type LocalCoreSlotsParams = {
  /** This origin's slots. Reached on every call, as the page's localStorage throws where the browser blocks it. */
  local?: () => Storage;
  /** Runs a permission operation under the origin's exclusive permission lock. */
  lockPermissions?: <T>(operation: () => T | Promise<T>) => Promise<T>;
  /** Where the at-rest key is kept. */
  keyDb?: () => IDBFactory;
};

const CORE_LOCAL_STORAGE_PREFIX = 'dotli:core:';
const PERMISSION_SLOT_PREFIX = `${CORE_LOCAL_STORAGE_PREFIX}permission:`;
export const PERMISSION_STORAGE_LOCK = `${CORE_LOCAL_STORAGE_PREFIX}permissions`;
const PERMISSION_TAG_MIGRATIONS = [
  { marker: 'dotli:core:chat-authority-permission-tags/v033', migrate: migrateChatAuthority },
  { marker: 'dotli:core:jam-peers-permission-tags/v033', migrate: purgeLegacyRemotePermission(0x05) },
  { marker: 'dotli:core:media-calling-permission-tags/v033', migrate: purgeLegacyRemotePermission(0x06) },
];

// Marks a secret slot's value as ciphertext. A value without it does not decrypt and is dropped.
const ENCRYPTED_VALUE_PREFIX = 'enc1:';

// A fresh nonce per write, since GCM security collapses if a key and nonce pair is ever reused.
const CORE_SECRET_NONCE_LENGTH = 12;

const KEY_DB_NAME = 'dotli-core';
const KEY_DB_STORE = 'keys';
const CORE_SECRET_KEY_ID = 'allowance-keys';

/** The core's local slots. Operations reject where the browser refuses their storage or permission lock. */
export function createLocalCoreSlots({
  local = () => localStorage,
  lockPermissions = operation => withSlotLock(PERMISSION_STORAGE_LOCK, operation, true),
  keyDb = () => indexedDB,
}: LocalCoreSlotsParams = {}) {
  // One load at a time, and every later call finds the key already loaded.
  const secretKeyLoads = createAsyncTaskPool({ poolSize: 1 });
  let secretKey: CryptoKey | null = null;

  /**
   * A random non-extractable key in IndexedDB, since one derived from bundle data would be computable by anyone.
   * Without IndexedDB it is session-ephemeral, and its values are dropped after a reload.
   */
  function getSecretKey(): Promise<CryptoKey> {
    return secretKeyLoads.call(async () => {
      secretKey ??= await loadOrCreateSecretKey(keyDb).catch((error: unknown) => {
        // A browser that refuses IndexedDB, as a private window may, cannot keep the key. Secrets written now will
        // not decrypt after a reload, which is the environment's limit, not a fault.
        storageReport.expected(error, {
          step: 'core_secret_key',
          metric: coreStorageSecretMetric,
          reason: 'ephemeral_key',
          message: '[dot.li] falling back to a session-ephemeral core-secret storage key:',
        });
        return generateSecretKey();
      });
      return secretKey;
    });
  }

  async function encode(key: LocalCoreKey, value: Uint8Array): Promise<string> {
    if (!isSecretMaterialSlot(key)) {
      return toHex(value);
    }
    const nonce = crypto.getRandomValues(new Uint8Array(CORE_SECRET_NONCE_LENGTH));
    const ciphertext = new Uint8Array(
      await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, await getSecretKey(), new Uint8Array(value)),
    );
    const stored = new Uint8Array(nonce.length + ciphertext.length);
    stored.set(nonce);
    stored.set(ciphertext, nonce.length);
    return ENCRYPTED_VALUE_PREFIX + toHex(stored);
  }

  async function decode(key: LocalCoreKey, raw: string, preserve = false): Promise<Uint8Array | undefined> {
    if (!isSecretMaterialSlot(key)) {
      return preserve ? fromHex(raw) : decodeStoredBytes(raw, `core storage ${key.tag}`);
    }
    if (!raw.startsWith(ENCRYPTED_VALUE_PREFIX)) {
      const error = new Error(`core storage ${key.tag} is not encrypted`);
      if (preserve) {
        throw error;
      }
      return dropUndecryptable(key, error);
    }
    const encoded = raw.slice(ENCRYPTED_VALUE_PREFIX.length);
    const bytes = preserve ? fromHex(encoded) : decodeStoredBytes(encoded, `core storage ${key.tag}`);
    if (bytes === undefined) {
      return undefined;
    }
    try {
      return new Uint8Array(
        await crypto.subtle.decrypt(
          { name: 'AES-GCM', iv: bytes.slice(0, CORE_SECRET_NONCE_LENGTH) },
          await getSecretKey(),
          bytes.slice(CORE_SECRET_NONCE_LENGTH),
        ),
      );
    } catch (error) {
      // Written under a key we no longer hold, or corrupt. Returning the raw bytes would hand
      // ciphertext to the core as key material.
      if (preserve) {
        throw error;
      }
      return dropUndecryptable(key, error);
    }
  }

  function dropUndecryptable(key: LocalCoreKey, error: unknown): undefined {
    storageReport.expected(error, {
      step: 'core_secret_decrypt',
      metric: coreStorageSecretMetric,
      reason: 'undecryptable',
      message: `[dot.li] dropping undecryptable core storage ${key.tag}:`,
    });
    local().removeItem(getSlotName(key));
    return undefined;
  }

  async function withPermissionStorage<T>(operate: (storage: Storage) => T | Promise<T>): Promise<T> {
    return lockPermissions(() => {
      const storage = local();
      for (const migration of PERMISSION_TAG_MIGRATIONS) {
        migratePermissionTag(storage, migration);
      }
      return operate(storage);
    });
  }

  function withStorage<T>(
    key: LocalCoreKey,
    operate: (storage: Storage, slot: string) => T | Promise<T>,
    required = false,
  ): Promise<T> {
    const slot = getSlotName(key);
    return key.tag === 'PermissionAuthorization'
      ? withPermissionStorage<T>(storage => operate(storage, slot))
      : withSlotLock(`dotli:core-slot:${slot}`, () => operate(local(), slot), required);
  }

  return {
    preparePermissions: (): Promise<void> => withPermissionStorage(() => undefined),
    /** The slot's value, or undefined for none and for one that does not decode or decrypt, which is dropped. */
    read(key: LocalCoreKey): Promise<Uint8Array | undefined> {
      return withStorage(key, async (storage, slot) => {
        const raw = storage.getItem(slot);
        return raw === null ? undefined : await decode(key, raw);
      });
    },
    /** Stores `value` in the slot, encrypted when the slot holds secret material. */
    write(key: LocalCoreKey, value: Uint8Array): Promise<void> {
      return withStorage(key, async (storage, slot) => {
        storage.setItem(slot, await encode(key, value));
      });
    },
    clear(key: LocalCoreKey): Promise<void> {
      return withStorage(key, (storage, slot) => {
        storage.removeItem(slot);
      });
    },
    compareExchange(key: LocalCoreKey, expected: Uint8Array | undefined, replacement: Uint8Array): Promise<boolean> {
      return withStorage(
        key,
        async (storage, slot) => {
          const raw = storage.getItem(slot);
          const current = raw === null ? undefined : await decode(key, raw, true);
          if (
            current === undefined || expected === undefined
              ? current !== expected
              : current.length !== expected.length || current.some((byte, index) => byte !== expected[index])
          ) {
            return false;
          }
          storage.setItem(slot, await encode(key, replacement));
          return true;
        },
        true,
      );
    },
  };
}

async function withSlotLock<T>(name: string, operate: () => T | Promise<T>, required = false): Promise<T> {
  const locks = navigator.locks as LockManager | undefined;
  if (locks !== undefined) {
    return locks.request(name, operate);
  }
  return required ? Promise.reject(new Error('Atomic core storage needs Web Locks')) : Promise.resolve().then(operate);
}

function migratePermissionTag(
  storage: Storage,
  { marker, migrate }: { marker: string; migrate: (storage: Storage, key: string) => void },
): void {
  if (storage.getItem(marker) !== null) {
    return;
  }
  // Editing storage changes its key indices; take the snapshot first.
  const keys: string[] = [];
  for (let index = 0, count = storage.length; index < count; index++) {
    const key = storage.key(index);
    if (key?.startsWith(PERMISSION_SLOT_PREFIX) === true) {
      keys.push(key);
    }
  }
  for (const key of keys) {
    migrate(storage, key);
  }
  // A partial failure prevents permission access and leaves the migration retryable.
  storage.setItem(marker, '1');
}

function migrateChatAuthority(storage: Storage, key: string): void {
  if (!isLegacyChatAuthority(key.slice(PERMISSION_SLOT_PREFIX.length))) {
    return;
  }
  const raw = storage.getItem(key);
  if (raw === null) {
    return;
  }
  if (raw !== '0x00' && raw !== '0x01' && raw !== '0x02') {
    throw new Error('Invalid deployed ChatAuthority decision');
  }
  const destination = `${key.slice(0, -2)}09`;
  // Keep any newer decision. If removal fails after the copy, a retry also leaves the copy intact.
  if (storage.getItem(destination) === null) {
    storage.setItem(destination, raw);
  }
  storage.removeItem(key);
}

const fatalUtf8 = new TextDecoder('utf-8', { fatal: true });

function isLegacyChatAuthority(encodedKey: string): boolean {
  if (!encodedKey.endsWith('04')) {
    return false;
  }
  const slot = readPermissionRequest(encodedKey);
  return slot?.bytes[slot.request] === 0x04 && slot.request === slot.bytes.length - 1;
}

function purgeLegacyRemotePermission(tag: number): (storage: Storage, key: string) => void {
  return (storage, key) => {
    const slot = readPermissionRequest(key.slice(PERMISSION_SLOT_PREFIX.length));
    // Do not decode the current enum or require the legacy tail. A bare tag 5 is ambiguous too.
    if (slot?.bytes[slot.request] === 0x01 && slot.bytes[slot.request + 1] === tag) {
      storage.removeItem(key);
    }
  };
}

/** Read the request offset from the raw SCALE authorization key without interpreting request discriminants. */
function readPermissionRequest(encodedKey: string): { bytes: Uint8Array; request: number } | undefined {
  if (!encodedKey.startsWith('02')) {
    return undefined;
  }
  try {
    const bytes = fromHex(encodedKey);
    const first = bytes[1];
    if (first === undefined) {
      return undefined;
    }
    const mode = first & 3;
    const width = mode === 3 ? 5 : 1 << mode;
    const scopeStart = 1 + width;
    if ((mode === 3 && first !== 3) || bytes.length <= scopeStart) {
      return undefined;
    }
    const length = decodeScopeLength(bytes, first, width);
    if (length === undefined || scopeStart + length >= bytes.length) {
      return undefined;
    }
    const request = scopeStart + length;
    fatalUtf8.decode(bytes.subarray(scopeStart, request));
    return { bytes, request };
  } catch {
    return undefined; // Invalid hex or UTF-8 cannot encode a deployed permission key.
  }
}

function decodeScopeLength(bytes: Uint8Array, first: number, width: number): number | undefined {
  let length = first >>> 2;
  for (let index = 1; index < width; index++) {
    length += (bytes[index + 1] ?? 0) * 2 ** (width === 5 ? 8 * (index - 1) : 8 * index - 2);
  }
  const minimum = width === 1 ? 0 : width === 2 ? 1 << 6 : width === 4 ? 1 << 14 : 1 << 30;
  return length < minimum ? undefined : length;
}

/** The bytes of `raw` hex, or undefined for a value that is not hex, which is reported as corrupt `description`. */
export function decodeStoredBytes(raw: string, description: string): Uint8Array | undefined {
  try {
    return fromHex(raw);
  } catch (error) {
    storageReport.expected(error, {
      step: 'core_decode',
      metric: coreStorageReadMetric,
      reason: 'corrupt',
      message: `[dot.li] ignoring corrupt ${description}:`,
    });
    return undefined;
  }
}

export function getSlotName(key: LocalCoreKey): string {
  switch (key.tag) {
    case 'PairingDeviceIdentity':
      return `${CORE_LOCAL_STORAGE_PREFIX}pairing-device-identity`;
    case 'PermissionAuthorization':
      return `${PERMISSION_SLOT_PREFIX}${formatHexNoPrefix(encodeCoreStorageKey(key))}`;
    case 'AllowanceKeys':
      return `${CORE_LOCAL_STORAGE_PREFIX}allowance-keys:${key.value.sessionId}`;
    case 'AutoSigningKey':
      return `${CORE_LOCAL_STORAGE_PREFIX}auto-signing:${formatHexNoPrefix(encodeCoreStorageKey(key))}`;
    // One slot for the active pairing, unlike the per-product `AutoSigningKey`.
    case 'AutoSigningKeys':
      return `${CORE_LOCAL_STORAGE_PREFIX}auto-signing-keys`;
    // Keyed by root public key so several rings coexist. The snapshot is public, so not secret material.
    case 'RingVrfRegistry':
      return `${CORE_LOCAL_STORAGE_PREFIX}ring-vrf-registry:${formatHexNoPrefix(encodeCoreStorageKey(key))}`;
    case 'StatementRenewalTargets':
      return `${CORE_LOCAL_STORAGE_PREFIX}statement-renewal-targets`;
    case 'NotificationReceiving':
      return `${CORE_LOCAL_STORAGE_PREFIX}notification-receiving`;
    case 'AutomaticPreimageUploads':
      return `${CORE_LOCAL_STORAGE_PREFIX}automatic-preimage-uploads:${formatHexNoPrefix(encodeCoreStorageKey(key))}`;
    case 'LastProcessedPairingStatement':
      return `${CORE_LOCAL_STORAGE_PREFIX}last-processed-pairing-statement`;
    // Peers address this device by the public counterpart, so the slot must not move with the session.
    case 'DeviceEncryptionKey':
      return `${CORE_LOCAL_STORAGE_PREFIX}device-encryption-key`;
    // Keyed by session too, since pairing again re-asks the Account Holder.
    case 'ProductSubtree':
      return `${CORE_LOCAL_STORAGE_PREFIX}product-subtree:${formatHexNoPrefix(encodeCoreStorageKey(key))}`;
    // The ledger bounds replays for one wallet and peer pair, so the whole triple keys the slot.
    case 'SsoResponderRequestLedger':
      return `${CORE_LOCAL_STORAGE_PREFIX}sso-responder-ledger:${formatHexNoPrefix(encodeCoreStorageKey(key))}`;
    // Per product, so one product's revoked grant expires without touching the others.
    case 'ProductManifest':
      return `${CORE_LOCAL_STORAGE_PREFIX}product-manifest:${key.value.productLabel}`;
    // Per product, so each product's manifest expires on its own.
    case 'WorkerManifest':
      return `${CORE_LOCAL_STORAGE_PREFIX}worker-manifest:${key.value.productLabel}`;
    case 'AppManifest':
      return `${CORE_LOCAL_STORAGE_PREFIX}app-manifest:${key.value.productLabel}`;
    case 'FundingSupport':
      return `${CORE_LOCAL_STORAGE_PREFIX}funding-support`;
    // Per stack, so each network keeps the descriptor it last verified.
    case 'StackRecord':
      return `${CORE_LOCAL_STORAGE_PREFIX}stack-record:${key.value.stackId}`;
    case 'ProfileDisclosure':
      return `${CORE_LOCAL_STORAGE_PREFIX}profile-disclosure:${deployedCustodyKey(key)}`;
    case 'ProfileReferencesReceived':
      return `${CORE_LOCAL_STORAGE_PREFIX}profile-references-received:${deployedCustodyKey(key)}`;
    case 'ProfilePersonalReferencesReceived':
      return `${CORE_LOCAL_STORAGE_PREFIX}profile-personal-references-received:${deployedCustodyKey(key)}`;
    case 'HostChannelPeers':
    case 'MainPurseCoinage':
    case 'NativeChatDevice':
    case 'NativeChatFileChunk':
    case 'NativeChatProducts':
      throw new Error('Private Chat storage requires the local signing runtime');
  }
}

function isSecretMaterialSlot(key: LocalCoreKey): boolean {
  switch (key.tag) {
    case 'AllowanceKeys':
    case 'AutoSigningKey':
    case 'AutoSigningKeys':
    case 'DeviceEncryptionKey':
    case 'NotificationReceiving':
    case 'MainPurseCoinage':
    case 'NativeChatDevice':
    case 'NativeChatFileChunk':
    case 'NativeChatProducts':
    case 'ProfileDisclosure':
    case 'ProfileReferencesReceived':
    case 'ProfilePersonalReferencesReceived':
    case 'HostChannelPeers':
      return true;
    case 'PairingDeviceIdentity':
    case 'PermissionAuthorization':
    case 'AutomaticPreimageUploads':
    case 'RingVrfRegistry':
    case 'StatementRenewalTargets':
    case 'LastProcessedPairingStatement':
    case 'ProductSubtree':
    case 'SsoResponderRequestLedger':
    case 'ProductManifest':
    case 'WorkerManifest':
    case 'AppManifest':
    case 'FundingSupport':
    case 'StackRecord':
      return false;
  }
}

function generateSecretKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

async function loadOrCreateSecretKey(keyDb: () => IDBFactory): Promise<CryptoKey> {
  const database = await openKeyDatabase(keyDb());
  try {
    const existing = await readStoredSecretKey(database);
    if (existing !== undefined) {
      return existing;
    }
    const key = await generateSecretKey();
    try {
      await addStoredSecretKey(database, key);
      return key;
    } catch (error) {
      // add() rejects when another tab won the race, so adopt its key rather than split the install.
      const winner = await readStoredSecretKey(database);
      if (winner !== undefined) {
        return winner;
      }
      throw error;
    }
  } finally {
    database.close();
  }
}

function openKeyDatabase(factory: IDBFactory): Promise<IDBDatabase> {
  return openIdb({
    factory,
    name: KEY_DB_NAME,
    version: 1,
    upgrade: database => {
      database.createObjectStore(KEY_DB_STORE);
    },
  });
}

async function readStoredSecretKey(database: IDBDatabase): Promise<CryptoKey | undefined> {
  const value: unknown = await waitForIdbRequest(
    database.transaction(KEY_DB_STORE).objectStore(KEY_DB_STORE).get(CORE_SECRET_KEY_ID),
  );
  return isCryptoKey(value) ? value : undefined;
}

/** Rejects when another tab added the key first, and on a commit-time abort such as a full quota. */
function addStoredSecretKey(database: IDBDatabase, key: CryptoKey): Promise<void> {
  return runIdbTransaction({
    db: database,
    stores: KEY_DB_STORE,
    mode: 'readwrite',
    body: transaction => {
      transaction.objectStore(KEY_DB_STORE).add(key, CORE_SECRET_KEY_ID);
    },
  });
}

/** `instanceof CryptoKey` is unreliable across realms and the global is missing under happy-dom. */
function isCryptoKey(value: unknown): value is CryptoKey {
  return typeof value === 'object' && value !== null && (value as CryptoKey).type === 'secret';
}

function formatHexNoPrefix(bytes: Uint8Array): string {
  return toHex(bytes).slice(2);
}
