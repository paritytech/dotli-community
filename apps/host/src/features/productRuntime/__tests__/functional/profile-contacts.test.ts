import { asProductId } from '@parity/truapi';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProductContext } from '@parity/truapi-host';
import { fromHex } from '@dotli/shared';
import type { SeitySlot } from '@dotli/resolver';
import { createProfilePlatform as createPlatform } from '../../callbacks/Profile.js';
import { parseContactsReference } from '../../profile/contacts-reference.js';
import { InvalidProfileReferenceError } from '../../profile/seity-reference.js';
import VECTOR from './seity-contacts-v1.json';

// Produced by Seity's profile-core (`test/vectors/contacts-v1.json`): the
// reference a contact's host is handed, the registry slot it names, the two
// blobs it fetches (sealed record, re-sealed avatar), and what it must draw.
const lookupKey = parseContactsReference(VECTOR.reference).lookupKey;
const cidDigest = `0x${VECTOR.registry.cidDigest.slice(2)}` as const;
const slot: SeitySlot = {
  owner: `0x${'aa'.repeat(20)}`,
  cidDigest,
  version: BigInt(VECTOR.registry.version),
};
const blobs = new Map(Object.entries(VECTOR.blobs).map(([key, hex]) => [key, new Uint8Array(fromHex(hex))]));
const fetchCiphertext = vi.fn<(digest: `0x${string}`) => Promise<Uint8Array<ArrayBuffer>>>();
const readSeitySlot = vi.fn<(key: `0x${string}`) => Promise<SeitySlot | null>>();

function createProfilePlatform(): ReturnType<typeof createPlatform> {
  return createPlatform({ profileSources: { fetchCiphertext, readSeitySlot } });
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

describe('Seity contacts references', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    readSeitySlot.mockReset();
    // An hour after the vector's mood was set, so it is still current.
    vi.setSystemTime((VECTOR.expect.mood.setAt + 3600) * 1000);
    fetchCiphertext.mockReset();
    fetchCiphertext.mockImplementation(digest => {
      const bytes = blobs.get(digest);
      return bytes === undefined ? Promise.reject(new Error('No matching blob')) : Promise.resolve(bytes);
    });
    readSeitySlot.mockImplementation(key => Promise.resolve(key === lookupKey ? slot : null));
  });

  afterEach(() => {
    pressEscape();
    document.body.replaceChildren();
    vi.useRealTimers();
  });

  it('parses the reference profile-core writes', () => {
    expect(parseContactsReference(VECTOR.reference).lookupKey).toBe(VECTOR.registry.lookupKey);
  });

  it('resolves the slot, opens the record and draws the avatar with its mood', async () => {
    await createProfilePlatform().presentProfile(product, {
      reference: VECTOR.reference,
    });
    await settle();

    expect(readSeitySlot).toHaveBeenCalledWith(lookupKey, expect.any(AbortSignal));
    expect(drawer()?.querySelector('img')?.getAttribute('src')).toMatch(/^blob:/);
    expect(drawer()?.querySelector('[data-testid="profile-drawer-mood"]')?.textContent).toBe(
      'Hyped · loud · 23 h left',
    );
    expect(drawer()?.querySelector('[data-testid="mood-ring"]')).not.toBeNull();
  });

  it('hides a lapsed mood but still draws the avatar', async () => {
    vi.setSystemTime((VECTOR.expect.mood.setAt + VECTOR.expect.mood.ttlSecs + 1) * 1000);
    await createProfilePlatform().presentProfile(product, {
      reference: VECTOR.reference,
    });
    await settle();

    expect(drawer()?.querySelector('img')).not.toBeNull();
    expect(drawer()?.querySelector('[data-testid="mood-ring"]')).toBeNull();
  });

  it('removes a mood that expires while its drawer remains open without removing the photo', async () => {
    const expiresAt = VECTOR.expect.mood.setAt + VECTOR.expect.mood.ttlSecs;
    vi.setSystemTime((expiresAt - 60) * 1000);
    await createProfilePlatform().presentProfile(product, { reference: VECTOR.reference });
    await settle();
    expect(drawer()?.querySelector('[data-testid="mood-ring"]')).not.toBeNull();

    await vi.advanceTimersByTimeAsync(60_000);
    expect(drawer()?.querySelector('[data-testid="mood-ring"]')).toBeNull();
    expect(drawer()?.querySelector('[data-testid="profile-drawer-mood"]')?.textContent).toBe('');
    expect(drawer()?.querySelector('img')).not.toBeNull();
  });

  it('As a visitor, I see an empty profile when the contact has withdrawn it', async () => {
    // Given
    readSeitySlot.mockResolvedValue({ ...slot, cidDigest: `0x${'00'.repeat(32)}`, version: 2n });
    // When
    await createProfilePlatform().presentProfile(product, { reference: VECTOR.reference });
    await settle();
    // Then
    expect(drawer()?.querySelector('img')).toBeNull();
    expect(drawer()?.textContent).toContain('No information shared with you yet.');
    expect(fetchCiphertext).not.toHaveBeenCalled();
  });

  it('keeps the mood when the avatar cannot be opened', async () => {
    fetchCiphertext.mockImplementation(digest => {
      const bytes = blobs.get(digest);
      if (bytes === undefined) {
        return Promise.reject(new Error('No matching blob'));
      }
      // Return the authentic sealed record and a corrupted avatar. The decrypt must fail, not the record read.
      return Promise.resolve(digest === cidDigest ? bytes : new Uint8Array(bytes.length));
    });
    await createProfilePlatform().presentProfile(product, { reference: VECTOR.reference });
    await settle();
    expect(drawer()?.querySelector('img')).toBeNull();
    expect(drawer()?.querySelector('[data-testid="mood-ring"]')).not.toBeNull();
    expect(drawer()?.querySelector('[data-testid="profile-drawer-mood"]')?.textContent).toBe(
      'Hyped · loud · 23 h left',
    );
  });

  it('accepts a contacts reference spelled in uppercase hex', () => {
    const prefix = 'seity-contacts:v1:';
    const body = VECTOR.reference.slice(prefix.length);
    expect(parseContactsReference(prefix + body.toUpperCase()).lookupKey).toBe(VECTOR.registry.lookupKey);
  });

  it('rejects a malformed contacts reference without opening UI or echoing the seed', async () => {
    const bad = VECTOR.reference.slice(0, -2);
    const call = createProfilePlatform().presentProfile(product, {
      reference: bad,
    });
    await expect(call).rejects.toBeInstanceOf(InvalidProfileReferenceError);
    await expect(call).rejects.not.toThrow(bad.slice(-64));
    expect(drawer()).toBeNull();
  });
});
