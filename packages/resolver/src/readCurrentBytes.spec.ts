// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { getActiveServicesConfig } from '@dotli/config';
import { readCurrentBytes } from './readCurrentBytes.js';
import { computeMappingSlot, computeNamehash } from './storageSlots.js';
import {
  BLOCK_HASH,
  createStorageApi,
  toInlineBytesWord,
  toRegistryWords,
  toVersionWord,
  type RegistryName,
  type Storage,
} from './testing/createStorageApi.js';

const dotns = getActiveServicesConfig().dotns;
const NAME = `alpha.${dotns.TLD}`;
const node = computeNamehash(NAME);
const valueSlotKey = computeMappingSlot(node, dotns.STORAGE_SLOTS.CONTENTHASH);
const versionSlotKey = computeMappingSlot(node, dotns.STORAGE_SLOTS.CONTENTHASH_VERSIONS);
const VALUE = toInlineBytesWord(4);

describe('readCurrentBytes', () => {
  it.each([
    ['never cleared', 0],
    ['cleared before the record was written', 2],
  ])('As a visitor of a name %s, I read the record it holds', async (_case, version) => {
    // Given a record written under the version the name's records carry
    const { api } = createStorageApi(createStorage({ exists: true, recordsVersion: version }, version));

    // When the record is read
    const bytes = await read(api);

    // Then its bytes come back
    expect(bytes).toEqual(VALUE.slice(0, 4));
  });

  it('As a visitor of a name whose records were cleared, I read no record though its bytes are still stored', async () => {
    // Given a record written under a version the name has since raised
    const { api } = createStorageApi(createStorage({ exists: true, recordsVersion: 1 }, 0));

    // When the record is read
    const bytes = await read(api);

    // Then the record reads as unset
    expect(bytes).toBeNull();
  });

  it('As a visitor of a revoked name, I read no record though its bytes are still stored', async () => {
    // Given a record whose name has no Registry record left
    const { api } = createStorageApi(createStorage({ recordsVersion: 1 }, 0));

    // When the record is read
    const bytes = await read(api);

    // Then the record reads as unset
    expect(bytes).toBeNull();
  });

  it('As a visitor, I read the record, its version and its name at one block', async () => {
    // Given a name that holds a record
    const { api, reads } = createStorageApi(createStorage({ exists: true }, 0));

    // When the record is read
    await read(api);

    // Then every storage read is pinned to the same block
    expect(new Set(reads.map(({ atHash }) => atHash))).toEqual(new Set([BLOCK_HASH]));
  });

  it('As a visitor, I see the record read fail when a storage read fails', async () => {
    // Given storage whose every read rejects
    const failure = new Error('storage read failed');
    const { api } = createStorageApi(createStorage({ exists: true }, 0), failure);

    // When the record is read
    const bytes = read(api);

    // Then the read rejects with the storage failure
    await expect(bytes).rejects.toBe(failure);
  });
});

function read(api: Parameters<typeof readCurrentBytes>[0]['api']) {
  return readCurrentBytes({
    api,
    dotns,
    name: NAME,
    valueSlotKey,
    versionSlotKey,
    context: { mappingKind: 'mapping bytes' },
  });
}

/** A name the Registry holds as `held`, with a record written under `writtenUnder`. */
function createStorage(held: RegistryName, writtenUnder: number): Storage {
  return {
    [dotns.DOTNS_REGISTRY]: toRegistryWords(dotns, NAME, held),
    [dotns.DOTNS_CONTENT_RESOLVER]: { [valueSlotKey]: VALUE, [versionSlotKey]: toVersionWord(writtenUnder) },
  };
}
