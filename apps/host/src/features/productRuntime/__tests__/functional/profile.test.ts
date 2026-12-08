// @vitest-environment-options {"settings":{"enableIframePageLoading":true,"navigation":{"disableChildFrameNavigation":true}}}
// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { asProductId } from '@parity/truapi';
import type { NativeChatContactsSnapshot, PlacedAvatar, ProductContext } from '@parity/truapi-host';
import { createDeferred, fromHex, toHex } from '@dotli/shared';
import { createCidFromHash } from '@dotli/content';
import { blake2b } from '@noble/hashes/blake2.js';
import {
  createContactAvatars as createAvatars,
  createProfilePlatform as createPlatform,
} from '../../callbacks/Profile.js';
import { NativeChatContactsDirectory } from '../../callbacks/Contacts.js';
import type { ContactAvatarOverlay } from '../../profile/avatar-overlay.js';
import { InvalidProfileReferenceError, openSeityBlob, parseSeityBlobReference } from '../../profile/seity-reference.js';
import { createProfileSession } from '../../profile/createProfileSession.js';

// Produced with profile-core's primitives (product-sdk-crypto AES-256-GCM,
// Blake2b-256 digest, CIDv1 raw/Blake2b-256) over a 1x1 PNG: the interop
// contract this host must read.
const VECTOR = {
  reference:
    'bafk2bzacebczvuhgd5yzd4s3r7e4chyrkxct4vd4aoyla3hupu6osyd2b5wjq#0102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f20a0a1a2a3a4a5a6a7a8a9aaab',
  digest: '0x459ad0e61f7191f25b8fc9c11f1155c53e547c03b0b06cf47d3ce9607a0f6c98',
  ciphertext:
    '30817321f0bf400e7f0ea266b8cd64d657d7b018586860852f5dd5fd5251cdf1b8d199c8e29bf475790e5cfac6364e2519b7246683c6fed548e4cab58c72a92accc0e0947f8f7b4c1bff0d251d4f61314e90',
  plaintext:
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082',
} as const;
const WRONG_KEY_REFERENCE = VECTOR.reference.replace('#01', '#ff');

const mocks = {
  bitswapGet: vi.fn<(_digest: `0x${string}`, _signal: AbortSignal) => Promise<Uint8Array>>(),
};
const sources = {
  readSeitySlot: () => Promise.resolve(null),
  fetchCiphertext: async (digest: `0x${string}`, signal: AbortSignal) =>
    new Uint8Array(await mocks.bitswapGet(digest, signal)),
};

function createProfilePlatform(
  avatars?: ContactAvatarOverlay | null,
  signal?: AbortSignal | (() => AbortSignal),
  directory?: NativeChatContactsDirectory,
): ReturnType<typeof createPlatform> {
  return createPlatform({ avatars, signal, contactsDirectory: directory, profileSources: sources });
}

const product: ProductContext = {
  productId: asProductId('egui-chat.dot'),
  executionKind: 'App',
};

function drawer(): HTMLElement | null {
  return document.querySelector('[data-testid="profile-drawer"]');
}

/** Escape on the drawer's modal layer, where a key reaches it. */
function pressEscape(): void {
  document
    .querySelector('[data-testid="profile-drawer-backdrop"]')
    ?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
}

async function settle(): Promise<void> {
  await vi.waitFor(() => {
    expect(drawer()?.querySelector('[data-testid="profile-drawer-status"]')?.textContent).not.toBe('Loading profile…');
  });
}

const walletPublicKey = `0x${'11'.repeat(32)}` as const;
const genesisHash = `0x${'55'.repeat(32)}` as const;
const contactIdentity = new Uint8Array(32).fill(0xab);
const contactSnapshot: NativeChatContactsSnapshot = {
  walletPublicKey,
  genesisHash,
  contacts: [{ peerIdentity: `0x${'ab'.repeat(32)}`, username: 'alice.paseo' }],
};

function contactDirectory(
  read: () => Promise<NativeChatContactsSnapshot> = () => Promise.resolve(contactSnapshot),
): NativeChatContactsDirectory {
  const directory = new NativeChatContactsDirectory(() => true);
  directory.bind({ getNativeChatContacts: read, notifyContactsChanged: () => undefined }, walletPublicKey, genesisHash);
  onTestFinished(() => {
    directory.dispose();
  });
  return directory;
}

describe('Seity blob references', () => {
  it('reads the reference profile-core writes', async () => {
    const parsed = parseSeityBlobReference(VECTOR.reference);

    expect(parsed.preimageKey).toBe(VECTOR.digest);
    const plaintext = await openSeityBlob(fromHex(VECTOR.ciphertext) as Uint8Array<ArrayBuffer>, parsed);
    expect(Array.from(plaintext)).toEqual(Array.from(fromHex(VECTOR.plaintext)));
  });

  it('refuses to yield bytes under the wrong key', async () => {
    await expect(
      openSeityBlob(
        fromHex(VECTOR.ciphertext) as Uint8Array<ArrayBuffer>,
        parseSeityBlobReference(WRONG_KEY_REFERENCE),
      ),
    ).rejects.toMatchObject({ name: 'OperationError' });
  });

  it.each([
    ['no fragment', VECTOR.reference.slice(0, VECTOR.reference.indexOf('#'))],
    ['a short fragment', VECTOR.reference.slice(0, -2)],
    ['two fragments', `${VECTOR.reference}#00`],
    [
      'a sha2-256 CID',
      `bafkreigh2akiscaildc6ybwhxslp6rx2u4m2vpbhgvzhpsfkyzxiezxcnq#${VECTOR.reference.slice(VECTOR.reference.indexOf('#') + 1)}`,
    ],
  ])('rejects %s without echoing the capability', (_case, reference) => {
    expect(() => parseSeityBlobReference(reference)).toThrow(InvalidProfileReferenceError);
    try {
      parseSeityBlobReference(reference);
    } catch (error) {
      expect(String(error)).not.toContain(VECTOR.reference.slice(VECTOR.reference.indexOf('#') + 1));
    }
  });
});

describe('profile drawer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mocks.bitswapGet.mockReset();
  });

  afterEach(() => {
    pressEscape();
    document.body.replaceChildren();
    vi.useRealTimers();
  });

  it('opens before the fetch completes, then shows the decrypted avatar', async () => {
    const pending = Promise.withResolvers<Uint8Array>();
    mocks.bitswapGet.mockReturnValue(pending.promise);

    await createProfilePlatform().presentProfile(product, {
      reference: VECTOR.reference,
    });

    expect(drawer()?.querySelector('[data-testid="profile-drawer-status"]')?.textContent).toBe('Loading profile…');
    expect(drawer()?.textContent).toContain('Shown by egui-chat.dot');
    pending.resolve(fromHex(VECTOR.ciphertext));
    await settle();
    const img = drawer()?.querySelector('img');
    expect(img?.getAttribute('src')).toMatch(/^blob:/);
    expect(mocks.bitswapGet).toHaveBeenCalledWith(VECTOR.digest, expect.any(AbortSignal));
  });

  it('shows a failure in the drawer when the reference does not open', async () => {
    mocks.bitswapGet.mockResolvedValue(fromHex(VECTOR.ciphertext));

    await createProfilePlatform().presentProfile(product, {
      reference: WRONG_KEY_REFERENCE,
    });
    await settle();

    expect(drawer()?.querySelector('img')).toBeNull();
    expect(drawer()?.querySelector('[data-testid="profile-drawer-status"][data-error]')).not.toBeNull();
  });

  it('rejects an unparseable reference without opening UI', async () => {
    await expect(createProfilePlatform().presentProfile(product, { reference: 'nope' })).rejects.toBeInstanceOf(
      InvalidProfileReferenceError,
    );
    expect(drawer()).toBeNull();
  });

  // Anything that reads as an address: a 0x prefix or a long hex run.
  const ADDRESS_LIKE = /0x|[0-9a-f]{8,}/i;

  it('names a contact by the username the host resolved, as plain text', async () => {
    mocks.bitswapGet.mockReturnValue(new Promise<Uint8Array>(() => undefined));
    const peerIdentity = Uint8Array.from({ length: 32 }, (_, i) => i);

    await createProfilePlatform().presentContactProfile(
      { ...product, productId: asProductId('echat.paseo') },
      {
        shared: { reference: VECTOR.reference, sharedAt: 1_700_000n },
        peerIdentity,
        username: 'alice.01',
      },
    );

    const attribution = drawer()?.querySelector('[data-testid="profile-drawer-attribution"]');
    expect(drawer()?.querySelector('[data-testid="profile-drawer-contact"]')?.textContent).toBe('alice.01');
    expect(attribution?.textContent).toContain('echat.paseo');
    expect(attribution?.children).toHaveLength(0);
    expect(drawer()?.textContent).not.toMatch(ADDRESS_LIKE);
  });

  it('names a contact generically, never by address, when the host knows no username', async () => {
    mocks.bitswapGet.mockReturnValue(new Promise<Uint8Array>(() => undefined));

    await createProfilePlatform().presentContactProfile(product, {
      shared: { reference: VECTOR.reference, sharedAt: 1_700_000n },
      peerIdentity: new Uint8Array(32).fill(0xab),
    });

    expect(drawer()?.textContent).not.toMatch(ADDRESS_LIKE);
  });
  it.each([false, true])('resolves the wallet-wide name outside Chat, shared profile: %s', async shared => {
    mocks.bitswapGet.mockResolvedValue(fromHex(VECTOR.ciphertext));
    await createProfilePlatform(null, undefined, contactDirectory()).presentContactProfile(
      { ...product, productId: asProductId('contacts-preview.paseo') },
      {
        peerIdentity: contactIdentity,
        ...(shared ? { shared: { reference: VECTOR.reference, sharedAt: 1_700_000n } } : {}),
      },
    );
    await vi.waitFor(() => {
      expect(drawer()?.querySelector('[data-testid="profile-drawer-contact"]')?.textContent).toBe('alice.paseo');
    });
    await settle();
    expect(drawer()?.textContent).not.toMatch(ADDRESS_LIKE);
    if (shared) {
      expect(drawer()?.querySelector('[data-testid="profile-drawer-attribution"]')?.textContent).toContain(
        'alice.paseo',
      );
      expect(drawer()?.querySelector('img')).not.toBeNull();
    } else {
      expect(drawer()?.querySelector('img')).toBeNull();
    }
  });

  it('opens without waiting for the directory and discards its name after another presentation', async () => {
    const pending = Promise.withResolvers<NativeChatContactsSnapshot>();
    const platform = createProfilePlatform(
      null,
      undefined,
      contactDirectory(() => pending.promise),
    );
    await platform.presentContactProfile(product, { peerIdentity: contactIdentity });
    expect(drawer()).not.toBeNull();
    await platform.presentContactProfile(product, { peerIdentity: new Uint8Array(32), username: 'bob.paseo' });
    pending.resolve(contactSnapshot);
    await vi.advanceTimersByTimeAsync(50);
    expect(drawer()?.querySelector('[data-testid="profile-drawer-contact"]')?.textContent).toBe('bob.paseo');
    expect(drawer()?.textContent).not.toContain('alice.paseo');
  });

  it('never displays a name from an invalidated directory lookup', async () => {
    const pending = Promise.withResolvers<NativeChatContactsSnapshot>();
    const directory = contactDirectory(() => pending.promise);
    await createProfilePlatform(null, undefined, directory).presentContactProfile(product, {
      peerIdentity: contactIdentity,
    });
    directory.invalidate();
    pending.resolve(contactSnapshot);
    await vi.advanceTimersByTimeAsync(50);
    expect(drawer()).not.toBeNull();
    expect(drawer()?.textContent).not.toContain('alice.paseo');
    expect(drawer()?.textContent).not.toMatch(ADDRESS_LIKE);
  });

  it.each(['walletPublicKey', 'genesisHash'] as const)(
    'keeps the profile available without attributing another %s snapshot',
    async field => {
      mocks.bitswapGet.mockResolvedValue(fromHex(VECTOR.ciphertext));
      const directory = contactDirectory(() =>
        Promise.resolve({ ...contactSnapshot, [field]: `0x${'77'.repeat(32)}` }),
      );
      await createProfilePlatform(null, undefined, directory).presentContactProfile(product, {
        peerIdentity: contactIdentity,
        shared: { reference: VECTOR.reference, sharedAt: 1_700_000n },
      });
      await settle();
      expect(drawer()?.querySelector('img')).not.toBeNull();
      expect(drawer()?.textContent).not.toContain('alice.paseo');
      expect(drawer()?.textContent).not.toMatch(ADDRESS_LIKE);
    },
  );

  it('rejects an unparseable contact reference without opening UI', async () => {
    await expect(
      createProfilePlatform().presentContactProfile(product, {
        shared: { reference: 'nope', sharedAt: 0n },
        peerIdentity: new Uint8Array(32),
      }),
    ).rejects.toBeInstanceOf(InvalidProfileReferenceError);
    expect(drawer()).toBeNull();
  });

  it('replaces a loaded profile with an empty contact drawer without fetching or leaking the old image', async () => {
    mocks.bitswapGet.mockResolvedValue(fromHex(VECTOR.ciphertext));
    const controller = new AbortController();
    const platform = createProfilePlatform(null, controller.signal);
    await platform.presentProfile(product, { reference: VECTOR.reference });
    await settle();
    expect(drawer()?.querySelector('img')).not.toBeNull();
    mocks.bitswapGet.mockClear();

    const contact = { peerIdentity: new Uint8Array(32).fill(0xab), username: '<b>alice.01</b>' };
    await platform.presentContactProfile(product, contact);
    expect(document.querySelectorAll('[data-testid="profile-drawer"]')).toHaveLength(1);
    const name = drawer()?.querySelector('[data-testid="profile-drawer-contact"]');
    expect(name?.textContent).toBe(contact.username);
    expect(name?.children).toHaveLength(0);
    expect(drawer()?.querySelector('img')).toBeNull();
    expect(drawer()?.querySelector('[data-testid="profile-drawer-status"]')?.textContent).toBe(
      'No information shared with you yet.',
    );
    expect(drawer()?.querySelector('[data-testid="profile-drawer-status"][data-error]')).toBeNull();
    expect(drawer()?.textContent).not.toMatch(ADDRESS_LIKE);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(mocks.bitswapGet).not.toHaveBeenCalled();

    controller.abort();
    expect(drawer()).toBeNull();
    await expect(platform.presentContactProfile(product, contact)).rejects.toMatchObject({ name: 'AbortError' });
    expect(drawer()).toBeNull();
  });

  it('replaces the drawer on screen and closes on Escape', async () => {
    mocks.bitswapGet.mockReturnValue(new Promise<Uint8Array>(() => undefined));
    const platform = createProfilePlatform();

    await platform.presentProfile(product, { reference: VECTOR.reference });
    await platform.presentProfile(product, { reference: VECTOR.reference });
    expect(document.querySelectorAll('[data-testid="profile-drawer"]')).toHaveLength(1);

    pressEscape();
    expect(drawer()).toBeNull();
  });

  it('retires a presented profile and rejects late calls when its connection closes', async () => {
    mocks.bitswapGet.mockReturnValue(new Promise<Uint8Array>(() => undefined));
    const controller = new AbortController();
    const platform = createProfilePlatform(null, controller.signal);
    await platform.presentProfile(product, { reference: VECTOR.reference });
    expect(drawer()).not.toBeNull();

    controller.abort();
    expect(drawer()).toBeNull();
    await expect(platform.presentProfile(product, { reference: VECTOR.reference })).rejects.toMatchObject({
      name: 'AbortError',
    });
    expect(drawer()).toBeNull();
  });

  it.each(['sign out', 'account replacement', 'stored session change'])(
    'retires an old profile on %s',
    async change => {
      // Use a distinct valid blob: preceding presentations can warm the real preimage cache.
      const { aesKey, iv } = parseSeityBlobReference(VECTOR.reference);
      iv.fill(0xbb);
      const key = await crypto.subtle.importKey('raw', aesKey, 'AES-GCM', false, ['encrypt']);
      const ciphertext = new Uint8Array(
        await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, fromHex(VECTOR.plaintext) as Uint8Array<ArrayBuffer>),
      );
      const cid = createCidFromHash(toHex(blake2b(ciphertext, { dkLen: 32 })));
      const reference = `${cid.toString()}#${toHex(aesKey).slice(2)}${toHex(iv).slice(2)}`;
      const pending = createDeferred<Uint8Array>();
      mocks.bitswapGet.mockReturnValue(pending.promise);
      const session = createProfileSession(new AbortController().signal);
      const connected = { tag: 'Connected', value: { publicKey: walletPublicKey } } as const;
      session.authChanged(connected);
      const platform = createProfilePlatform(null, session.signal);
      await platform.presentProfile(product, { reference });
      await vi.waitFor(
        () => {
          expect(mocks.bitswapGet).toHaveBeenCalled();
        },
        { timeout: 2_000 },
      );

      session.authChanged(connected);
      expect(drawer()).not.toBeNull();
      if (change === 'stored session change') {
        session.reset();
      } else {
        session.authChanged(
          change === 'sign out' ? { tag: 'Disconnected' } : { tag: 'Connected', value: { publicKey: genesisHash } },
        );
      }
      expect(drawer()).toBeNull();
      pending.resolve(ciphertext);
      await vi.advanceTimersByTimeAsync(50);
      expect(drawer()).toBeNull();

      session.authChanged(connected);
      await platform.presentContactProfile(product, { peerIdentity: contactIdentity, username: 'new-session.paseo' });
      expect(drawer()?.textContent).toContain('new-session.paseo');
      expect(drawer()?.querySelector('img')).toBeNull();
    },
  );
});

describe('placed contact avatars', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mocks.bitswapGet.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('draws the shared photo over the frame and answers the product alike either way', async () => {
    mocks.bitswapGet.mockResolvedValue(fromHex(VECTOR.ciphertext));
    const iframe = document.createElement('iframe');
    document.body.appendChild(iframe);
    const avatars = createAvatars(sources);
    avatars.attach(iframe, 'viewport');
    const at = (slot: number, reference: string): PlacedAvatar => ({
      slot,
      reference,
      sharedAt: 1n,
      rect: { x: 0, y: slot * 50, width: 44, height: 44 },
      clip: { x: 0, y: 0, width: 400, height: 800 },
    });
    const platform = createProfilePlatform(avatars);

    await expect(
      platform.placeContactAvatars(product, {
        surfaceWidth: 400,
        surfaceHeight: 800,
        avatars: [at(1, VECTOR.reference), at(2, 'not a reference')],
      }),
    ).resolves.toBeUndefined();
    await expect(
      platform.placeContactAvatars(product, {
        surfaceWidth: 400,
        surfaceHeight: 800,
        avatars: [at(2, 'not a reference')],
      }),
    ).resolves.toBeUndefined();
    await expect(
      createProfilePlatform().placeContactAvatars(product, {
        surfaceWidth: 400,
        surfaceHeight: 800,
        avatars: [at(1, VECTOR.reference)],
      }),
    ).resolves.toBeUndefined();
    expect(document.querySelector('[data-testid="contact-avatar-overlay"]')).toBeNull();

    await platform.placeContactAvatars(product, {
      surfaceWidth: 400,
      surfaceHeight: 800,
      avatars: [at(1, VECTOR.reference), at(2, 'not a reference')],
    });
    await vi.advanceTimersByTimeAsync(1_000);
    await vi.waitFor(() => {
      expect(document.querySelectorAll('[data-testid="contact-avatar-overlay"] img')).toHaveLength(1);
    });
    expect(document.querySelector('[data-testid="contact-avatar-overlay"] img')?.getAttribute('src')).toMatch(/^blob:/);

    avatars.dispose();
    iframe.remove();
  });
});
