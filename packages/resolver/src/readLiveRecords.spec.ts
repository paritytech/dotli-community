// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { getActiveServicesConfig } from '@dotli/config';
import { readLiveRecords } from './readLiveRecords.js';
import { BLOCK_HASH, createStorageApi, toRegistryWords, type RegistryName } from './testing/createStorageApi.js';

const dotns = getActiveServicesConfig().dotns;
const OWNER = '0xa7a4507c2b40d34303a7b284adcabbe41162b060';
const NAME = `alpha.${dotns.TLD}`;
const SUBNAME = `app.${NAME}`;
const DEEP_SUBNAME = `v2.${SUBNAME}`;

describe('readLiveRecords', () => {
  it('As a visitor of a registered second-level name, I see it resolve with its records version', async () => {
    // Given a second-level name whose records were cleared three times
    const { api } = createRegistryApi({ [NAME]: { exists: true, recordsVersion: 3 } });

    // When the name's record is read
    const records = await readLiveRecords({ api, dotns, names: [NAME], atHash: BLOCK_HASH });

    // Then it resolves, with no owner of its own and the version its records must carry
    expect(records).toEqual([{ owner: null, recordsVersion: 3n }]);
  });

  it.each<[string, Record<string, RegistryName>]>([
    ['a name that was never registered', {}],
    ['a revoked name, whose record is gone and whose versions were raised', { [NAME]: { recordsVersion: 1 } }],
  ])('As a visitor of %s, I see it does not resolve', async (_case, held) => {
    // Given the Registry without a record for the name
    const { api } = createRegistryApi(held);

    // When the name's record is read
    const records = await readLiveRecords({ api, dotns, names: [NAME], atHash: BLOCK_HASH });

    // Then the name does not resolve
    expect(records).toEqual([null]);
  });

  it('As a visitor of a subname created under the version its parent still keeps, I see it resolve with its owner', async () => {
    // Given a subname created under the subnames version its parent keeps
    const { api } = createRegistryApi({
      [NAME]: { exists: true, subnamesVersion: 2 },
      [SUBNAME]: { owner: OWNER, hasParent: true, createdUnder: 2, recordsVersion: 1 },
    });

    // When the subname's record is read
    const records = await readLiveRecords({ api, dotns, names: [SUBNAME], atHash: BLOCK_HASH });

    // Then it resolves with the owner its record holds
    expect(records).toEqual([{ owner: OWNER, recordsVersion: 1n }]);
  });

  it('As a visitor of a subname whose parent cleared its subnames, I see it does not resolve', async () => {
    // Given a subname created under a version its parent has since raised
    const { api } = createRegistryApi({
      [NAME]: { exists: true, subnamesVersion: 3 },
      [SUBNAME]: { owner: OWNER, hasParent: true, createdUnder: 2 },
    });

    // When the subname's record is read
    const records = await readLiveRecords({ api, dotns, names: [SUBNAME], atHash: BLOCK_HASH });

    // Then the subname does not resolve
    expect(records).toEqual([null]);
  });

  it('As a visitor of a subname two levels down, I see it stop resolving when a clear ends the level above it', async () => {
    // Given a subname whose own parent matches, under a second-level name that cleared its subnames
    const { api } = createRegistryApi({
      [NAME]: { exists: true, subnamesVersion: 1 },
      [SUBNAME]: { owner: OWNER, hasParent: true, createdUnder: 0 },
      [DEEP_SUBNAME]: { owner: OWNER, hasParent: true, createdUnder: 0 },
    });

    // When the deeper subname's record is read
    const records = await readLiveRecords({ api, dotns, names: [DEEP_SUBNAME], atHash: BLOCK_HASH });

    // Then the deeper subname does not resolve
    expect(records).toEqual([null]);
  });

  it('As a visitor of a subname whose second-level name was revoked, I see it does not resolve', async () => {
    // Given a subname under a second-level name with no record
    const { api } = createRegistryApi({ [SUBNAME]: { owner: OWNER, hasParent: true } });

    // When the subname's record is read
    const records = await readLiveRecords({ api, dotns, names: [SUBNAME], atHash: BLOCK_HASH });

    // Then the subname does not resolve
    expect(records).toEqual([null]);
  });

  it('As a visitor of a subname the Registry kept no parent for, I see it resolve whatever its parent cleared', async () => {
    // Given a subname with no parent kept, under a name that cleared its subnames
    const { api } = createRegistryApi({
      [NAME]: { exists: true, subnamesVersion: 4 },
      [SUBNAME]: { owner: OWNER },
    });

    // When the subname's record is read
    const records = await readLiveRecords({ api, dotns, names: [SUBNAME], atHash: BLOCK_HASH });

    // Then the subname resolves
    expect(records).toEqual([{ owner: OWNER, recordsVersion: 0n }]);
  });

  it('As the name list, I read a name and its subname in one storage read that asks for each slot once', async () => {
    // Given a name and its subname
    const { api, reads } = createRegistryApi({
      [NAME]: { exists: true },
      [SUBNAME]: { owner: OWNER, hasParent: true },
    });

    // When both records are read
    const records = await readLiveRecords({ api, dotns, names: [SUBNAME, NAME], atHash: BLOCK_HASH });

    // Then both resolve from one read of the Registry, four slots a level
    expect(records).toEqual([
      { owner: OWNER, recordsVersion: 0n },
      { owner: null, recordsVersion: 0n },
    ]);
    expect(reads).toHaveLength(1);
    expect(reads[0]).toMatchObject({ contractAddress: dotns.DOTNS_REGISTRY, atHash: BLOCK_HASH });
    expect(new Set(reads[0]?.slotKeys).size).toBe(8);
    expect(reads[0]?.slotKeys).toHaveLength(8);
  });

  it('As a visitor, I see the record read fail when the storage read fails', async () => {
    // Given storage whose every read rejects
    const failure = new Error('storage read failed');
    const { api } = createStorageApi({}, failure);

    // When a record is read
    const records = readLiveRecords({ api, dotns, names: [NAME], atHash: BLOCK_HASH });

    // Then the read rejects with the storage failure
    await expect(records).rejects.toBe(failure);
  });
});

/** An `Api` over a Registry that holds `held`, by full name. */
function createRegistryApi(held: Record<string, RegistryName>) {
  const words = Object.entries(held).map(([name, registryName]) => toRegistryWords(dotns, name, registryName));
  return createStorageApi({ [dotns.DOTNS_REGISTRY]: Object.assign({}, ...words) as Record<string, Uint8Array> });
}
