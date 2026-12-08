// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { asProductId } from '@parity/truapi';
import { encodeCoreStorageKey, type CoreStorageKey } from '@parity/truapi-host';
import { bytesToHex } from '@parity/truapi/scale';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { bindRecordingSentry, recordReports } from '@dotli/metrics/testing';
import { noop, openIdb, waitForIdbRequest } from '@dotli/shared';
import { createMemoryStorage, must } from '@dotli/shared/testing';
import { createLocalCoreSlots, getSlotName, type LocalCoreKey } from './createLocalCoreSlots.js';
import { profileStorageAddresses, stackRecordKey } from './profileStorageAddresses.fake.js';

const CALLING_MARKER = 'dotli:core:media-calling-permission-tags/v033';
const NFT_GRANT = {
  tag: 'PermissionAuthorization',
  value: {
    scope: 'vox.paseo',
    request: { tag: 'Remote', value: { permission: { tag: 'NftPurseRead', value: { owner: { tag: 'Root' } } } } },
  },
} satisfies LocalCoreKey;

let local: Storage;
let keyDb: IDBFactory;
let slots: ReturnType<typeof createLocalCoreSlots>;

const CHAT_MARKER = 'dotli:core:chat-authority-permission-tags/v033';
const PERMISSION_PREFIX = 'dotli:core:permission:';
const SETTINGS_SLOT = `${PERMISSION_PREFIX}023073657474696e67732e646f74`;
const LEGACY_CHAT_SLOT = `${SETTINGS_SLOT}04`;
const CHAT_SLOT = `${SETTINGS_SLOT}09`;
const CHAT_PERMISSION = {
  tag: 'PermissionAuthorization',
  value: { scope: 'settings.dot', request: { tag: 'ChatAuthority' } },
} satisfies LocalCoreKey;

const JAM_MARKER = 'dotli:core:jam-peers-permission-tags/v033';
const JAM_GENESIS = `0x${'a5'.repeat(32)}` as const;
const JAM_PERMISSION = {
  tag: 'PermissionAuthorization',
  value: {
    scope: 'settings.dot',
    request: { tag: 'Remote', value: { permission: { tag: 'JamPeers', value: { genesis: JAM_GENESIS } } } },
  },
} satisfies LocalCoreKey;
const BALANCE_PERMISSION = {
  tag: 'PermissionAuthorization',
  value: { scope: 'settings.dot', request: { tag: 'Remote', value: { permission: { tag: 'BalanceAccess' } } } },
} satisfies LocalCoreKey;
const BALANCE_SLOT = `${SETTINGS_SLOT}0105`;
const OLD_JAM_SLOT = `${BALANCE_SLOT}${'a5'.repeat(32)}`;
const STORED_GRANT = '0x00';
const GRANTED = Uint8Array.of(0);

function lockPermissions<T>(operation: () => T | Promise<T>): Promise<T> {
  return Promise.resolve().then<T>(operation);
}

/** Records this test's counts and reports, for the tests that read what the slots report. */
function bindReports() {
  const metrics = bindRecordingSentry({ onFinished: onTestFinished });
  return { counted: metrics.counted, reports: recordReports({ onFinished: onTestFinished }) };
}

describe('local core slots', () => {
  beforeEach(() => {
    vi.stubGlobal('navigator', {
      locks: { request: async <T>(_name: string, operation: () => T | Promise<T>): Promise<T> => operation() },
    });
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });
    local = createMemoryStorage();
    keyDb = new IDBFactory();
    slots = createLocalCoreSlots({ local: () => local, keyDb: () => keyDb, lockPermissions });
  });

  it.each<{
    label: string;
    key: LocalCoreKey;
    bytes: number[];
    slot: RegExp;
    hidden: string[];
    stored: unknown;
  }>([
    {
      label: 'a permission authorization from a typed core key, and it round-trips through an opaque slot',
      key: {
        tag: 'PermissionAuthorization',
        value: {
          scope: 'My App',
          request: { tag: 'Device', value: 'OpenUrl' },
        },
      },
      bytes: [4],
      slot: /^dotli:core:permission:[0-9a-f]+$/,
      hidden: ['open-url'],
      stored: '0x04',
    },
    {
      label: 'allowance keys, and they are stored encrypted and read back',
      key: { tag: 'AllowanceKeys', value: { sessionId: 'session-1' } },
      bytes: [1, 2, 3, 4],
      slot: /^dotli:core:allowance-keys:session-1$/,
      hidden: [],
      stored: expect.not.stringMatching(/^0x01020304$/),
    },
    {
      label: 'a product auto-signing key, and it is stored encrypted in an opaque slot',
      key: { tag: 'AutoSigningKey', value: { productId: asProductId('truapi-playground.dot') } },
      bytes: [5, 6, 7, 8],
      slot: /^dotli:core:auto-signing:[0-9a-f]+$/,
      hidden: ['truapi-playground.dot'],
      stored: expect.stringMatching(/^enc1:0x/),
    },
    {
      label: 'the device encryption secret, and it is stored encrypted in a stable install-wide slot',
      key: { tag: 'DeviceEncryptionKey' },
      bytes: [9, 10, 11, 12],
      // Peers address this device by the public counterpart, so the slot name
      // must not move with the session: a fresh name would orphan them.
      slot: /^dotli:core:device-encryption-key$/,
      hidden: [],
      stored: expect.stringMatching(/^enc1:0x/),
    },
  ])('As a dotli integrator, I write $label', async ({ key, bytes, slot, hidden, stored }) => {
    // When
    await slots.write(key, new Uint8Array(bytes));
    const readBack = await slots.read(key);

    // Then
    const storageKey = local.key(local.length - 1);
    expect(storageKey).toMatch(slot);
    expect(hidden.filter(label => storageKey?.includes(label) === true)).toEqual([]);
    expect(local.getItem(storageKey ?? '')).toEqual(stored);
    expect(Array.from(readBack ?? [])).toEqual(bytes);

    // When
    await slots.clear(key);
    const afterClear = await slots.read(key);

    // Then
    expect(afterClear).toBeUndefined();
  });

  it.each([
    ['00', 'authorized'],
    ['01', 'denied'],
    ['02', 'reset'],
  ])('migrates a deployed ChatAuthority %s (%s) decision from tag 4 to tag 9', async decision => {
    local.setItem(LEGACY_CHAT_SLOT, `0x${decision}`);

    await expect(slots.read(CHAT_PERMISSION)).resolves.toEqual(Uint8Array.of(Number(decision)));

    expect(local.getItem(LEGACY_CHAT_SLOT)).toBeNull();
    expect(local.getItem(CHAT_SLOT)).toBe(`0x${decision}`);
    expect(local.getItem(CHAT_MARKER)).toBe('1');
  });

  it('leaves genuine CrossProductSignature grants and malformed legacy keys untouched', async () => {
    const signatureTail = '04146f7468657200'; // CrossProductSignature, SCALE "other", Payload.
    const untouched = [
      `${SETTINGS_SLOT}${signatureTail}`,
      `${PERMISSION_PREFIX}0218666f6f626172${signatureTail}`,
      `${LEGACY_CHAT_SLOT}ff04`, // Even a malformed signature tail ending in 4 must not move.
      `${PERMISSION_PREFIX}0201`, // Truncated mode 1.
      `${PERMISSION_PREFIX}020504`, // Missing scope and terminal tag after the compact length.
      `${PERMISSION_PREFIX}0205006104`, // Noncanonical mode 1 for length 1.
      `${PERMISSION_PREFIX}02060000006104`, // Noncanonical mode 2 for length 1.
      `${PERMISSION_PREFIX}0203010000006104`, // Noncanonical mode 3 for length 1.
      `${PERMISSION_PREFIX}020701000000006104`, // Mode 3 with an out-of-range payload width.
      `${PERMISSION_PREFIX}0204ff04`, // Invalid UTF-8.
    ];
    for (const key of untouched) {
      local.setItem(key, '0x00');
    }

    await slots.preparePermissions();

    for (const scope of ['settings.dot', 'foobar']) {
      await expect(
        slots.read({
          tag: 'PermissionAuthorization',
          value: { scope, request: { tag: 'CrossProductSignature', value: { target: 'other', kind: 'Payload' } } },
        }),
      ).resolves.toEqual(Uint8Array.of(0));
    }
    expect(untouched.map(key => local.getItem(key))).toEqual(untouched.map(() => '0x00'));
    expect(local.getItem(CHAT_MARKER)).toBe('1');
  });

  it.each([
    ['0101', 'c3a9'.repeat(32)], // Mode 1: 64 UTF-8 bytes, not 32 characters.
    ['02000100', '61'.repeat(16_384)], // Mode 2: 16,384 UTF-8 bytes.
  ])(
    'migrates a scoped ChatAuthority grant using compact length %s without changing the scope',
    async (length, scope) => {
      const prefix = `${PERMISSION_PREFIX}02${length}${scope}`;
      local.setItem(`${prefix}04`, '0x00');

      await slots.preparePermissions();

      expect(local.getItem(`${prefix}04`)).toBeNull();
      expect(local.getItem(`${prefix}09`)).toBe('0x00');
    },
  );

  it.each(['0x01', '0x02'])(
    'keeps the newer ChatAuthority decision %s and skips migration after the marker',
    async raw => {
      local.setItem(CHAT_SLOT, raw);
      local.setItem(LEGACY_CHAT_SLOT, '0x00');
      await slots.preparePermissions();
      expect(local.getItem(CHAT_SLOT)).toBe(raw);
      expect(local.getItem(LEGACY_CHAT_SLOT)).toBeNull();

      // Another page must not move a legacy row again, even if an older build restores it.
      local.removeItem(CHAT_SLOT);
      local.setItem(LEGACY_CHAT_SLOT, '0x00');
      const reloaded = createLocalCoreSlots({ local: () => local, lockPermissions });
      await expect(reloaded.read(CHAT_PERMISSION)).resolves.toBeUndefined();
      expect(local.getItem(LEGACY_CHAT_SLOT)).toBe('0x00');
    },
  );

  it('fails closed on an invalid deployed ChatAuthority decision', async () => {
    local.setItem(LEGACY_CHAT_SLOT, '0x0001');

    await expect(slots.preparePermissions()).rejects.toThrow('Invalid deployed ChatAuthority decision');

    expect(local.getItem(LEGACY_CHAT_SLOT)).toBe('0x0001');
    expect(local.getItem(CHAT_SLOT)).toBeNull();
    expect(local.getItem(CHAT_MARKER)).toBeNull();
  });

  it('fails closed while removal is blocked and retries without overwriting the copied decision', async () => {
    const failure = new DOMException('Storage access blocked.', 'SecurityError');
    local.setItem(LEGACY_CHAT_SLOT, '0x00');
    const removal = vi.spyOn(local, 'removeItem').mockImplementation(() => {
      throw failure;
    });
    onTestFinished(() => removal.mockRestore());

    await expect(slots.preparePermissions()).rejects.toBe(failure);
    await expect(slots.read(CHAT_PERMISSION)).rejects.toBe(failure);
    await expect(slots.write(CHAT_PERMISSION, Uint8Array.of(1))).rejects.toBe(failure);
    await expect(slots.clear(CHAT_PERMISSION)).rejects.toBe(failure);
    expect(local.getItem(CHAT_MARKER)).toBeNull();
    expect(local.getItem(LEGACY_CHAT_SLOT)).toBe('0x00');
    expect(local.getItem(CHAT_SLOT)).toBe('0x00');

    removal.mockRestore();
    await expect(slots.read(CHAT_PERMISSION)).resolves.toEqual(Uint8Array.of(0));
    expect(local.getItem(LEGACY_CHAT_SLOT)).toBeNull();
    expect(local.getItem(CHAT_MARKER)).toBe('1');
  });

  it('leaves a legacy ChatAuthority grant untouched when the permission lock is denied', async () => {
    local.setItem(LEGACY_CHAT_SLOT, '0x00');
    const failure = new DOMException('Permission lock denied.', 'SecurityError');
    const blocked = createLocalCoreSlots({ local: () => local, lockPermissions: () => Promise.reject(failure) });

    await expect(blocked.preparePermissions()).rejects.toBe(failure);

    expect(local.getItem(LEGACY_CHAT_SLOT)).toBe('0x00');
    expect(local.getItem(CHAT_SLOT)).toBeNull();
    expect(local.getItem(CHAT_MARKER)).toBeNull();
  });

  it('As a user, I upgrade with all three legacy grants under one guard and keep Profile disclosure', async () => {
    const wideScopeSlot = `${PERMISSION_PREFIX}020101${'c3a9'.repeat(32)}0105ff`;
    const oldCallingSlot = `${PERMISSION_PREFIX}020c6a616d0106`;
    const outerProfileSlot = `${SETTINGS_SLOT}06`;
    for (const key of [LEGACY_CHAT_SLOT, OLD_JAM_SLOT, BALANCE_SLOT, wideScopeSlot, oldCallingSlot, outerProfileSlot]) {
      local.setItem(key, STORED_GRANT);
    }

    await expect(slots.read(CHAT_PERMISSION)).resolves.toEqual(GRANTED);
    await expect(slots.read(JAM_PERMISSION)).resolves.toBeUndefined();
    await expect(slots.read(BALANCE_PERMISSION)).resolves.toBeUndefined();
    expect(local.getItem(OLD_JAM_SLOT)).toBeNull();
    expect(local.getItem(wideScopeSlot)).toBeNull();
    expect(local.getItem(oldCallingSlot)).toBeNull();
    expect(local.getItem(outerProfileSlot)).toBe(STORED_GRANT);
  });

  it('As a user, I keep grants written after migration when I reload the app', async () => {
    local.setItem(OLD_JAM_SLOT, STORED_GRANT);

    await slots.write(BALANCE_PERMISSION, GRANTED);
    await slots.write(JAM_PERMISSION, GRANTED);
    const reloaded = createLocalCoreSlots({ local: () => local, keyDb: () => keyDb, lockPermissions });
    await reloaded.preparePermissions();

    await expect(reloaded.read(BALANCE_PERMISSION)).resolves.toEqual(GRANTED);
    await expect(reloaded.read(JAM_PERMISSION)).resolves.toEqual(GRANTED);
    expect(local.getItem(OLD_JAM_SLOT)).toBeNull();
  });

  it('fails closed across the tag migrations if deleting a legacy JAM grant fails', async () => {
    const failure = new DOMException('Storage access blocked.', 'SecurityError');
    for (const key of [LEGACY_CHAT_SLOT, OLD_JAM_SLOT, BALANCE_SLOT]) {
      local.setItem(key, STORED_GRANT);
    }
    const remove = local.removeItem.bind(local);
    const removal = vi.spyOn(local, 'removeItem').mockImplementation(key => {
      if (key === OLD_JAM_SLOT) {
        throw failure;
      }
      remove(key);
    });
    onTestFinished(() => removal.mockRestore());

    await expect(slots.preparePermissions()).rejects.toBe(failure);
    await expect(slots.read(CHAT_PERMISSION)).rejects.toBe(failure);
    await expect(slots.read(BALANCE_PERMISSION)).rejects.toBe(failure);
    await expect(slots.write(JAM_PERMISSION, GRANTED)).rejects.toBe(failure);
    expect(local.getItem(JAM_MARKER)).toBeNull();
    expect(local.getItem(BALANCE_SLOT)).toBe(STORED_GRANT);

    removal.mockRestore();
    await expect(slots.read(CHAT_PERMISSION)).resolves.toEqual(GRANTED);
    await expect(slots.read(BALANCE_PERMISSION)).resolves.toBeUndefined();
    expect(local.getItem(JAM_MARKER)).toBe('1');
  });

  it('As a dotli integrator, I write product subtree keys for two sessions and each is stored per session in an opaque plaintext slot', async () => {
    // Given
    const key = {
      tag: 'ProductSubtree',
      value: {
        sessionId: 'session-1',
        productId: asProductId('truapi-playground.dot'),
      },
    } satisfies CoreStorageKey;
    const otherSession = {
      tag: 'ProductSubtree',
      value: {
        sessionId: 'session-2',
        productId: asProductId('truapi-playground.dot'),
      },
    } satisfies CoreStorageKey;

    // When
    await slots.write(key, new Uint8Array([13]));
    await slots.write(otherSession, new Uint8Array([14]));
    const readBack = await slots.read(key);
    const otherReadBack = await slots.read(otherSession);

    // Then
    // The slot holds a public key, so it is stored in the clear, but the
    // product it belongs to stays out of the visible storage key.
    expect(local.length).toBe(2);
    for (const index of [0, 1]) {
      const storageKey = local.key(index);
      expect(storageKey).toMatch(/^dotli:core:product-subtree:[0-9a-f]+$/);
      expect(storageKey).not.toContain('truapi-playground.dot');
      expect(local.getItem(storageKey ?? '')).toMatch(/^0x/);
    }
    // Pairing again answers afresh, so one session's answer must not be read
    // back for another.
    expect(Array.from(readBack ?? [])).toEqual([13]);
    expect(Array.from(otherReadBack ?? [])).toEqual([14]);

    // When
    await slots.clear(key);
    const afterClear = await slots.read(key);
    const otherAfterClear = await slots.read(otherSession);

    // Then
    expect(afterClear).toBeUndefined();
    expect(Array.from(otherAfterClear ?? [])).toEqual([14]);
  });

  it('As a dotli integrator, I write the SSO responder replay ledger for two peers and each peer gets its own slot', async () => {
    // Given
    const key = {
      tag: 'SsoResponderRequestLedger',
      value: {
        rootPublicKey: new Uint8Array(32).fill(1),
        peerStatementAccountId: new Uint8Array(32).fill(2),
        peerEncryptionPublicKey: new Uint8Array(32).fill(3),
      },
    } satisfies CoreStorageKey;
    const otherPeer = {
      tag: 'SsoResponderRequestLedger',
      value: {
        rootPublicKey: new Uint8Array(32).fill(1),
        peerStatementAccountId: new Uint8Array(32).fill(2),
        peerEncryptionPublicKey: new Uint8Array(32).fill(4),
      },
    } satisfies CoreStorageKey;

    // When
    await slots.write(key, new Uint8Array([21]));
    await slots.write(otherPeer, new Uint8Array([22]));
    const readBack = await slots.read(key);
    const otherReadBack = await slots.read(otherPeer);

    // Then
    // Core-owned replay state, not key material, so it is stored like the
    // ring registry snapshot rather than under at-rest encryption.
    expect(local.length).toBe(2);
    for (const index of [0, 1]) {
      const storageKey = local.key(index);
      expect(storageKey).toMatch(/^dotli:core:sso-responder-ledger:[0-9a-f]+$/);
      expect(local.getItem(storageKey ?? '')).toMatch(/^0x/);
    }
    // The ledger bounds replays for one peer, so two peers of the same wallet
    // must never share a slot.
    expect(Array.from(readBack ?? [])).toEqual([21]);
    expect(Array.from(otherReadBack ?? [])).toEqual([22]);

    // When
    await slots.clear(key);
    const afterClear = await slots.read(key);
    const otherAfterClear = await slots.read(otherPeer);

    // Then
    expect(afterClear).toBeUndefined();
    expect(Array.from(otherAfterClear ?? [])).toEqual([22]);
  });

  it('As an app user, the old Calling bytes cannot stand in for an NFT permission', async () => {
    const prefix = `${PERMISSION_PREFIX}0224766f782e706173656f`;
    const oldCalling = `${prefix}0106`;
    const collidingNftKey = getSlotName(NFT_GRANT);
    const extraTail = `${oldCalling}${'c3'.repeat(64)}`;
    // A 64-byte scope uses the two-byte compact length form, 0x0101.
    const longOldCalling = `dotli:core:permission:020101${'61'.repeat(64)}010600`;
    const newRemoteCalling = getSlotName({
      tag: 'PermissionAuthorization',
      value: { scope: 'vox.paseo', request: { tag: 'Remote', value: { permission: { tag: 'Calling' } } } },
    });
    const scopedCalling = getSlotName({
      tag: 'PermissionAuthorization',
      value: {
        scope: 'vox.paseo',
        request: {
          tag: 'Calling',
          value: { network: new Uint8Array(32).fill(1), account: new Uint8Array(32).fill(2) },
        },
      },
    });
    expect(newRemoteCalling).toBe(`${prefix}0108`);
    expect(scopedCalling).toBe(`${prefix}07${'01'.repeat(32)}${'02'.repeat(32)}`);
    const profileDisclosure = `${prefix}06`;
    for (const key of [
      oldCalling,
      collidingNftKey,
      extraTail,
      longOldCalling,
      newRemoteCalling,
      scopedCalling,
      profileDisclosure,
      LEGACY_CHAT_SLOT,
    ]) {
      local.setItem(key, '0x01');
    }
    await expect(slots.read(NFT_GRANT)).resolves.toBeUndefined();
    expect(local.getItem(oldCalling)).toBeNull();
    expect(local.getItem(collidingNftKey)).toBeNull();
    expect(local.getItem(extraTail)).toBeNull();
    expect(local.getItem(longOldCalling)).toBeNull();
    expect(local.getItem(newRemoteCalling)).toBe('0x01');
    expect(local.getItem(scopedCalling)).toBe('0x01');
    expect(local.getItem(profileDisclosure)).toBe('0x01');
    expect(local.getItem(LEGACY_CHAT_SLOT)).toBeNull();
    expect(local.getItem(CHAT_SLOT)).toBe('0x01');
  });

  it('As an app user, a permission granted after the migration survives a reload', async () => {
    await slots.write(NFT_GRANT, Uint8Array.of(1));
    const reopened = createLocalCoreSlots({ local: () => local, keyDb: () => keyDb });
    await reopened.preparePermissions();
    await expect(reopened.read(NFT_GRANT)).resolves.toEqual(Uint8Array.of(1));
  });

  it('As an app user, a failed migration leaves permission reads and writes closed', async () => {
    const raw = getSlotName(NFT_GRANT);
    local.setItem(raw, '0x01');
    const remove = vi.spyOn(local, 'removeItem').mockImplementation(() => {
      throw new Error('Storage denied');
    });
    await expect(slots.preparePermissions()).rejects.toThrow('Storage denied');
    await expect(slots.read(NFT_GRANT)).rejects.toThrow('Storage denied');
    await expect(slots.write(NFT_GRANT, Uint8Array.of(9))).rejects.toThrow('Storage denied');
    await expect(slots.compareExchange(NFT_GRANT, undefined, Uint8Array.of(9))).rejects.toThrow('Storage denied');
    expect(local.getItem(raw)).toBe('0x01');
    expect(local.getItem(CALLING_MARKER)).toBeNull();
    remove.mockRestore();
    await expect(slots.read(NFT_GRANT)).resolves.toBeUndefined();
  });

  it('As a dotli integrator, I write the same allowance keys twice and no nonce is reused', async () => {
    // Given
    const key = {
      tag: 'AllowanceKeys',
      value: { sessionId: 'session-1' },
    } satisfies CoreStorageKey;
    const storageKey = 'dotli:core:allowance-keys:session-1';

    // When: the same plaintext is written twice
    await slots.write(key, new Uint8Array([1, 2, 3, 4]));
    const first = local.getItem(storageKey);
    await slots.write(key, new Uint8Array([1, 2, 3, 4]));
    const second = local.getItem(storageKey);
    const readBack = await slots.read(key);

    // Then: the ciphertexts differ (fresh nonce per write) and still decrypt
    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    expect(second).not.toBe(first);
    expect(Array.from(readBack ?? [])).toEqual([1, 2, 3, 4]);
  });

  it('As a dotli integrator, I write allowance keys and they are encrypted under a non-extractable per-install key', async () => {
    // Given
    const key = {
      tag: 'AllowanceKeys',
      value: { sessionId: 'session-1' },
    } satisfies CoreStorageKey;

    // When
    await slots.write(key, new Uint8Array([1, 2, 3, 4]));
    const stored = await readStoredAllowanceKey(keyDb);
    const exported = crypto.subtle.exportKey('raw', must(stored, 'the stored key'));

    // Then: the encryption key is a random per-install CryptoKey persisted in IndexedDB whose material can never be
    // exported, not something derivable from public bundle data.
    expect(stored?.type).toBe('secret');
    expect(stored?.extractable).toBe(false);
    await expect(exported).rejects.toThrow();
  });

  it('As a dotli integrator, I read an allowance slot that holds plain bytes and it is dropped as undecryptable', async () => {
    // Given a secret slot whose value is not encrypted
    const { counted } = bindReports();
    const key = { tag: 'AllowanceKeys', value: { sessionId: 'plain' } } satisfies CoreStorageKey;
    const storageKey = 'dotli:core:allowance-keys:plain';
    local.setItem(storageKey, '0x01020304');

    // When
    const bytes = await slots.read(key);

    // Then: the plain bytes are never handed to the core as key material
    expect(bytes).toBeUndefined();
    expect(local.getItem(storageKey)).toBeNull();
    expect(counted('core_storage.secret')).toEqual([{ outcome: 'error', reason: 'undecryptable' }]);
  });

  it('As a dotli integrator, I read corrupt persisted core bytes and get a cache miss', async () => {
    // Given
    const { counted, reports } = bindReports();
    const key = {
      tag: 'AllowanceKeys',
      value: { sessionId: 'corrupt' },
    } satisfies CoreStorageKey;
    local.setItem('dotli:core:allowance-keys:corrupt', 'enc1:not-hex');

    // When
    const stored = slots.read(key);

    // Then
    await expect(stored).resolves.toBeUndefined();
    expect(counted('core_storage.read')).toEqual([{ outcome: 'error', reason: 'corrupt' }]);
    expect(reports.expected).toMatchObject([{ step: 'core_decode' }]);
  });

  it('As an operator, I see a browser that cannot keep the at-rest key recorded once and the session still round-trips its secrets', async () => {
    // Given a key store the browser refuses
    const { counted, reports } = bindReports();
    const refusing = createLocalCoreSlots({
      local: () => local,
      keyDb() {
        throw new DOMException('The operation is insecure.', 'SecurityError');
      },
    });
    const key = { tag: 'AllowanceKeys', value: { sessionId: 'session-1' } } satisfies CoreStorageKey;

    // When
    await refusing.write(key, new Uint8Array([1, 2, 3, 4]));
    const readBack = await refusing.read(key);

    // Then
    expect(Array.from(readBack ?? [])).toEqual([1, 2, 3, 4]);
    expect(reports.expected).toMatchObject([{ step: 'core_secret_key' }]);
    expect(reports.expected[0]?.error).toBeInstanceOf(DOMException);
    expect(counted('core_storage.secret')).toEqual([{ outcome: 'error', reason: 'ephemeral_key' }]);
  });

  it('As a dotli user, my profile references stay with the wallet and chain they were disclosed on', async () => {
    // Given
    const scope = {
      rootPublicKey: new Uint8Array(32).fill(1),
      genesisHash: new Uint8Array(32).fill(2),
    };
    const productId = asProductId('egui-chat.dot');
    const disclosure = {
      tag: 'ProfileDisclosure',
      value: scope,
    } satisfies CoreStorageKey;
    const otherWallet = {
      tag: 'ProfileDisclosure',
      value: { ...scope, rootPublicKey: new Uint8Array(32).fill(3) },
    } satisfies CoreStorageKey;
    const received = {
      tag: 'ProfileReferencesReceived',
      value: { ...scope, productId },
    } satisfies CoreStorageKey;
    const otherChain = {
      tag: 'ProfileReferencesReceived',
      value: {
        ...scope,
        genesisHash: new Uint8Array(32).fill(4),
        productId,
      },
    } satisfies CoreStorageKey;
    // Same scope as the disclosure: the two must not share a slot.
    const personal = {
      tag: 'ProfilePersonalReferencesReceived',
      value: scope,
    } satisfies CoreStorageKey;

    // When
    await slots.write(disclosure, new Uint8Array([21]));
    await slots.write(otherWallet, new Uint8Array([22]));
    await slots.write(received, new Uint8Array([23]));
    await slots.write(otherChain, new Uint8Array([24]));
    await slots.write(personal, new Uint8Array([25]));

    // Then
    // The references are bearer capabilities, so every slot is encrypted.
    expect(local.length).toBe(5);
    for (let index = 0; index < local.length; index += 1) {
      expect(local.getItem(local.key(index) ?? '')).toMatch(/^enc1:0x/);
    }
    expect(Array.from((await slots.read(disclosure)) ?? [])).toEqual([21]);
    expect(Array.from((await slots.read(otherWallet)) ?? [])).toEqual([22]);
    expect(Array.from((await slots.read(received)) ?? [])).toEqual([23]);
    expect(Array.from((await slots.read(otherChain)) ?? [])).toEqual([24]);
    expect(Array.from((await slots.read(personal)) ?? [])).toEqual([25]);

    // When
    await slots.clear(disclosure);
    await slots.clear(received);

    // Then
    expect(await slots.read(disclosure)).toBeUndefined();
    expect(await slots.read(received)).toBeUndefined();
    expect(Array.from((await slots.read(otherWallet)) ?? [])).toEqual([22]);
    expect(Array.from((await slots.read(otherChain)) ?? [])).toEqual([24]);
    expect(Array.from((await slots.read(personal)) ?? [])).toEqual([25]);
  });

  it('As a returning visitor, I keep the deployed Profile slots and the stack record after upgrading', async () => {
    // Given independently addressed records encrypted with the existing origin key
    const deviceKey = { tag: 'DeviceEncryptionKey' } as const;
    await slots.write(deviceKey, Uint8Array.of(1));
    await slots.clear(deviceKey);
    const secret = must(await readStoredAllowanceKey(keyDb), 'origin encryption key');
    const stackSlot = `dotli:core:stack-record:${stackRecordKey.value.stackId}`;
    local.setItem(stackSlot, '0xa1');
    const seeded = await Promise.all(
      profileStorageAddresses.map(async ({ key, wireTag, localPrefix, custodySlot }, index) => {
        const address = localPrefix + custodySlot;
        const original = Uint8Array.of(index + 1);
        const nonce = new Uint8Array(12).fill(index + 1);
        const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, secret, original));
        const raw = `enc1:${bytesToHex(nonce)}${bytesToHex(sealed).slice(2)}`;
        local.setItem(address, raw);
        return { key, wireTag, address, custodySlot, original, raw };
      }),
    );

    // When the 0.33 host prepares storage and its callbacks update the deployed records
    await slots.preparePermissions();
    const updated = Uint8Array.of(0xc1);
    for (const { key, wireTag, address, custodySlot, original, raw } of seeded) {
      expect(bytesToHex(encodeCoreStorageKey(key))).toBe(`0x${wireTag}${custodySlot.slice(2)}`);
      expect(await slots.read(key)).toEqual(original);
      await slots.write(key, updated);
      expect(local.getItem(address)).toMatch(/^enc1:0x/);
      expect(local.getItem(address)).not.toBe(raw);
    }

    // Then a reload finds the updates at the same addresses without touching the stack record or migrating Profile.
    const reloaded = createLocalCoreSlots({ local: () => local, keyDb: () => keyDb, lockPermissions });
    await reloaded.preparePermissions();
    for (const { key } of seeded) {
      expect(await reloaded.read(key)).toEqual(updated);
    }
    expect(encodeCoreStorageKey(stackRecordKey)[0]).toBe(0x11);
    expect(await reloaded.read(stackRecordKey)).toEqual(Uint8Array.of(0xa1));
    expect(local.getItem(stackSlot)).toBe('0xa1');
    expect(local.getItem('dotli:core:seity-profile-storage-keys/v033')).toBeNull();
  });

  it('As an operator, I read a secret slot that no longer decrypts and it is dropped instead of returning ciphertext, recorded and counted', async () => {
    // Given an encrypted slot whose ciphertext no longer authenticates, the same shape as a key lost to an IndexedDB wipe
    // or tampered bytes
    const { counted, reports } = bindReports();
    const key = { tag: 'AllowanceKeys', value: { sessionId: 'session-1' } } satisfies CoreStorageKey;
    const storageKey = 'dotli:core:allowance-keys:session-1';
    await slots.write(key, new Uint8Array([1, 2, 3, 4]));
    const stored = local.getItem(storageKey) ?? '';
    local.setItem(storageKey, stored.slice(0, -2) + (stored.endsWith('00') ? 'ff' : '00'));

    // When
    const bytes = await slots.read(key);

    // Then ciphertext is never handed back as key material, and the dead slot is removed
    expect(bytes).toBeUndefined();
    expect(local.getItem(storageKey)).toBeNull();
    expect(reports.expected).toMatchObject([{ step: 'core_secret_decrypt' }]);
    expect(counted('core_storage.secret')).toEqual([{ outcome: 'error', reason: 'undecryptable' }]);
  });
});

/** The slots' at-rest key in their IndexedDB key store. */
async function readStoredAllowanceKey(factory: IDBFactory): Promise<CryptoKey | undefined> {
  const database = await openIdb({ factory, name: 'dotli-core', version: 1, upgrade: noop });
  try {
    // IndexedDB types a stored value as any, and this store holds only CryptoKey values.
    return (await waitForIdbRequest(database.transaction('keys').objectStore('keys').get('allowance-keys'))) as
      CryptoKey | undefined;
  } finally {
    database.close();
  }
}
