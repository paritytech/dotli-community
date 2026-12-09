// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import type { CoreCustodyOperation } from '@dotli/protocol';
import type * as Protocol from '@dotli/protocol';
import { encodeCoreStorageKey, type CoreStorage, type CoreStorageKey } from '@parity/truapi-host';
import { bytesToHex } from '@parity/truapi/scale';
import * as config from '@dotli/config';
import { createDeferred } from '@dotli/shared';
import { createLocalWalletChat } from './createLocalWalletChat.js';
import type { LocalWalletBoot } from './createWalletBoot.js';
import {
  profileDisclosureKey as PROFILE_DISCLOSURE,
  profileStorageAddresses,
  stackRecordKey,
} from './profileStorageAddresses.fake.js';

const custody = vi.hoisted(() => ({
  operations: [] as CoreCustodyOperation[],
  acquisition: Promise.resolve<string>('lease-1'),
  records: new Map<string, Uint8Array>(),
  failNextWrite: false,
}));

vi.mock('@dotli/protocol', async importOriginal => ({
  ...(await importOriginal<typeof Protocol>()),
  getProtocolClient: () => ({ sharedWallet: { custody: requestCustody } }),
}));

function requestCustody(operation: CoreCustodyOperation) {
  custody.operations.push(operation);
  switch (operation.action) {
    case 'acquire':
      return custody.acquisition;
    case 'write':
      if (custody.failNextWrite) {
        custody.failNextWrite = false;
        return Promise.reject(new Error('custody unavailable'));
      }
      custody.records.set(operation.key, operation.value);
      return Promise.resolve(undefined);
    case 'read':
      return Promise.resolve(custody.records.get(operation.key));
    case 'compareExchange': {
      const current = custody.records.get(operation.key);
      const expected = operation.expected;
      if (
        current === undefined || expected === null
          ? (current === undefined) !== (expected === null)
          : current.length !== expected.length || current.some((byte, index) => byte !== expected[index])
      ) {
        return Promise.resolve(false);
      }
      custody.records.set(operation.key, operation.replacement);
      return Promise.resolve(true);
    }
    case 'clear':
      custody.records.delete(operation.key);
      return Promise.resolve(undefined);
    case 'release':
    case 'putSources':
    case 'readSource':
    case 'releaseSource':
      return Promise.resolve(undefined);
  }
}

vi.mock('@parity/truapi-host/web', () => ({
  createBrowserNativeChatFilesHost: () => ({ dispose: vi.fn() }),
}));

const WALLET: LocalWalletBoot = {
  status: 'ok',
  entropy: new Uint8Array(16).fill(1),
  identity: null,
  version: new Uint8Array([1]),
};
const PURSE = {
  tag: 'MainPurseCoinage',
  value: { rootPublicKey: new Uint8Array(32).fill(7), genesisHash: new Uint8Array(32).fill(8) },
} satisfies CoreStorageKey;
const GRANT = { tag: 'PairingDeviceIdentity' } satisfies CoreStorageKey;

const CHAT_ACCESS = {
  tag: 'PermissionAuthorization',
  value: { scope: 'echat.paseo', request: { tag: 'ChatAuthority' } },
} satisfies CoreStorageKey;
const PROFILE_KEYS = profileStorageAddresses.map(({ key }) => key);

function memoryKey(key: CoreStorageKey): string {
  return bytesToHex(encodeCoreStorageKey(key));
}

function openChat(wallet = WALLET) {
  const lifetime = new AbortController();
  onTestFinished(() => lifetime.abort());
  return createLocalWalletChat(wallet, lifetime.signal, () => true);
}

function memoryStorage(): CoreStorage & { values: Map<string, Uint8Array> } {
  const values = new Map<string, Uint8Array>();
  return {
    values,
    compareExchangeCoreStorage: () => Promise.reject(new Error('Unexpected local storage compare-exchange')),
    coreStorageChanged: vi.fn(),
    readCoreStorage: key => Promise.resolve(values.get(memoryKey(key))),
    writeCoreStorage: (key, value) => {
      values.set(memoryKey(key), value);
      return Promise.resolve();
    },
    clearCoreStorage: key => {
      values.delete(memoryKey(key));
      return Promise.resolve();
    },
  };
}

beforeEach(() => {
  vi.restoreAllMocks();
  custody.failNextWrite = false;
  custody.operations.length = 0;
  custody.records.clear();
  custody.acquisition = Promise.resolve('lease-1');
});

describe('native Chat beside the local wallet core', () => {
  it('As a local wallet core, Chat records go to custody under my wallet while other slots stay in host storage', async () => {
    // Given
    const lifetime = new AbortController();
    onTestFinished(() => lifetime.abort());
    const chat = createLocalWalletChat(WALLET, lifetime.signal, () => true);
    const base = memoryStorage();
    const storage = chat.coreStorage(base);

    // When
    await storage.writeCoreStorage(PURSE, new Uint8Array([1, 2, 3]));
    await storage.writeCoreStorage(GRANT, new Uint8Array([4]));

    // Then
    expect(await storage.readCoreStorage(PURSE)).toEqual(new Uint8Array([1, 2, 3]));
    expect(base.values.has(memoryKey(PURSE))).toBe(false);
    expect(base.values.get(memoryKey(GRANT))).toEqual(new Uint8Array([4]));
    const acquire = custody.operations.find(operation => operation.action === 'acquire');
    expect(acquire).toMatchObject({ action: 'acquire', wallet: expect.stringMatching(/^[0-9a-f]{64}$/) as string });
    expect(custody.operations.filter(operation => operation.action === 'write')).toEqual([
      expect.objectContaining({ lease: 'lease-1', key: `0d${'07'.repeat(32)}${'08'.repeat(32)}` }),
    ]);
    lifetime.abort();
  });

  it('As a local wallet, Chat access I granted one Chat app is visible to every product page, and only to this wallet', async () => {
    // Given
    const chatAccess = {
      tag: 'PermissionAuthorization',
      value: { scope: 'echat.paseo', request: { tag: 'ChatAuthority' } },
    } satisfies CoreStorageKey;
    const otherGrant = {
      tag: 'PermissionAuthorization',
      value: { scope: 'echat.paseo', request: { tag: 'IdentityDisclosure' } },
    } satisfies CoreStorageKey;
    const chatPage = openChat();
    const chatPageBase = memoryStorage();

    // When
    await chatPage.coreStorage(chatPageBase).writeCoreStorage(chatAccess, new Uint8Array([2]));
    await chatPage.coreStorage(chatPageBase).writeCoreStorage(otherGrant, new Uint8Array([2]));
    const otherPage = openChat();
    const otherWallet = openChat({ ...WALLET, entropy: new Uint8Array(16).fill(2) });

    // Then
    expect(chatPageBase.values.has(memoryKey(otherGrant))).toBe(true);
    expect(custody.records.size).toBe(1);
    expect(await otherPage.coreStorage(memoryStorage()).readCoreStorage(chatAccess)).toEqual(new Uint8Array([2]));
    expect(await otherWallet.coreStorage(memoryStorage()).readCoreStorage(chatAccess)).toBeUndefined();
  });

  it('As a local wallet, the host channel keys my contacts sent on the Chat page are there on every product page', async () => {
    // Given
    const peers = {
      tag: 'HostChannelPeers',
      value: { rootPublicKey: new Uint8Array(32).fill(3), genesisHash: new Uint8Array(32).fill(4) },
    } satisfies CoreStorageKey;
    const chatPage = openChat();
    const chatPageBase = memoryStorage();

    // When
    await chatPage.coreStorage(chatPageBase).writeCoreStorage(peers, new Uint8Array([5]));
    const seityPage = openChat();

    // Then
    expect(chatPageBase.values.has(memoryKey(peers))).toBe(false);
    expect(await seityPage.coreStorage(memoryStorage()).readCoreStorage(peers)).toEqual(new Uint8Array([5]));
  });

  it('As a local wallet, the profile I share on one product page is what my Chat app page relays', async () => {
    // Given
    const disclosure = {
      tag: 'ProfileDisclosure',
      value: { rootPublicKey: new Uint8Array(32).fill(3), genesisHash: new Uint8Array(32).fill(4) },
    } satisfies CoreStorageKey;
    const seityPage = openChat();
    const seityPageBase = memoryStorage();

    // When
    await seityPage.coreStorage(seityPageBase).writeCoreStorage(disclosure, new Uint8Array([6]));
    const chatPage = openChat();

    // Then
    expect(seityPageBase.values.has(memoryKey(disclosure))).toBe(false);
    expect(await chatPage.coreStorage(memoryStorage()).readCoreStorage(disclosure)).toEqual(new Uint8Array([6]));
  });

  it.each(profileStorageAddresses)(
    'As a returning person, I keep my $key.tag across product pages after upgrading',
    async ({ key, custodySlot, wireTag }) => {
      // Given a legacy origin-local value and an earlier page that has no copy
      const legacy = memoryStorage();
      const bytes = new Uint8Array([7, 8, 9]);
      await legacy.writeCoreStorage(key, bytes);
      const earlierPage = openChat();
      expect(await earlierPage.coreStorage(memoryStorage()).readCoreStorage(key)).toBeUndefined();

      // When the owner page reads with the new typed key
      const firstPage = openChat();
      expect(bytesToHex(encodeCoreStorageKey(key))).toBe(`0x${wireTag}${custodySlot.slice(2)}`);
      expect(await firstPage.coreStorage(legacy).readCoreStorage(key)).toEqual(bytes);

      // Then the deployed keys that bind the custody ciphertext and its retirement marker are unchanged
      expect(custody.records.get(custodySlot)).toEqual(bytes);
      expect(custody.records.get(`ff${custodySlot}`)).toEqual(Uint8Array.of(1));
      expect(custody.records.size).toBe(2);
      expect(await legacy.readCoreStorage(key)).toBeUndefined();
      const otherPage = openChat();
      expect(await otherPage.coreStorage(memoryStorage()).readCoreStorage(key)).toEqual(bytes);
    },
  );

  it.each(profileStorageAddresses)(
    'As a person, I keep newer $key.tag state and stale copies cannot undo a withdrawal',
    async ({ key, custodySlot }) => {
      // Given the deployed custody address and an old copy in another origin
      const chat = openChat();
      const base = memoryStorage();
      await base.writeCoreStorage(stackRecordKey, Uint8Array.of(0xa1));
      const newer = chat.coreStorage(base);
      const bytes = Uint8Array.of(9);
      custody.records.set(custodySlot, bytes);
      const stale = memoryStorage();
      await stale.writeCoreStorage(key, Uint8Array.of(1));

      // When I read the current data and then withdraw it
      expect(await chat.coreStorage(stale).readCoreStorage(key)).toEqual(bytes);
      await newer.clearCoreStorage(key);
      const anotherOrigin = memoryStorage();
      await anotherOrigin.writeCoreStorage(key, Uint8Array.of(2));

      // Then only the deployed tombstone survives, no stale copy returns, and the stack record stays local
      expect(await chat.coreStorage(anotherOrigin).readCoreStorage(key)).toBeUndefined();
      expect(await anotherOrigin.readCoreStorage(key)).toBeUndefined();
      expect([...custody.records]).toEqual([[`ff${custodySlot}`, Uint8Array.of(1)]]);
      expect(await newer.readCoreStorage(stackRecordKey)).toEqual(Uint8Array.of(0xa1));
    },
  );

  it('As a returning person, I can retry a failed profile read without losing my old data', async () => {
    // Given
    const key = PROFILE_DISCLOSURE;
    const legacy = memoryStorage();
    await legacy.writeCoreStorage(key, new Uint8Array([3]));
    const originalRead = legacy.readCoreStorage.bind(legacy);
    legacy.readCoreStorage = vi
      .fn()
      .mockRejectedValueOnce(new Error('storage unavailable'))
      .mockImplementation(originalRead);
    const chat = openChat();
    const storage = chat.coreStorage(legacy);
    // When
    await expect(storage.readCoreStorage(key)).rejects.toThrow(Error);
    // Then
    expect(await storage.readCoreStorage(key)).toEqual(new Uint8Array([3]));
  });

  it('As a returning person, I retain my old profile when shared storage fails and can retry safely', async () => {
    // Given
    const key = PROFILE_DISCLOSURE;
    const legacy = memoryStorage();
    await legacy.writeCoreStorage(key, new Uint8Array([3]));
    const chat = openChat();
    const storage = chat.coreStorage(legacy);
    // When
    custody.failNextWrite = true;
    await expect(storage.readCoreStorage(key)).rejects.toThrow(Error);
    // Then
    expect(await legacy.readCoreStorage(key)).toEqual(new Uint8Array([3]));
    expect(await storage.readCoreStorage(key)).toEqual(new Uint8Array([3]));
    expect(await legacy.readCoreStorage(key)).toBeUndefined();
  });

  it('As a person, I keep my latest profile after retrying failed migration cleanup', async () => {
    // Given
    const key = PROFILE_DISCLOSURE;
    const legacy = memoryStorage();
    await legacy.writeCoreStorage(key, new Uint8Array([3]));
    const originalClear = legacy.clearCoreStorage.bind(legacy);
    legacy.clearCoreStorage = vi
      .fn()
      .mockRejectedValueOnce(new Error('cleanup unavailable'))
      .mockImplementation(originalClear);
    const chat = openChat();
    const storage = chat.coreStorage(legacy);
    // When
    await expect(storage.readCoreStorage(key)).rejects.toThrow(Error);
    await chat.coreStorage(memoryStorage()).writeCoreStorage(key, new Uint8Array([9]));
    // Then
    expect(await storage.readCoreStorage(key)).toEqual(new Uint8Array([9]));
    expect(await legacy.readCoreStorage(key)).toBeUndefined();
  });

  it('As a person, I can update my profile during migration without an older read overwriting it', async () => {
    // Given
    const key = PROFILE_DISCLOSURE;
    const legacy = memoryStorage();
    const started = createDeferred<undefined>();
    const delayed = createDeferred<Uint8Array>();
    legacy.readCoreStorage = () => {
      started.resolve(undefined);
      return delayed.promise;
    };
    const chat = openChat();
    const storage = chat.coreStorage(legacy);
    // When
    const reading = storage.readCoreStorage(key);
    await started.promise;
    const writing = storage.writeCoreStorage(key, new Uint8Array([9]));
    delayed.resolve(new Uint8Array([1]));
    // Then
    expect(await reading).toEqual(new Uint8Array([1]));
    await writing;
    expect(await storage.readCoreStorage(key)).toEqual(new Uint8Array([9]));
  });

  it('As a person, I approve Chat afresh after upgrading and that approval cannot cross accounts or networks', async () => {
    // Given
    const legacy = memoryStorage();
    const oldGrant = new Uint8Array([1]);
    await legacy.writeCoreStorage(CHAT_ACCESS, oldGrant);
    const chat = openChat();
    const storage = chat.coreStorage(legacy);
    // When
    expect(await storage.readCoreStorage(CHAT_ACCESS)).toBeUndefined();
    expect(await legacy.readCoreStorage(CHAT_ACCESS)).toEqual(oldGrant);
    await storage.writeCoreStorage(CHAT_ACCESS, new Uint8Array([2]));
    // Then

    const otherWallet = openChat({ ...WALLET, entropy: new Uint8Array(16).fill(2) });
    expect(await otherWallet.coreStorage(legacy).readCoreStorage(CHAT_ACCESS)).toBeUndefined();

    const current = config.getActiveServicesConfig();
    vi.spyOn(config, 'getActiveServicesConfig').mockReturnValue({
      ...current,
      people: { ...current.people, genesis: `0x${'ab'.repeat(32)}` },
    });
    const otherNetwork = openChat();
    expect(await otherNetwork.coreStorage(legacy).readCoreStorage(CHAT_ACCESS)).toBeUndefined();
    expect(await legacy.readCoreStorage(CHAT_ACCESS)).toEqual(oldGrant);
  });

  it.each(PROFILE_KEYS)('As a person, I keep migrated $tag separate from other identities and networks', async key => {
    // Given
    const legacy = memoryStorage();
    await legacy.writeCoreStorage(key, new Uint8Array([4]));
    const chat = openChat();
    const storage = chat.coreStorage(legacy);
    const otherIdentity = structuredClone(key);
    otherIdentity.value.rootPublicKey = new Uint8Array(32).fill(6);
    const otherNetwork = structuredClone(key);
    otherNetwork.value.genesisHash = new Uint8Array(32).fill(6);
    // When
    expect(await storage.readCoreStorage(key)).toEqual(new Uint8Array([4]));
    // Then
    expect(await storage.readCoreStorage(otherIdentity)).toBeUndefined();
    expect(await storage.readCoreStorage(otherNetwork)).toBeUndefined();
  });

  it('As a core disposed while custody is still being acquired, I release the late lease and refuse new Chat writes', async () => {
    // Given
    const { promise, resolve } = createDeferred<string>();
    custody.acquisition = promise;
    const lifetime = new AbortController();
    onTestFinished(() => lifetime.abort());
    const chat = createLocalWalletChat(WALLET, lifetime.signal, () => true);
    const storage = chat.coreStorage(memoryStorage());

    // When
    await vi.waitFor(() => {
      expect(custody.operations.some(operation => operation.action === 'acquire')).toBe(true);
    });
    lifetime.abort();
    resolve('late-lease');

    // Then
    await vi.waitFor(() => {
      expect(custody.operations).toContainEqual({ action: 'release', lease: 'late-lease' });
    });
    await expect(storage.writeCoreStorage(PURSE, new Uint8Array([9]))).rejects.toThrow(
      'Native Chat custody was released',
    );
  });

  it('As a second tab refused custody, my Chat records fail while other slots keep working', async () => {
    // Given
    const busy = new Error('Chat is open with this local wallet in another tab. Close it there to use Chat here.');
    busy.name = 'CoreCustodyBusyError';
    const refused = Promise.reject(busy);
    // The core observes it only after hashing the wallet, a task later.
    refused.catch(() => undefined);
    custody.acquisition = refused;
    const lifetime = new AbortController();
    onTestFinished(() => lifetime.abort());
    const chat = createLocalWalletChat(WALLET, lifetime.signal, () => true);
    const storage = chat.coreStorage(memoryStorage());

    // Then
    await expect(storage.readCoreStorage(PURSE)).rejects.toThrow('another tab');
    await storage.writeCoreStorage(GRANT, new Uint8Array([1]));
    expect(await storage.readCoreStorage(GRANT)).toEqual(new Uint8Array([1]));
    lifetime.abort();
    expect(custody.operations.some(operation => operation.action === 'release')).toBe(false);
  });
});
