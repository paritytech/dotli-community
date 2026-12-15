// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { getActiveServicesConfig } from '@dotli/config';
import type { Api } from './createRawApi.js';
import { readCurrentBytes } from './readCurrentBytes.js';
import { computeMappingSlot, computeNamehash } from './storageSlots.js';
import { BLOCK_HASH } from './testing/constants.js';
import {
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
  it('As a visitor of a name, I read the record it wrote after its records were last cleared', async () => {
    // Given a record written under the version the name's records carry
    const { api } = createStorageApi(createStorage({ exists: true, recordsVersion: 300 }, 300));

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

  it('As a visitor of a name that no longer resolves, I read no record though it carries the name’s version', async () => {
    // Given a record whose version matches a name with no Registry record left
    const { api } = createStorageApi(createStorage({ recordsVersion: 1 }, 1));

    // When the record is read
    const bytes = await read(api);

    // Then the record reads as unset
    expect(bytes).toBeNull();
  });

  it('As a visitor of a name whose long record was cleared, I read none of the data slots it left behind', async () => {
    // Given a cleared record longer than one word
    const storage = createStorage({ exists: true, recordsVersion: 1 }, 0);
    const longValue = new Uint8Array(32);
    longValue[31] = 40 * 2 + 1;
    storage[dotns.DOTNS_CONTENT_RESOLVER] = { ...storage[dotns.DOTNS_CONTENT_RESOLVER], [valueSlotKey]: longValue };
    const { api, reads } = createStorageApi(storage);

    // When the record is read
    const bytes = await read(api);

    // Then it reads as unset, and the ContentResolver was asked only for the version and the base word
    expect(bytes).toBeNull();
    expect(reads.filter(({ contractAddress }) => contractAddress === dotns.DOTNS_CONTENT_RESOLVER)).toMatchObject([
      { slotKeys: [versionSlotKey, valueSlotKey] },
    ]);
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

function read(api: Api): Promise<Uint8Array | null> {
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
