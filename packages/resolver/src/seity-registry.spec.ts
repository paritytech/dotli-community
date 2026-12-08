import { describe, expect, it } from 'vitest';
import { fromHex } from '@dotli/shared';
import type { Api } from './createRawApi.js';
import { readSeitySlot } from './seity-registry.js';

// The storage seity's registry contract wrote after `anchor(0x01…, 0x02…,
// 0x09…)` from 0xa1…, dumped by its mock host. The same keys are pinned in
// paritytech/seity `registry/lib.rs` (`storage_layout_is_what_raw_readers_compute`).
const DOMAIN = `0x${'01'.repeat(32)}` as const;
const LOOKUP = `0x${'02'.repeat(32)}` as const;
const DUMP: Record<string, string> = {
  '0x0178a5f3f52848d455b30bd72f348037540dbb9a30ce8884a49afb59d0a67708': `${'00'.repeat(12)}${'a1'.repeat(20)}`,
  '0xf88c0b9de2397b913259aa0787c071c0b839f71070f539761a5e34e4dff53926': '09'.repeat(32),
  '0x3cb365a0a73e582cda498139ee151defc9301d55b78c813e1fd1149e92817660': `${'00'.repeat(31)}01`,
};

function fakeApi(dump: Record<string, string>): Parameters<typeof readSeitySlot>[0]['api'] {
  return {
    withBestBlock: read => read('pinned'),
    resolveTrieId: () => Promise.resolve(new Uint8Array([1])),
    readSlots: (_registry, keys) =>
      Promise.resolve(keys.map(key => (dump[key] === undefined ? null : fromHex(`0x${dump[key]}`)))),
  };
}

const REGISTRY = `0x${'a2'.repeat(20)}` as const;

describe('Seity registry', () => {
  it('As a Seity visitor, I get no record when the registry contract does not exist', async () => {
    // Given
    const api: Pick<Api, 'withBestBlock' | 'resolveTrieId' | 'readSlots'> = {
      ...fakeApi(DUMP),
      resolveTrieId: () => Promise.resolve(null),
    };
    // When
    const result = await readSeitySlot({ api, registry: REGISTRY, lookupKey: LOOKUP, domain: DOMAIN });
    // Then
    expect(result).toBeNull();
  });

  it.each([
    { name: 'anchored', digest: '09'.repeat(32), version: 1n },
    { name: 'revoked', digest: '00'.repeat(32), version: 2n },
    { name: 'uint64 maximum', digest: '09'.repeat(32), version: 0xffffffffffffffffn },
  ])('As a Seity visitor, I read a $name record without losing its version', async ({ digest, version }) => {
    // Given
    const dump = {
      ...DUMP,
      '0xf88c0b9de2397b913259aa0787c071c0b839f71070f539761a5e34e4dff53926': digest,
      '0x3cb365a0a73e582cda498139ee151defc9301d55b78c813e1fd1149e92817660': version.toString(16).padStart(64, '0'),
    };
    // When
    const result = await readSeitySlot({ api: fakeApi(dump), registry: REGISTRY, lookupKey: LOOKUP, domain: DOMAIN });
    // Then
    expect(result).toEqual({
      owner: `0x${'a1'.repeat(20)}`,
      cidDigest: `0x${digest}`,
      version,
    });
  });

  it('As a Seity visitor, I see a never-anchored slot as version zero', async () => {
    // Given
    const api = fakeApi({});
    // When
    const result = await readSeitySlot({ api, registry: REGISTRY, lookupKey: LOOKUP, domain: DOMAIN });
    // Then
    expect(result).toEqual({
      owner: `0x${'00'.repeat(20)}`,
      cidDigest: `0x${'00'.repeat(32)}`,
      version: 0n,
    });
  });
});
